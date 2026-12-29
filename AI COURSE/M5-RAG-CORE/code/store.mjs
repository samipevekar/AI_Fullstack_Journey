import { readFileSync } from "node:fs";
import { google } from "@ai-sdk/google";
import { embedMany } from "ai";
import pg from "pg";

const text = readFileSync("handbook.md", "utf8").replace(/\r\n/g, "\n");

const chunks = text
  .split(/^(?=## )/m)
  .map((s) => s.trim())
  .filter(Boolean);


const { embeddings } = await embedMany({
    model: google.embedding('gemini-embedding-2'),
    values: chunks,
    providerOptions: {
        google: {
            outputDimensionality: 768
        }
    }
})

console.log(embeddings.length, embeddings[0].length);
console.log(embeddings[0].slice(0, 5));


const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

await db.query("delete from chunks where metadata->>'source' = $1", ["handbook.md"]);

for (let i = 0; i < chunks.length; i++) {
  const heading = chunks[i].split("\n")[0].replace("## ", "");
  const metadata = { source: "handbook.md", heading };

  await db.query(
    "insert into chunks (content, metadata, embedding) values ($1, $2, $3)",
    [chunks[i], metadata, JSON.stringify(embeddings[i])]
  );
}

console.log("stored", chunks.length);
await db.end();