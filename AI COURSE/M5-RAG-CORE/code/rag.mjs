import { google } from "@ai-sdk/google";
import { embed, generateText, embedMany, cosineSimilarity, rerank } from "ai";
import pg from "pg";
import { extractText, getDocumentProxy } from "unpdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { cohere } from "@ai-sdk/cohere";
import { createHash } from "node:crypto";

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

function rrf(lists, k = 60) {
  const scores = new Map();

  for (const list of lists) {
    list.forEach((id, index) => {
      const rank = index + 1;
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank));
    });
  }

  return [...scores].sort((a, b) => b[1] - a[1]);
} // ranking by similarity

function mmr(docs, k = 5, lambda = 0.7) {
  const selected = [];
  const remaining = [...docs];

  while (selected.length < k && remaining.length > 0) {
    const scores = remaining.map((doc) => {
      const redundancy = selected.length
        ? Math.max(...selected.map((s) => cosineSimilarity(doc.vec, s.vec)))
        : 0;
      return lambda * doc.relevance - (1 - lambda) * redundancy;
    });

    const best = scores.indexOf(Math.max(...scores));
    selected.push(...remaining.splice(best, 1));
  }

  return selected;
} // ranking with diversity

const hashOf = (data) => createHash("sha256").update(data).digest("hex");

async function isUnchanged(source, hash) {
  const { rows } = await db.query(
    "select 1 from chunks where metadata->>'source' = $1 and file_hash = $2 limit 1",
    [source, hash],
  );
  return rows.length > 0;
}

function cleanText(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/(\w)-\n(\w)/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/^ ?\d+ ?$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function answerQuestion(question, source = null) {
  const { embedding } = await embed({
    model: google.embedding("gemini-embedding-2"),
    value: question,
    providerOptions: { google: { outputDimensionality: 768 } },
  });

  const vector = await db.query(
    `select id, content, metadata, embedding from chunks
     where ($2::text is null or metadata->>'source' = $2)
     order by embedding <=> $1
     limit 10`,
    [JSON.stringify(embedding), source],
  );

  const keyword = await db.query(
    `with q as (
       select replace(plainto_tsquery('english', $1)::text, '&', '|')::tsquery as query
     )
     select id, content, metadata, embedding from chunks, q
          where fts @@ q.query
       and ($2::text is null or metadata->>'source' = $2)
     order by ts_rank(fts, q.query) desc
     limit 10`,
    [question, source],
  );

  const byId = new Map([...vector.rows, ...keyword.rows].map((r) => [r.id, r]));
  // console.log("byId:", byId)

  const ranked = rrf([
    vector.rows.map((r) => r.id),
    keyword.rows.map((r) => r.id),
  ]).slice(0, 10);
  const docs = ranked.map(([id]) => byId.get(id));

  if (docs.length === 0) return { answer: "I don't know", sources: [] };

  const { ranking } = await rerank({
    model: cohere.reranking("rerank-v4.0-fast"),
    query: question,
    documents: docs.map((d) => d.content),
  });

  const candidates = ranking
    .filter((r) => r.score >= 0.3)
    .map((r) => {
      const row = docs[r.originalIndex];
      return { ...row, relevance: r.score, vec: JSON.parse(row.embedding) };
    });

  if (candidates.length === 0) return { answer: "I don't know", sources: [] };

  const top = mmr(candidates, 5);

  // console.log("top:" ,top)

  const context = top.map((r) => r.content).join("\n\n");

  const { text } = await generateText({
    model: google("gemini-3.5-flash-lite"),
    system:
      'Answer only from the context. If the answer is not there, say "I don\'t know".',
    prompt: `Context:\n${context}\n\nQuestion: ${question}`,
  });

  return { answer: text, sources: top.map((r) => r.metadata) };
}

async function saveChunks(source, chunks, hash) {
  if (chunks.length === 0) throw new Error("no text found");

  const { embeddings } = await embedMany({
    model: google.embedding("gemini-embedding-2"),
    values: chunks.map((c) => c.content),
    providerOptions: { google: { outputDimensionality: 768 } },
  });

  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query("delete from chunks where metadata->>'source' = $1", [
      source,
    ]);

    for (let i = 0; i < chunks.length; i++) {
      await client.query(
        "insert into chunks (content, metadata, embedding, file_hash) values ($1, $2, $3, $4)",
        [
          chunks[i].content,
          chunks[i].metadata,
          JSON.stringify(embeddings[i]),
          hash,
        ],
      );
    }
    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }

  return { source, chunks: chunks.length };
}

export async function ingestDocument(source, text) {
  const hash = hashOf(text);
  if (await isUnchanged(source, hash)) return { source, skipped: true };

  const chunks = text
    .replace(/\r\n/g, "\n")
    .split(/^(?=## )/m)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((content) => ({
      content,
      metadata: {
        source,
        heading: content.startsWith("## ")
          ? content.split("\n")[0].slice(3)
          : null,
      },
    }));

  return saveChunks(source, chunks, hash);
}

export async function ingestPdf(source, buffer) {
  const hash = hashOf(buffer);
  if (await isUnchanged(source, hash)) return { source, skipped: true };

  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text: pages } = await extractText(pdf, { mergePages: false });

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 150,
  });

  const chunks = [];
  for (let i = 0; i < pages.length; i++) {
    for (const content of await splitter.splitText(cleanText(pages[i]))) {
      chunks.push({ content, metadata: { source, page: i + 1 } });
    }
  }

  return saveChunks(source, chunks, hash);
}
