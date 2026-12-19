import 'dotenv/config';
import { embedMany, cosineSimilarity } from 'ai';
import { google } from '@ai-sdk/google';

function myCosine(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const sentences = [
  'I want my money back',
  'Please refund my order',
  'Where is my package?',
  'When will my parcel arrive?',
  'Best pizza place in Mumbai',
  'I do not want a refund',
  'mera paisa wapas chahiye'
];

const { embeddings, usage } = await embedMany({
  model: google.embeddingModel('gemini-embedding-001'),
  values: sentences,
});

console.log('vectors:', embeddings.length, '| usage:', usage);

// compare every pair
const pairs: { a: string; b: string; score: number }[] = [];
for (let i = 0; i < sentences.length; i++) {
  for (let j = i + 1; j < sentences.length; j++) {
    pairs.push({ a: sentences[i], b: sentences[j], score: myCosine(embeddings[i], embeddings[j]) });
  }
}

pairs.sort((x, y) => y.score - x.score);
for (const p of pairs) {
  console.log(`${p.score.toFixed(3)} | "${p.a}"  <->  "${p.b}"`);
}

// check your function against the SDK's
console.log(
  '\nmine :', myCosine(embeddings[0], embeddings[1]).toFixed(4),
  '\nSDK  :', cosineSimilarity(embeddings[0], embeddings[1]).toFixed(4),
);