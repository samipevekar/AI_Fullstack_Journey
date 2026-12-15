// import { generateText, Output } from 'ai';
// import { z } from 'zod';
// import { ai } from './model.js';

// const ticketSchema = z.object({
//   customerName: z.string().describe('Customer name, or "unknown"'),
//   orderId: z.string().nullable().describe('Order id if mentioned, else null'),
//   issue: z.string().describe('One-line summary of the problem'),
//   sentiment: z.enum(['positive', 'neutral', 'negative']),
//   urgent: z.boolean().describe('true if the customer mentions a deadline or urgency'),
// });

// const message = `Hi, I'm Rahul. My order #A1042 hasn't arrived for 10 days
// and nobody is replying to my emails. I need it before Friday!!`;

// const { output } = await generateText({
//   model: ai.languageModel('cheap'),
//   output: Output.object({ schema: ticketSchema }),
//   prompt: `Extract the ticket details from this customer message:\n\n${message}`,
// });

// console.log(output);
// console.log('Sentiment is:', output.sentiment); // typed, autocomplete works


// ------------------------------------------------------------------------------------------


// import { generateText, Output } from 'ai';
// import { z } from 'zod';
// import { ai } from './model.js';

// // 1) choice: pick exactly one label
// const { output: intent, usage } = await generateText({
//   model: ai.languageModel('cheap'),
//   output: Output.choice({
//     options: ['order_status', 'refund', 'complaint', 'other'] as const,
//   }),
//   prompt: 'Classify the intent of this message: "what is current weather"',
// });

// console.log('intent:', intent);
// console.log('out tokens:', usage.outputTokens);

// // 2) array: extract a list of structured items
// const { output: items } = await generateText({
//   model: ai.languageModel('cheap'),
//   output: Output.array({
//     element: z.object({
//       name: z.string(),
//       quantity: z.number(),
//     }),
//     minItems: 1,
//     maxItems:2
//   }),
//   prompt: 'Extract the ordered items: "I want 2 pizzas, 1 coke and 3 garlic breads"',
// });

// console.log(items);
// for (const item of items) {
//   console.log(`${item.quantity} x ${item.name}`); // typed
// }



// -------------------------------------------------------------------------------------------

import { generateText, Output, NoObjectGeneratedError } from 'ai';
import { z } from 'zod';
import { ai } from './model.js';

const schema = z.object({
  customerName: z.string(),
  issue: z.string(),
  urgent: z.boolean(),
});

const message = `Hi, I'm Rahul. My order #A1042 hasn't arrived and I need it by Friday!`;

// Part A: force a failure and inspect the error
try {
  await generateText({
    model: ai.languageModel('cheap'),
    output: Output.object({ schema }),
    maxOutputTokens: 5, // too small on purpose
    prompt: `Extract ticket details: ${message}`,
  });
} catch (error) {
  if (NoObjectGeneratedError.isInstance(error)) {
    console.log('Invalid output!');
    console.log('finishReason:', error.finishReason);
    console.log('model wrote:', error.text);
    console.log('cause:', error.cause?.message);
  } else {
    throw error;
  }
}

// Part B: retry, then escalate to the stronger model
async function extractTicket(text: string) {
  const attempts = [
    { alias: 'cheap', maxOutputTokens: 5 },     // will fail (demo)
    { alias: 'smart', maxOutputTokens: undefined }, // escalate, no limit
  ];

  for (const { alias, maxOutputTokens } of attempts) {
    try {
      const { output } = await generateText({
        model: ai.languageModel(alias),
        output: Output.object({ schema }),
        maxOutputTokens,
        prompt: `Extract ticket details: ${text}`,
      });
      console.log(`succeeded on: ${alias}`);
      return output;
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        console.log(`failed on ${alias} (${error.finishReason}), trying next...`);
        continue;
      }
      throw error; // network/auth errors: don't hide them
    }
  }
  return null; // everything failed, caller decides what to do
}

console.log(await extractTicket(message));