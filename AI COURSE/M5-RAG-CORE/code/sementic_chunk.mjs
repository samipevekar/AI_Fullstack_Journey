import { google } from "@ai-sdk/google";
import { cosineSimilarity, embedMany } from "ai";
import { readFileSync } from "node:fs";

const THRESHOLD = 0.7;

// split into sentences and drop heading lines
const sentences = readFileSync("handbook.md", "utf8")
  .split(/(?<=[.?!])\s+|\n+/)
  .map((s) => s.trim())
  .filter((s) => s && !s.startsWith("#"));
  console.log(sentences)

const { embeddings } = await embedMany({
  model: google.embedding("gemini-embedding-2"),
  values: sentences,
  providerOptions: { google: { outputDimensionality: 768 } },
});

const chunks = [sentences[0]];

for (let i = 1; i < sentences.length; i++) {
  const score = cosineSimilarity(embeddings[i - 1], embeddings[i]);
//   console.log(score.toFixed(3), "|", sentences[i]);

  if (score >= THRESHOLD) chunks[chunks.length - 1] += " " + sentences[i];
  else chunks.push(sentences[i]);
}

// console.log(chunks);