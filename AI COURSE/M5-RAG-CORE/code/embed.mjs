import { google } from "@ai-sdk/google";
import { cosineSimilarity, embedMany } from "ai";

const docs = [
  "Employees must book economy class for all flights.",
  "Restart the VPN client if it fails to connect.",
  "Leave requests need manager approval.",
];
const question = "What is my name";

const { embeddings } = await embedMany({
  model: google.embedding("gemini-embedding-2"),
  values: [question, ...docs],
  providerOptions: { google: { outputDimensionality: 768 } },
});


const [q, ...d] = embeddings;
docs
  .map((text, i) => ({ text, score: cosineSimilarity(q, d[i]) }))
  .sort((a, b) => b.score - a.score)
  .forEach((r) => console.log(r.score.toFixed(3), r.text));

  