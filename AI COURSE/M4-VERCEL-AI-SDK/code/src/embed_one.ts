import 'dotenv/config';
import { embed } from 'ai';
import { google } from '@ai-sdk/google';

const { embedding, usage } = await embed({
  model: google.embeddingModel('gemini-embedding-001'),
  value: 'hi',
  dimensions: 778
});

console.log('length (dimensions):', embedding.length);
console.log('first 5 numbers   :', embedding);
console.log('type of each item :', typeof embedding[0]);
console.log('usage:', usage);