import { generateText, tool, isStepCount } from 'ai';
import { z } from 'zod';
import { ai } from './model.js';

const orders: Record<string, { status: string; eta: string }> = {
  A1042: { status: 'shipped', eta: '2026-12-18' },
  A1043: { status: 'processing', eta: '2026-12-22' },
};

const getOrderStatus = tool({
  description: 'Get the status and delivery estimate of an order by its order id',
  inputSchema: z.object({
    orderId: z.string().describe('Order id like A1042'),
  }),
  execute: async ({ orderId }) => {
    console.log('  [tool running] getOrderStatus ->', orderId);
    const order = orders[orderId.toUpperCase()];
    return order ? { orderId, ...order } : { orderId, error: 'Order not found' };
  },
});

const prompt = 'Where is my order A1042?';

// Run 1: default step limit
console.log('=== Run 1: no stopWhen ===');
const r1 = await generateText({
  model: ai.languageModel('cheap'),
  tools: { getOrderStatus },
  prompt,
});
console.log('text:', JSON.stringify(r1.text));
console.log('steps:', r1.steps.length);

// Run 2: allow a second step so the model can read the tool result
console.log('\n=== Run 2: stopWhen: isStepCount(2) ===');
const r2 = await generateText({
  model: ai.languageModel('cheap'),
  tools: { getOrderStatus },
  stopWhen: isStepCount(2),
  prompt,
});
console.log('text:', r2.text);
console.log('steps:', r2.steps.length);

r2.steps.forEach((step, i) => {
  console.log(`\n-- step ${i + 1} --`);
  console.log('tool calls  :', JSON.stringify(step.toolCalls));
  console.log('tool results:', JSON.stringify(step.toolResults));
});