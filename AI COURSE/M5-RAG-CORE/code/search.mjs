import { google } from "@ai-sdk/google";
import pg from "pg";
import { embed, generateText } from "ai";

const question = "can i travel business class ?";

const { embedding } = await embed({
  model: google.embedding("gemini-embedding-2"),
  value: question,
  providerOptions: { google: { outputDimensionality: 768 } },
});

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

const { rows } = await db.query(
  `
    select content, metadata->>'heading' as heading,
    1 - (embedding <=> $1) as similarity
    from chunks
    order by embedding <=> $1
    limit 3
  `,
  [JSON.stringify(embedding)]
);

// console.log(rows);
await db.end();


const context = rows.map((r) => `[${r.heading}]\n${r.content}`).join("\n\n");

const { text } = await generateText({
  model: google("gemini-3.5-flash-lite"),
  system:
    "Answer only from the context. If the answer is not there, say \"I don't know\". Mention the section name you used.",
  prompt: `Context:\n${context}\n\nQuestion: ${question}`,
});

console.log(text);