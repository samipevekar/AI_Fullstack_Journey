import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
// import { model } from './model.js';

const result = streamText({
  model: google("gemini-3.5-flash-lite"),
  instructions: 'You are a tutor.',
  prompt: 'Explain temperature in LLMs in 4 lines.',
});

for await(let chunk of result.textStream){
    process.stdout.write(chunk)
}