import 'dotenv/config';
import { embed, embedMany, cosineSimilarity } from 'ai';
import { google } from '@ai-sdk/google';

const model = google.embeddingModel('gemini-embedding-001');

const faq = [
  { q: 'How long does delivery take?', a: 'Standard delivery takes 3-5 business days.' },
  { q: 'What is your refund and return policy?', a: 'Returns are accepted within 30 days of delivery.' },
  { q: 'How do I cancel my order?', a: 'You can cancel before the order is shipped from My Orders.' },
  { q: 'How can I track my order?', a: 'Open My Orders and click Track on the order.' },
  { q: 'Which payment methods do you accept?', a: 'We accept UPI, cards, net banking and cash on delivery.' },
  { q: 'Who pays for return shipping?', a: 'Return shipping is free for damaged or wrong items.' },
  { q: 'What are your support hours?', a: 'Support is available 9am to 6pm IST, Monday to Saturday.' },
  { q: 'Do you ship internationally?', a: 'Currently we ship only within India.' },
];

// build the index once
const { embeddings } = await embedMany({ model, values: faq.map(f => f.q) });
const index = faq.map((f, i) => ({ ...f, vector: embeddings[i] }));
console.log(embeddings.length)

async function search(query: string, topK = 3) {
  const { embedding } = await embed({ model, value: query });
  return index
    .map(item => ({ q: item.q, a: item.a, score: cosineSimilarity(embedding, item.vector) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, topK);
}

const queries = [
  'How many days do I have to send a product back?',
  'mera order kab tak aayega',
  'can I pay with UPI?',
  'Where is order A1042?',
  'I do not want to cancel my order',
  'best pizza place in Mumbai',
];

for (const query of queries) {
  console.log(`\nQ: ${query}`);
  const results = await search(query);
  const MIN_SCORE = 0.58;
if (results[0].score < MIN_SCORE) console.log('  -> no good match');
  results.forEach((r, i) => console.log(`  ${i + 1}. ${r.score.toFixed(3)} | ${r.q}`));
}