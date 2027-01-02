import { cohere } from "@ai-sdk/cohere";
import { rerank } from "ai";

const documents = [
  "Leave requests need manager approval.",
  "Business class is allowed only for flights longer than 8 hours.",
  "Restart the VPN client if it fails to connect.",
];

const { ranking } = await rerank({
  model: cohere.reranking("rerank-v4.0-fast"),
  query: "what is the capital of japan ?",
  documents,
  topN: 3,
});

console.log(ranking);