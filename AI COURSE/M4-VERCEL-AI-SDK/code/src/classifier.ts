import { generateText, Output } from "ai";
import { ai } from "./model.js";

export const INTENTS = [
  "order_status",
  "refund",
  "product_question",
  "complaint",
  "other",
] as const;

export type Intent = (typeof INTENTS)[number];

export async function classifyIntent(message: string): Promise<Intent> {
  const { output } = await generateText({
    model: ai.languageModel("cheap"),
    instructions: `You classify customer support messages for an online store.
                    Labels:
                    - order_status: asks where an order is, tracking, delivery time
                    - refund: wants money back, a return, or to cancel an order
                    - product_question: asks about a product, size, stock, or features
                    - complaint: unhappy about service or quality, with no clear request
                    - other: greetings, off-topic, anything else
                    Pick exactly one label.`,
    output: Output.choice({ options: INTENTS }),
    prompt: message,
    temperature: 0, // same input should give the same label
  });

  return output;
}

const tests: { message: string; expected: Intent }[] = [
  { message: "Where is my order A1042?", expected: "order_status" },
  { message: "When will my package arrive?", expected: "order_status" },
  { message: "I want my money back for this phone", expected: "refund" },
  { message: "Please cancel my order and refund me", expected: "refund" },
  { message: "Does this shirt come in size L?", expected: "product_question" },
  { message: "Is the laptop in stock?", expected: "product_question" },
  {
    message: "Your service is terrible, nobody replies",
    expected: "complaint",
  },
  { message: "The product quality is very bad", expected: "complaint" },
  { message: "hello", expected: "other" },
  { message: "What is the capital of France?", expected: "other" },
];

let correct = 0;

for (const t of tests) {
  const got = await classifyIntent(t.message);
  const ok = got === t.expected;
  if (ok) correct++;
  console.log(
    `${ok ? "OK  " : "MISS"} | expected: ${t.expected} | got: ${got} | "${t.message}"`,
  );
}

console.log(`\nAccuracy: ${correct}/${tests.length}`);
