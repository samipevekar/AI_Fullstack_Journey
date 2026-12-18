import { generateText, tool } from 'ai';
import { z } from 'zod';
import { ai } from './model.js';

type Descs = Record<string, string>;

function makeTools(d: Descs) {
  return {
    getOrderStatus: tool({
      description: d.getOrderStatus,
      inputSchema: z.object({ orderId: z.string().describe('Order id like A1042') }),
      execute: async ({ orderId }) => ({ orderId, status: 'shipped' }),
    }),
    cancelOrder: tool({
      description: d.cancelOrder,
      inputSchema: z.object({ orderId: z.string().describe('Order id like A1042') }),
      execute: async ({ orderId }) => ({ orderId, cancelled: true }), // demo stub
    }),
    getRefundPolicy: tool({
      description: d.getRefundPolicy,
      inputSchema: z.object({}),
      execute: async () => ({ policy: 'Returns accepted within 30 days.' }),
    }),
    searchProducts: tool({
      description: d.searchProducts,
      inputSchema: z.object({ query: z.string().describe('Product search text') }),
      execute: async ({ query }) => ({ query, results: [] }),
    }),
    getCustomerOrders: tool({
      description: d.getCustomerOrders,
      inputSchema: z.object({ email: z.string().describe('Customer email') }),
      execute: async ({ email }) => ({ email, orderIds: ['A1042'] }),
    }),
  };
}

const vague: Descs = {
  getOrderStatus: 'Gets order info',
  cancelOrder: 'Order action',
  getRefundPolicy: 'Policy info',
  searchProducts: 'Search',
  getCustomerOrders: 'Orders for a user',
};

const good: Descs = {
  getOrderStatus:
    'Get the shipping status and delivery estimate of ONE order. Use when the user asks where an order is or when it arrives. Needs an order id like A1042. Not for refunds or cancellations.',
  cancelOrder:
    'Cancel ONE order. Use only when the user clearly asks to cancel an order and gives an order id.',
  getRefundPolicy:
    'Get the store return and refund rules (time limits, conditions). Use for general questions about returns or refunds. Not for checking a specific order.',
  searchProducts:
    'Search the product catalog by text. Use when the user asks about products, price, stock or features.',
  getCustomerOrders:
    'List all order ids for a customer by email. Use when the user wants to see their orders and has not given an order id.',
};

const tests: { prompt: string; expected: string }[] = [
  { prompt: 'Where is order A1042?', expected: 'getOrderStatus' },
  { prompt: 'Please cancel A1043', expected: 'cancelOrder' },
  { prompt: 'How many days do I have to return something?', expected: 'getRefundPolicy' },
  { prompt: 'Can I get a refund after 30 days?', expected: 'getRefundPolicy' },
  { prompt: 'Do you have wireless earbuds under 2000?', expected: 'searchProducts' },
  { prompt: 'Show all orders for rahul@example.com', expected: 'getCustomerOrders' },
  { prompt: 'hello', expected: 'none' },
  { prompt: 'Has my blue shirt shipped yet?', expected: 'none' }, // no id: should ask, not guess
];

async function evaluate(name: string, descs: Descs) {
  const tools = makeTools(descs);
  let correct = 0;
  console.log(`\n===== ${name} descriptions =====`);

  for (const t of tests) {
    const result = await generateText({
      model: ai.languageModel('cheap'),
      tools,
      temperature: 0,
      prompt: t.prompt,
    });
    const picked = result.steps[0].toolCalls[0]?.toolName ?? 'none';
    const ok = picked === t.expected;
    if (ok) correct++;
    console.log(`${ok ? 'OK  ' : 'MISS'} | expected: ${t.expected} | got: ${picked} | "${t.prompt}"`);
  }
  console.log(`Accuracy: ${correct}/${tests.length}`);
}

await evaluate('VAGUE', vague);
await evaluate('GOOD', good);