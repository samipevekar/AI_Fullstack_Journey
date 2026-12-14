# Module 4 --- Vercel AI SDK (JavaScript / TypeScript)

> **Roadmap:** AI Full Stack Developer Roadmap v3\
> **Estimated time:** 14 hours\
> **Prerequisites:** Module 2 --- LLM API Fundamentals; Module 3 ---
> Prompt and Context Engineering\
> **Main outcome:** Build a Next.js support chatbot that streams
> responses, calls a database tool, classifies intent with structured
> output, and saves chat history.

> **Version note (important):** These notes use the current AI SDK Core
> style: `generateText`, `streamText`, `Output.object`, `tool`,
> `stopWhen`, and the current transport-based `useChat` API. Older
> tutorials may show `generateObject`, `maxSteps`, `useChat` input
> state, `append`, or `handleSubmit`. Those examples belong to older SDK
> versions. Check the installed package's documentation before copying
> older code.

------------------------------------------------------------------------

## 1. What is the Vercel AI SDK?

The **Vercel AI SDK** is a TypeScript toolkit that makes it easier to
build AI features in JavaScript applications.

It provides a common interface for: - Calling language models from
different providers. - Generating complete text or streaming text. -
Generating structured data using schemas. - Giving models tools that can
execute application code. - Creating chat interfaces with React hooks. -
Generating embeddings.

It does not replace the LLM. The SDK is the integration layer between
your application and the model provider.

### Main parts

  -----------------------------------------------------------------------
  Part                                Responsibility
  ----------------------------------- -----------------------------------
  AI SDK Core (`ai`)                  Text generation, streaming,
                                      structured output, tools,
                                      embeddings

  Provider package                    Connects the SDK to OpenAI, Google,
                                      Anthropic, etc.

  AI SDK UI (`@ai-sdk/react`)         React hooks such as `useChat` for
                                      chat interfaces
  -----------------------------------------------------------------------

### Typical request flow

``` text
React / Next.js UI
       |
       | useChat() sends a message
       v
Next.js API route (/api/chat)
       |
       | streamText()
       v
AI SDK Provider (OpenAI / Google / Anthropic)
       |
       v
LLM response / tool call
       |
       +------ Tool execution (database, API, etc.)
       |                  |
       |<-----------------+
       |
       v
Stream response back to UI
       |
       v
Save conversation in database
```

------------------------------------------------------------------------

## 2. Project setup

Create a Next.js project:

``` bash
npx create-next-app@latest ai-sdk-demo
cd ai-sdk-demo
```

Install the SDK, provider, React integration, and Zod:

``` bash
npm install ai @ai-sdk/react @ai-sdk/openai zod
```

For Google Gemini, install its provider too:

``` bash
npm install @ai-sdk/google
```

### Environment variables

Create `.env.local`:

``` env
OPENAI_API_KEY=your_openai_api_key
GOOGLE_GENERATIVE_AI_API_KEY=your_google_api_key
```

Do not prefix server API keys with `NEXT_PUBLIC_`. That prefix makes a
variable available to browser-side code.

Add `.env*` files containing secrets to `.gitignore`. Never commit real
API keys to GitHub.

------------------------------------------------------------------------

# Topic 1 --- Text Generation (4 hours)

## 3. Providers and models

A **provider** is the company/service that gives access to models.
Examples include OpenAI, Google, and Anthropic.

A **model** is the particular LLM you choose from that provider.

The provider package translates the AI SDK's common interface into the
provider's API format. This reduces provider-specific code and makes
switching easier.

### OpenAI provider

``` ts
// lib/ai.ts
import { openai } from "@ai-sdk/openai";

export const model = openai("gpt-4.1-mini");
```

### Google provider

``` ts
import { google } from "@ai-sdk/google";

const model = google("gemini-2.5-flash");
```

Use model IDs that are currently available to your provider account.
Model names and availability can change.

### Switching models

``` ts
import { openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";

const selectedProvider = process.env.AI_PROVIDER;

const model =
  selectedProvider === "google"
    ? google("gemini-2.5-flash")
    : openai("gpt-4.1-mini");
```

Now the rest of your AI SDK code can use `model` without changing its
generation logic.

**Remember:** The SDK standardizes the integration, but models from
different providers can still differ in capabilities, pricing, context
limits, tool support, and output quality.

Official guide: https://ai-sdk.dev/docs/foundations/providers-and-models

------------------------------------------------------------------------

## 4. `generateText()` --- Generate a complete response

Use `generateText()` when you want to wait for the complete model
response before continuing.

Typical use cases: - Summarizing a document. - Generating an email. -
Creating a report. - Generating text in a background job. - Calling a
model where live streaming is not required.

``` ts
// app/api/generate/route.ts
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function POST(req: Request) {
  const { prompt } = await req.json();

  const result = await generateText({
    model: openai("gpt-4.1-mini"),
    system: "You are a helpful technical assistant.",
    prompt,
    temperature: 0.4,
    maxOutputTokens: 500,
  });

  return Response.json({
    text: result.text,
    usage: result.usage,
  });
}
```

Example request:

``` ts
const response = await fetch("/api/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    prompt: "Explain REST APIs in simple words.",
  }),
});

const data = await response.json();
console.log(data.text);
```

### Important result properties

``` ts
const result = await generateText({
  model: openai("gpt-4.1-mini"),
  prompt: "Explain Node.js in one paragraph.",
});

console.log(result.text);        // Generated text
console.log(result.usage);       // Token usage information
console.log(result.finishReason); // Why generation finished
```

`generateText()` returns after generation is complete.

------------------------------------------------------------------------

## 5. `streamText()` --- Stream a response

With normal generation, the application waits for the complete response.
With streaming, the server can send generated text chunks to the client
as they become available.

``` text
generateText:
Request ----------------------> Complete response

streamText:
Request ----> "Hello" ----> " there" ----> "!"
```

Streaming improves perceived responsiveness. It does not necessarily
make the model generate tokens faster.

### Backend streaming route

``` ts
// app/api/stream/route.ts
import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function POST(req: Request) {
  const { prompt } = await req.json();

  const result = streamText({
    model: openai("gpt-4.1-mini"),
    system: "You are a helpful assistant.",
    prompt,
    onError({ error }) {
      console.error("Streaming error:", error);
    },
  });

  return result.toTextStreamResponse();
}
```

The response is a stream, not a normal JSON response. The client must
read the stream progressively.

### Reading a text stream manually

``` ts
const response = await fetch("/api/stream", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    prompt: "Explain how a database index works.",
  }),
});

if (!response.body) {
  throw new Error("Response body is missing");
}

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { value, done } = await reader.read();

  if (done) break;

  const chunk = decoder.decode(value, { stream: true });
  console.log(chunk);
}
```

For a real chatbot, prefer AI SDK UI's `useChat` and UI message stream
instead of manually implementing stream parsing.

### `generateText()` vs `streamText()`

  -----------------------------------------------------------------------
  `generateText()`                    `streamText()`
  ----------------------------------- -----------------------------------
  Waits for complete output           Sends output progressively

  Useful for reports and background   Useful for chat and live interfaces
  tasks                               

  Read `result.text`                  Consume `result.textStream` or
                                      return a stream response

  Simpler when streaming is           Better perceived responsiveness
  unnecessary                         
  -----------------------------------------------------------------------

Official guide: https://ai-sdk.dev/docs/ai-sdk-core/generating-text

------------------------------------------------------------------------

## 6. `useChat()` --- Build a React chatbot

`useChat()` is a hook from `@ai-sdk/react`. It manages chat messages and
consumes the stream returned by your backend.

It helps with: - Keeping the message list in React state. - Sending
messages to the API route. - Receiving streamed assistant messages. -
Exposing request status and errors.

### Backend route for `useChat`

``` ts
// app/api/chat/route.ts
import { convertToModelMessages, streamText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: openai("gpt-4.1-mini"),
    system: "You are a helpful customer support assistant.",
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}
```

Why `convertToModelMessages()`?

-   `useChat` works with `UIMessage[]`, which is designed for the
    frontend and can contain UI-specific information.
-   The model expects `ModelMessage[]`.
-   `convertToModelMessages()` converts the UI messages into the
    model-compatible format.

### Frontend chatbot

``` tsx
// app/page.tsx
"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";

export default function ChatPage() {
  const [input, setInput] = useState("");

  const {
    messages,
    sendMessage,
    status,
    error,
  } = useChat();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!input.trim()) return;

    await sendMessage({ text: input });
    setInput("");
  }

  return (
    <main>
      <h1>AI Chatbot</h1>

      <div>
        {messages.map((message) => (
          <div key={message.id}>
            <strong>{message.role}:</strong>

            {message.parts.map((part, index) =>
              part.type === "text" ? (
                <p key={index}>{part.text}</p>
              ) : null
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask something..."
        />

        <button disabled={status !== "ready"}>
          Send
        </button>
      </form>

      {status === "submitted" && <p>Sending...</p>}
      {status === "streaming" && <p>AI is responding...</p>}
      {status === "error" && <p>{error?.message}</p>}
    </main>
  );
}
```

### Important `useChat()` concepts

  Property          Meaning
  ----------------- --------------------------------
  `messages`        Current conversation messages
  `sendMessage()`   Sends a message to the backend
  `status`          Current chat state
  `error`           Request error, if one occurred
  `stop()`          Stops the active generation

Common status values:

-   `ready` --- ready for another message.
-   `submitted` --- request sent; waiting for the response stream.
-   `streaming` --- receiving the response.
-   `error` --- request failed.

**Version warning:** Current `useChat` uses a transport-based API and
does not manage the text input state for you. Manage the input with
React's `useState`. Older tutorials may use `input`,
`handleInputChange`, and `handleSubmit` returned directly by `useChat`.

Official guide: https://ai-sdk.dev/docs/ai-sdk-ui/chatbot

------------------------------------------------------------------------

# Topic 2 --- Structured Output (3 hours)

## 7. What is structured output?

Normally, an LLM returns free-form text:

``` text
The candidate has good JavaScript knowledge and some experience
with React. The overall score is 85.
```

But applications often need predictable data that can be used directly
in code.

For example:

``` json
{
  "candidate": "Sami",
  "score": 85,
  "skills": ["JavaScript", "React"],
  "passed": true
}
```

**Structured output** means asking the model to generate data that
follows a predefined schema.

Why is it useful? - Predictable response shape. - Easier integration
with databases and APIs. - Type-safe application code. - Validation of
generated data.

## 8. Zod schema with `Output.object()`

Zod defines the structure and validates the generated result.

Install:

``` bash
npm install zod
```

Example:

``` ts
// app/api/analyze/route.ts
import { generateText, Output } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const candidateSchema = z.object({
  name: z.string(),
  score: z.number().min(0).max(100),
  skills: z.array(z.string()),
  passed: z.boolean(),
});

export async function POST(req: Request) {
  const { resume } = await req.json();

  const { output } = await generateText({
    model: openai("gpt-4.1-mini"),

    output: Output.object({
      schema: candidateSchema,
    }),

    prompt: `
      Analyze this resume and return the candidate's details.
      Resume:
      ${resume}
    `,
  });

  return Response.json(output);
}
```

Possible output:

``` json
{
  "name": "Sami",
  "score": 85,
  "skills": ["JavaScript", "React", "Node.js"],
  "passed": true
}
```

The SDK uses the schema to guide structured generation and validate the
parsed result.

### Common Zod types

``` ts
const userSchema = z.object({
  name: z.string(),
  age: z.number(),
  email: z.string().email(),
  isActive: z.boolean(),
  skills: z.array(z.string()),
  bio: z.string().nullable(),
});
```

### Infer TypeScript types from Zod

Avoid defining the same shape twice.

``` ts
type Candidate = z.infer<typeof candidateSchema>;
```

Now `Candidate` is inferred from the schema.

### Other Output helpers

``` ts
import { Output } from "ai";
```

  Helper                         Purpose
  ------------------------------ -------------------------------------------
  `Output.text()`                Plain text
  `Output.object({ schema })`    One object matching a schema
  `Output.array({ element })`    Array of schema-validated elements
  `Output.choice({ options })`   Choose from defined options
  `Output.json()`                Valid JSON without a strict object schema

Example classification:

``` ts
const { output } = await generateText({
  model: openai("gpt-4.1-mini"),

  output: Output.choice({
    options: ["sales", "support", "billing", "other"],
  }),

  prompt: "Classify this message: My payment was deducted twice.",
});

console.log(output); // e.g. "billing"
```

### Important: `Output.object()` vs `Output.json()`

-   `Output.object()` validates the output against a defined schema.
-   `Output.json()` ensures the output is valid JSON, but does not
    enforce your application's specific object shape and field types.

### What about `generateObject()`?

Older AI SDK tutorials use `generateObject()` and `streamObject()`. The
current recommended structured-output approach is `generateText()` or
`streamText()` with the `output` option, such as
`Output.object({ schema })`.

Official guide:
https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data

------------------------------------------------------------------------

# Topic 3 --- Tools and Multi-step Execution (4 hours)

## 9. What is tool calling?

Tool calling allows an LLM to request that your application execute a
function.

A model does not automatically get access to your database, APIs, or
application code. You define tools and provide their descriptions and
input schemas. The SDK/provider handles the model's tool-call request,
and your application executes the function when configured to do so.

### Example without tool calling

User: "What is the status of order 101?"

The model does not know your private order database. It might guess,
which is unsafe.

### Example with tool calling

``` text
User: What is the status of order 101?
                 |
                 v
             LLM receives
                 |
                 v
       Decides to call getOrderStatus
                 |
                 v
        Your backend executes tool
                 |
                 v
          Database returns:
          { status: "Shipped" }
                 |
                 v
       Result is sent back to LLM
                 |
                 v
       "Your order has been shipped."
```

The model decides **which tool to request and what arguments to
provide**. Your code controls what the tool actually does.

## 10. Define a tool

A tool commonly contains:

  Property        Purpose
  --------------- ------------------------------------------------
  `description`   Explains what the tool does and when to use it
  `inputSchema`   Defines and validates the input arguments
  `execute`       Function that runs when the tool is called

Example:

``` ts
import { tool } from "ai";
import { z } from "zod";

const getOrderStatus = tool({
  description: "Get the current status of an order using its order ID.",

  inputSchema: z.object({
    orderId: z.string().describe("The customer's order ID"),
  }),

  execute: async ({ orderId }) => {
    // In a real application, query your database here.
    return {
      orderId,
      status: "Shipped",
    };
  },
});
```

The schema tells the model what arguments it should provide. Zod
validates the tool input before execution.

## 11. Use a tool with `generateText()`

``` ts
import { generateText, tool, isStepCount } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const result = await generateText({
  model: openai("gpt-4.1-mini"),

  tools: {
    getOrderStatus: tool({
      description: "Get an order's status using its ID.",

      inputSchema: z.object({
        orderId: z.string(),
      }),

      execute: async ({ orderId }) => {
        // Replace this with a real database query.
        return {
          orderId,
          status: "Shipped",
        };
      },
    }),
  },

  prompt: "What is the status of order ORD-101?",
});

console.log(result.text);
console.log(result.toolCalls);
console.log(result.toolResults);
```

The SDK can execute tools that have an `execute` function and provide
their results to the model.

## 12. Multi-step tool execution

A tool call does not always finish the user's request. The model may
need to call another tool after receiving the first result.

Example:

User: "Tell me the total sales for this month."

The model might need to:

1.  Call `getDatabaseSchema` to understand the database.
2.  Call `getSalesData` to retrieve the required records.
3.  Read the returned data.
4.  Generate the final answer.

This is called **multi-step tool execution**.

``` text
User question
     |
     v
LLM step 1
     |
     v
Call getDatabaseSchema
     |
     v
Tool result: table and column information
     |
     v
LLM step 2
     |
     v
Call getSalesData
     |
     v
Tool result: sales records
     |
     v
LLM step 3
     |
     v
Final answer
```

### `stopWhen`

The SDK needs a stopping condition so it knows when to stop repeating
model/tool steps.

``` ts
import { generateText, tool, isStepCount } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const result = await generateText({
  model: openai("gpt-4.1-mini"),

  tools: {
    getCurrentDate: tool({
      description: "Get today's date.",
      inputSchema: z.object({}),

      execute: async () => ({
        date: new Date().toISOString().slice(0, 10),
      }),
    }),

    getOrderStatus: tool({
      description: "Get the status of an order.",
      inputSchema: z.object({
        orderId: z.string(),
      }),

      execute: async ({ orderId }) => ({
        orderId,
        status: "Delivered",
      }),
    }),
  },

  stopWhen: isStepCount(5),

  prompt: "Check the status of order ORD-101 and tell me today's date.",
});

console.log(result.text);
console.log(result.steps);
```

`isStepCount(5)` allows the operation to run up to five steps. Choose a
sensible limit for your task to avoid excessive model calls and tool
execution.

### Important tool-calling terms

-   **Tool call:** The model's request to execute a particular tool with
    arguments.
-   **Tool execution:** Your application's function runs.
-   **Tool result:** The data returned by that function.
-   **Multi-step execution:** The model and tools repeat this cycle
    until the stopping condition is met or the model finishes.

### Tool security

Never assume that a model-generated tool call is authorized just because
the model requested it.

-   Authenticate the user.
-   Check database ownership and permissions on the server.
-   Validate tool inputs.
-   Restrict tools to the minimum permissions they need.
-   Do not expose private API keys or database credentials to the model.
-   Use approval for sensitive or destructive actions.
-   Set a maximum step count.

### Example: safer database access

For a natural-language SQL agent, do not execute arbitrary SQL generated
by the model.

Prefer: - Read-only database credentials where possible. - Allow-listed
tables and columns. - SELECT-only query validation. - Parameterized
queries for user-provided values. - Query timeouts and result limits. -
Server-side authorization checks.

A simple keyword check alone is not a complete SQL security solution.

Official guide:
https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling

------------------------------------------------------------------------

# Topic 4 --- Embeddings and Saved Chats (2 hours)

## 13. Embeddings API

An embedding converts text into a numerical vector that represents
semantic information.

For example:

``` text
"How do I reset my password?"
                 |
                 v
          Embedding model
                 |
                 v
       [0.12, -0.34, 0.81, ...]
```

Similar meanings tend to have vectors that are close in vector space.

Embeddings are useful for: - Semantic search. - Finding similar
documents. - Recommendations. - RAG (Retrieval-Augmented Generation).

You will study embeddings and vector search deeply in Module 5. Here,
learn how to call the embedding API using the AI SDK.

### Generate one embedding with `embed()`

``` ts
import { embed } from "ai";
import { openai } from "@ai-sdk/openai";

const result = await embed({
  model: openai.embedding("text-embedding-3-small"),
  value: "How do I reset my password?",
});

console.log(result.embedding);
console.log(result.usage);
```

`result.embedding` is an array of numbers representing the input text.

### Generate multiple embeddings with `embedMany()`

Use `embedMany()` when you need to embed multiple texts.

``` ts
import { embedMany } from "ai";
import { openai } from "@ai-sdk/openai";

const result = await embedMany({
  model: openai.embedding("text-embedding-3-small"),

  values: [
    "How do I reset my password?",
    "How can I change my account password?",
    "What is the capital of India?",
  ],
});

console.log(result.embeddings);
```

`embedMany()` can split large requests into smaller batches according to
provider/model limits.

### Save embeddings

In a real RAG application, store the vector alongside its source text
and metadata in a vector-capable database.

Conceptual example:

``` ts
const { embedding } = await embed({
  model: openai.embedding("text-embedding-3-small"),
  value: "Our refund policy allows returns within 30 days.",
});

// Example only: use your vector database's actual API.
await db.document.create({
  data: {
    content: "Our refund policy allows returns within 30 days.",
    embedding,
  },
});
```

The exact database field type and insertion syntax depend on your
database. Module 5 covers this in detail.

Official references: -
https://ai-sdk.dev/docs/reference/ai-sdk-core/embed -
https://ai-sdk.dev/docs/reference/ai-sdk-core/embed-many

------------------------------------------------------------------------

## 14. Message persistence --- Save chats in a database

Chat messages stored only in React state disappear when the page is
refreshed or the user leaves the application.

**Message persistence** means saving conversations in a database so
users can retrieve them later.

A basic database design:

### `chats` table

  Column        Example
  ------------- ---------------
  `id`          `chat_101`
  `userId`      `user_1`
  `title`       Order support
  `createdAt`   Timestamp

### `messages` table

  Column        Example
  ------------- --------------------
  `id`          `msg_101`
  `chatId`      `chat_101`
  `role`        `user`
  `content`     Where is my order?
  `createdAt`   Timestamp

Relationship:

``` text
User
  |
  | one-to-many
  v
Chats
  |
  | one-to-many
  v
Messages
```

### Save and load messages (Prisma-style example)

``` ts
// lib/chat-store.ts

import { prisma } from "@/lib/prisma";

export async function saveMessages(
  chatId: string,
  messages: Array<{
    id: string;
    role: string;
    content: string;
  }>
) {
  // In production, verify that the authenticated user owns this chat.
  await prisma.message.createMany({
    data: messages.map((message) => ({
      id: message.id,
      chatId,
      role: message.role,
      content: message.content,
    })),
    skipDuplicates: true,
  });
}

export async function getMessages(chatId: string) {
  return prisma.message.findMany({
    where: { chatId },
    orderBy: { createdAt: "asc" },
  });
}
```

This is an illustrative text-only persistence example. For production AI
SDK chats, preserve the complete UI message structure, including tool
parts and metadata when used, rather than storing only flattened text.

### Save the completed assistant response

The current UI message stream supports an `onFinish` callback. It
receives the completed UI messages.

``` ts
// app/api/chat/route.ts
import {
  convertToModelMessages,
  streamText,
  type UIMessage,
} from "ai";
import { openai } from "@ai-sdk/openai";
// import { saveChat } from "@/lib/chat-store";

export async function POST(req: Request) {
  const { messages, chatId } = await req.json() as {
    messages: UIMessage[];
    chatId: string;
  };

  // Authenticate the user and verify ownership of chatId here.

  const result = streamText({
    model: openai("gpt-4.1-mini"),
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,

    onFinish: async ({ messages: completedMessages }) => {
      // Persist completedMessages using your database layer.
      // await saveChat(chatId, completedMessages);
      console.log("Conversation completed:", completedMessages.length);
    },
  });
}
```

The database save call is intentionally left as an integration point
because the exact schema and chat-store implementation depend on your
project.

### Important persistence concepts

-   A **chat ID** identifies a conversation.
-   A **message ID** identifies an individual message.
-   A **user ID** identifies the owner.
-   Load messages by chat ID when the user opens a conversation.
-   Save completed messages after the stream finishes.
-   Verify ownership on the server before loading or saving any chat.
-   Preserve tool calls/results and metadata if your application uses
    them.

Official guide:
https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence

------------------------------------------------------------------------

# Topic 5 --- Deployment and Limits (1 hour)

## 15. Environment keys

API keys must stay on the server.

Correct:

``` env
OPENAI_API_KEY=your_secret_key
```

Server-side usage:

``` ts
import { openai } from "@ai-sdk/openai";

const model = openai("gpt-4.1-mini");
```

Incorrect:

``` env
NEXT_PUBLIC_OPENAI_API_KEY=your_secret_key
```

Never expose provider secrets to browser code or commit them to Git.

### Deployment checklist

Before deploying to Vercel:

1.  Push the project to GitHub.
2.  Import the repository into Vercel.
3.  Add the required environment variables in Vercel project settings.
4.  Deploy the application.
5.  Test the deployed API route.
6.  Check logs if provider calls fail.

Remember: `.env.local` is for local development. Production environment
variables must be configured in your hosting platform.

------------------------------------------------------------------------

## 16. Timeouts

An LLM request can take time because it depends on: - Model
processing. - Input size. - Output length. - Tool execution. -
Provider/API response time.

A timeout limits how long your application waits for a request.

Current AI SDK supports a `timeout` setting:

``` ts
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

const result = await generateText({
  model: openai("gpt-4.1-mini"),
  prompt: "Explain database indexing.",

  timeout: 10_000, // 10 seconds
});
```

You can also set different timeout limits:

``` ts
const result = await generateText({
  model: openai("gpt-4.1-mini"),
  prompt: "Explain database indexing.",

  timeout: {
    totalMs: 30_000,
    stepMs: 15_000,
  },
});
```

For streaming, `chunkMs` can limit how long the stream can go without
receiving another chunk:

``` ts
const result = streamText({
  model: openai("gpt-4.1-mini"),
  prompt: "Write a detailed explanation.",

  timeout: {
    totalMs: 60_000,
    chunkMs: 10_000,
  },
});
```

Timeout values should be chosen according to your use case and hosting
platform's execution limits.

------------------------------------------------------------------------

## 17. Rate limits

A provider may limit how many requests your application can make in a
period of time.

For example, a provider might return HTTP `429 Too Many Requests` when
your application exceeds an allowed request or token rate.

Common reasons: - Too many requests in a short period. - Too many
input/output tokens. - Provider account quota exhausted. -
Provider-specific rate limits.

### Retry failed requests

AI SDK supports `maxRetries`.

``` ts
const result = await generateText({
  model: openai("gpt-4.1-mini"),
  prompt: "Explain rate limiting.",

  maxRetries: 2,
});
```

The SDK's retry setting can retry eligible failed requests. It does not
increase your provider quota or guarantee success.

### Rate limit your own API

Your own application should also limit requests per user/IP to protect
your API and control costs.

Conceptual example:

``` ts
// Pseudocode: use a shared Redis-backed limiter in production.

const allowed = await rateLimiter.limit(userId);

if (!allowed) {
  return Response.json(
    { error: "Too many requests. Please try again later." },
    { status: 429 }
  );
}
```

Do not use an in-memory counter as the only production rate limiter on
serverless deployments. Different instances do not share memory, and
instances can restart.

### Good practices

-   Set a reasonable request limit per user.
-   Set output token limits.
-   Use retries for temporary provider failures.
-   Use exponential backoff when implementing custom retries.
-   Avoid retrying permanent errors such as invalid API keys.
-   Track token usage and cost.
-   Return a clear error to the frontend.

Official settings reference:
https://ai-sdk.dev/docs/ai-sdk-core/settings

------------------------------------------------------------------------

# 18. Final project --- Support Chatbot with Tools

This is the project specified in the roadmap.

### Requirements

Build a support chatbot using Next.js (or Express + React).

It must include:

1.  Streaming responses using `streamText()`.
2.  A `getOrderStatus` tool that reads order information from your
    database.
3.  Intent classification using structured output and Zod.
4.  Chat history saved in a database.
5.  Environment variables for provider keys.
6.  Sensible timeout and rate-limit handling.

### Suggested architecture

``` text
                 Next.js application
                         |
             +-----------+-----------+
             |                       |
             v                       v
        Chat UI                  API route
       useChat()                /api/chat
             |                       |
             |                       v
             |                  streamText()
             |                       |
             |             +---------+---------+
             |             |                   |
             |             v                   v
             |       Intent/tool logic    LLM provider
             |             |
             |             v
             |       getOrderStatus()
             |             |
             |             v
             |          Database
             |             |
             |<------------+
             |
             v
       Streamed answer
             |
             v
       Save chat history
```

### Suggested folder structure

``` text
ai-support-chat/
│
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts
│   │
│   ├── page.tsx
│   └── layout.tsx
│
├── components/
│   ├── chat.tsx
│   └── message-list.tsx
│
├── lib/
│   ├── ai.ts
│   ├── tools.ts
│   ├── schemas.ts
│   ├── chat-store.ts
│   ├── prisma.ts
│   └── rate-limit.ts
│
├── prisma/
│   └── schema.prisma
│
├── .env.local
├── .gitignore
└── package.json
```

### Suggested implementation order

1.  Set up Next.js and install the SDK packages.
2.  Connect one provider and test `generateText()`.
3.  Implement `streamText()` in an API route.
4.  Build the frontend with `useChat()`.
5.  Add an intent classification schema using `Output.object()`.
6.  Define `getOrderStatus` with `tool()`.
7.  Add multi-step execution with a stopping condition.
8.  Connect your database and implement message persistence.
9.  Add authentication, authorization, rate limiting, and timeouts.
10. Deploy and test the application.

### Definition of done

-   [ ] Chatbot streams responses.
-   [ ] `useChat()` manages the conversation UI.
-   [ ] Intent classification returns schema-validated data.
-   [ ] The model can request `getOrderStatus`.
-   [ ] The tool reads actual order data from the database.
-   [ ] Multi-step tool execution works when needed.
-   [ ] Chat messages are saved and can be loaded again.
-   [ ] API keys remain server-side.
-   [ ] Timeouts and rate limits are handled.
-   [ ] The deployed application works.

------------------------------------------------------------------------

# 19. Quick revision

  -----------------------------------------------------------------------
  Concept                             What to remember
  ----------------------------------- -----------------------------------
  Vercel AI SDK                       TypeScript toolkit for integrating
                                      AI into applications

  Provider                            Service that gives access to LLMs,
                                      such as OpenAI or Google

  `generateText()`                    Generates a complete response

  `streamText()`                      Streams generated output

  `useChat()`                         Manages a React chatbot's messages
                                      and streaming

  `Output.object()`                   Generates an object matching a
                                      schema

  Zod                                 Defines and validates data
                                      structures

  Tool                                Function that the model can request
                                      your application to execute

  Multi-step execution                Repeated model/tool steps to
                                      complete a task

  `stopWhen`                          Controls when multi-step execution
                                      stops

  `embed()`                           Generates one embedding

  `embedMany()`                       Generates embeddings for multiple
                                      inputs

  Message persistence                 Stores and retrieves conversation
                                      history

  Timeout                             Maximum allowed time for an
                                      operation

  Rate limit                          Restricts how frequently requests
                                      can be made

  `maxRetries`                        Controls retries for eligible
                                      failed requests
  -----------------------------------------------------------------------

## 20. Official documentation

Use these references when checking syntax or exploring a feature in more
detail:

1.  [AI SDK --- Introduction](https://ai-sdk.dev/docs/introduction)
2.  [Providers and
    Models](https://ai-sdk.dev/docs/foundations/providers-and-models)
3.  [Generating
    Text](https://ai-sdk.dev/docs/ai-sdk-core/generating-text)
4.  [Structured
    Data](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data)
5.  [Tools and Tool
    Calling](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling)
6.  [AI SDK UI --- Chatbot](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot)
7.  [Chatbot Message
    Persistence](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence)
8.  [Embeddings](https://ai-sdk.dev/docs/ai-sdk-core/embeddings)
9.  [Settings, Retries and
    Timeouts](https://ai-sdk.dev/docs/ai-sdk-core/settings)

------------------------------------------------------------------------

**Module 4 complete when:** You can build a chatbot with streaming,
structured output, database tool calling, saved conversations, and basic
production limits without depending blindly on a tutorial.
