import 'dotenv/config';
import { generateText } from 'ai';
import { google } from '@ai-sdk/google';

const prompt = 'Explain what an embedding is in 3 lines.';

// Step 1: pick model A
// const resultA = await generateText({
//   model: google('gemini-3.5-flash-lite'),
//   prompt,
// });
// console.log('--- A ---');
// console.log(resultA.text);
// console.log(resultA.usage);

// Step 2: same code, only the string changed
try {
    const resultB = await generateText({
  model: google('gemini-3.8-flash'),
  prompt,
});
console.log('--- B ---');
console.log(resultB.text);
console.log(resultB.usage);
} catch (error) {
    console.log(error.message)
}