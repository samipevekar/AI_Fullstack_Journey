import 'dotenv/config';
import { generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';

const prompt = 'Explain what an embedding is in 3 lines.';

const candidates = [
  { name: 'gemini', model: google('gemini-3.5-flash-lite') },
  { name: 'groq', model: groq('openai/gpt-oss-20b') },
];

for (const { name, model } of candidates) {
  try {
    const start = performance.now();
    const result = await generateText({ model, prompt });
    const ms = Math.round(performance.now() - start);

    const u = result.usage;
    console.log(`\n--- ${name} (${ms} ms) ---`);
    console.log(result.text);
    console.log(`in: ${u.inputTokens} | out: ${u.outputTokens} | total: ${u.totalTokens}`);
  } catch (e) {
    console.log(`\n--- ${name} failed ---`);
    console.log(e instanceof Error ? e.message : e);
  }
}