import { generateText, tool, isStepCount } from 'ai';
import { z } from 'zod';
import { ai } from './model.js';

// fake data
const customers: Record<string, { id: string; name: string }> = {
  'rahul@example.com': { id: 'C1', name: 'Rahul' },
};
const latestOrderByCustomer: Record<string, string> = { C1: 'A1042' };
const orders: Record<string, { status: string; eta: string }> = {
  A1042: { status: 'shipped', eta: '2026-12-18' },
  A1043: { status: 'processing', eta: '2026-12-22' },
};

const tools = {
  findCustomerByEmail: tool({
    description: 'Find a customer by email. Returns the customer id and name.',
    inputSchema: z.object({ email: z.string().describe('Customer email') }),
    execute: async ({ email }) => {
      console.log('  [tool] findCustomerByEmail', email);
      return customers[email.toLowerCase()] ?? { error: 'Customer not found' };
    },
  }),

  getLatestOrder: tool({
    description: 'Get the latest order id of a customer. Needs the customer id.',
    inputSchema: z.object({ customerId: z.string().describe('Customer id like C1') }),
    execute: async ({ customerId }) => {
      console.log('  [tool] getLatestOrder', customerId);
      const orderId = latestOrderByCustomer[customerId];
      return orderId ? { orderId } : { error: 'No orders found' };
    },
  }),

  getOrderStatus: tool({
    description: 'Get status and delivery estimate of an order by order id.',
    inputSchema: z.object({ orderId: z.string().describe('Order id like A1042') }),
    execute: async ({ orderId }) => {
      console.log('  [tool] getOrderStatus', orderId);
      const order = orders[orderId.toUpperCase()];
      return order ? { orderId, ...order } : { error: 'Order not found' };
    },
  }),
};

async function run(label: string, prompt: string) {
  console.log(`\n===== ${label} =====`);
  const result = await generateText({
    model: ai.languageModel('cheap'),
    tools,
    stopWhen: isStepCount(2),
    prompt,
  });


  result.steps.forEach((step, i) => {
    const calls = step.toolCalls.map(c => `${c.toolName}(${JSON.stringify(c.input)})`);
    console.log(
      `step ${i + 1}: ${calls.length ? calls.join(' + ') : 'final text'} | input tokens: ${step.usage.inputTokens}`
    );
  });

  console.log('steps used:', result.steps.length, '| finishReason:', result.finishReason);
  console.log('answer:', result.text || '(empty!)');
}

await run('Dependent', 'What is the status of the latest order for rahul@example.com?');
await run('Parallel', 'Check the status of orders A1042 and A1043. A1044 and A1045 A1046 and A1047 A1048 and A1049');