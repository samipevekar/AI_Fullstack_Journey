import { google } from "@ai-sdk/google";
import { embed, generateText, embedMany } from "ai";
import pg from "pg";
import { extractText, getDocumentProxy } from "unpdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function answerQuestion(question) {
  const { embedding } = await embed({
    model: google.embedding("gemini-embedding-2"),
    value: question,
    providerOptions: {
      google: {
        outputDimensionality: 768,
      },
    },
  });

  const { rows } = await db.query(
    `
        select content, metadata, 1 - (embedding <=> $1) as similarity
        from chunks order by embedding <=> $1 limit 3
    `,
    [JSON.stringify(embedding)],
  );

  const relevant = rows.filter((r) => r.similarity >= 0.65);

  if (relevant.length === 0) {
    return { answer: "I don't know", sources: [] };
  }

  const context = relevant.map((r) => r.content).join("\n\n");

  const { text } = await generateText({
    model: google("gemini-3.5-flash-lite"),
    prompt: `Context:\n${context}\n\nQuestion: ${question}`,
    system:
      'Answer only from the context. If the answer is not there, say "I don\'t know".',
  });

  return { answer: text, sources: relevant.map((r) => r.metadata) };
}


async function saveChunks(source, chunks) {
  if (chunks.length === 0) throw new Error("no text found");

  const { embeddings } = await embedMany({
    model: google.embedding("gemini-embedding-2"),
    values: chunks.map((c) => c.content),
    providerOptions: { google: { outputDimensionality: 768 } },
  });

  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query("delete from chunks where metadata->>'source' = $1", [source]);

    for (let i = 0; i < chunks.length; i++) {
      await client.query(
        "insert into chunks (content, metadata, embedding) values ($1, $2, $3)",
        [chunks[i].content, chunks[i].metadata, JSON.stringify(embeddings[i])]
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
  const chunks = text
    .replace(/\r\n/g, "\n")
    .split(/^(?=## )/m)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((content) => ({
      content,
      metadata: { source, heading: content.startsWith("## ") ? content.split("\n")[0].slice(3) : null },
    }));

  return saveChunks(source, chunks);
}

export async function ingestPdf(source, buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text: pages } = await extractText(pdf, { mergePages: false });

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 150,
  });

  const chunks = [];
  for (let i = 0; i < pages.length; i++) {
    for (const content of await splitter.splitText(pages[i])) {
      chunks.push({ content, metadata: { source, page: i + 1 } });
    }
  }

  return saveChunks(source, chunks);
}