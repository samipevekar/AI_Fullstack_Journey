# Streaming in LLM Applications

## 1. What is Streaming?

Streaming means receiving and displaying an AI response **piece by piece instead of waiting for the complete response**.

**Without streaming:**
1. User sends a prompt.
2. Backend waits for the complete AI response.
3. Backend sends the entire response to the frontend.
4. Frontend displays it.

**With streaming:**
1. User sends a prompt.
2. AI starts generating its response.
3. Backend receives chunks progressively.
4. Backend forwards each chunk to the frontend.
5. Frontend displays the response as it arrives.

**Main advantage:** The user sees the response sooner, improving the perceived responsiveness of the application.

---

## 2. How Streaming Works in an AI Application

A typical architecture:

```text
React Frontend
      |
      | HTTP Request (POST)
      v
Node.js Backend
      |
      | AI SDK Streaming Request
      v
AI Provider (Gemini / OpenAI)
      |
      | Generates response in chunks
      v
Node.js Backend
      |
      | res.write(chunk)
      v
React Frontend
      |
      | Reads chunks progressively
      v
Updates UI
```

There are two important streaming stages:

1. **AI to Backend:** The AI provider generates and sends response chunks using its streaming API.
2. **Backend to Frontend:** The backend forwards those chunks through an HTTP response.

The backend acts as a bridge between the AI provider and the frontend.

---

## 3. AI SDK Streaming

Most AI providers offer streaming methods through their SDKs.

For example, with Google's Gemini SDK:

```javascript
const stream = await ai.models.generateContentStream({
  model: "YOUR_MODEL",
  contents: "Explain JavaScript",
});

for await (const chunk of stream) {
  console.log(chunk.text);
}
```

Here:

- `generateContentStream()` starts a streaming request.
- The returned stream provides chunks progressively.
- `for await...of` reads each chunk as it becomes available.
- `chunk.text` contains the generated text from that chunk.

Instead of waiting for the complete response, the backend can process each chunk immediately.

---

## 4. HTTP Response Streaming with Node.js

Node.js allows us to send response data progressively using `res.write()`.

```javascript
for await (const chunk of stream) {
  const text = chunk.text || "";

  if (text) {
    res.write(text);
  }
}

res.end();
```

**Important methods:**

| Method | Purpose |
|---|---|
| `res.write(data)` | Sends a chunk to the client. |
| `res.end()` | Marks the response as complete. |
| `res.setHeader()` | Sets HTTP response headers. |

`res.write()` is a general HTTP streaming mechanism. It does not automatically mean that we are using SSE.

---

## 5. Fetch Streams in the Browser

When the backend sends response chunks, the browser can read them progressively using the Fetch API.

The response body is a `ReadableStream`.

We can read it using `getReader()`.

```javascript
const response = await fetch("/api/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ message: "Hello AI" }),
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();

  if (done) break;

  const text = decoder.decode(value, { stream: true });

  console.log(text);
}
```

**Important concepts:**

- `response.body`: Contains the readable response stream.
- `getReader()`: Gets a reader to consume the stream.
- `reader.read()`: Reads the next available chunk.
- `done`: Indicates that the stream has finished.
- `value`: Contains the received bytes.
- `TextDecoder`: Converts received bytes into readable text.

**Note:** A chunk received by the browser is not guaranteed to match exactly one chunk sent by the backend. HTTP can split or combine data. Therefore, applications using a structured format need to parse that format correctly.

---

## 6. What is SSE (Server-Sent Events)?

SSE stands for **Server-Sent Events**.

It is a standard mechanism that allows a server to send events to a client over an HTTP connection.

It is primarily designed for one-way communication:

```text
Server  --------->  Client
       Events
```

The server sends events, and the client receives them.

### SSE Format

SSE uses a specific text format:

```text
data: Hello

data: How are you?

data: Welcome to AI streaming

```

Important rules:

- `data:` identifies the event's data.
- A blank line (`\n\n`) marks the end of an event.
- Multiple events can be sent through the same connection.

### Implementing SSE in Node.js

```javascript
res.setHeader("Content-Type", "text/event-stream");
res.setHeader("Cache-Control", "no-cache");
res.setHeader("Connection", "keep-alive");

for await (const chunk of stream) {
  const text = chunk.text || "";

  if (text) {
    res.write(`data: ${JSON.stringify({ text })}\n\n`);
  }
}

res.write("data: [DONE]\n\n");
res.end();
```

Here, `res.write()` sends data in SSE format.

**Remember:**

- `res.write()` alone = HTTP response streaming.
- `res.write()` with SSE-formatted events and `Content-Type: text/event-stream` = SSE.

---

## 7. Fetch Streams vs SSE

These are related but different concepts.

| Fetch Streams | SSE |
|---|---|
| Browser API for reading response data progressively. | Standard format/protocol for sending server events. |
| Can read plain text or other streamed data. | Uses a defined event format. |
| Works with POST and GET requests. | Native `EventSource` uses GET. |
| Supports request bodies and custom headers through `fetch()`. | Native `EventSource` does not support request bodies or arbitrary custom headers. |
| Requires manually reading chunks. | `EventSource` automatically parses events. |

**Important:** We can consume an SSE response using `fetch()` and `getReader()`. We just need to parse the SSE event format ourselves.

So, Fetch Streams and SSE are not competing alternatives. One reads the response stream; the other defines how events are formatted.

---

## 8. What is EventSource?

`EventSource` is a browser API specifically designed for receiving SSE events.

Example:

```javascript
const eventSource = new EventSource("/api/events");

eventSource.onmessage = (event) => {
  console.log(event.data);
};

eventSource.onerror = (error) => {
  console.log("Connection error", error);
};

// Close the connection
eventSource.close();
```

### Why is EventSource less convenient for AI chat?

Native `EventSource` has some limitations:

1. It uses GET requests and does not support POST request bodies.
2. It does not allow arbitrary custom request headers.
3. It is less convenient when sending a prompt, conversation history, or authorization headers in the request.

An AI chat request commonly needs POST with a JSON body, which makes `fetch()` more flexible.

**When EventSource is useful:** Live notifications, server updates, dashboards, and other server-to-client event streams.

---

## 9. Cancelling Streaming

Users should be able to stop an ongoing AI response.

In the browser, we can use `AbortController`.

```javascript
const controller = new AbortController();

const response = await fetch("/api/chat", {
  method: "POST",
  body: JSON.stringify({ message: "Hello" }),
  headers: {
    "Content-Type": "application/json",
  },
  signal: controller.signal,
});

// Stop the request
controller.abort();
```

**How it works:**

1. Create an `AbortController`.
2. Pass its `signal` to `fetch()`.
3. Call `controller.abort()` to cancel the browser request.

### Important Backend Consideration

Aborting the frontend request closes the connection, but it does not automatically guarantee that the AI provider stops generating.

The backend should:

1. Detect when the client disconnects.
2. Stop forwarding chunks.
3. Cancel the upstream AI request if the provider SDK supports cancellation.

This helps avoid unnecessary AI generation and API costs.

---

## 10. What Do Professionals Commonly Use?

A common architecture for AI chat applications is:

```text
AI Provider SDK Streaming
          |
          v
Node.js Backend
          |
          | res.write()
          v
HTTP Response Streaming
          |
          v
React Frontend
          |
          | fetch() + getReader()
          v
Display Chunks Progressively
```

**Recommended approach for learning and building AI chat applications:**

- Backend: AI SDK streaming + Node.js `res.write()`.
- Frontend: Fetch API + `response.body.getReader()`.
- Cancellation: `AbortController`.

SSE is also used in production, especially when applications need structured events.

---

## 11. Important Things to Remember

1. Streaming delivers data progressively instead of waiting for the complete response.
2. AI SDK streaming lets the backend receive AI-generated chunks.
3. Node.js `res.write()` forwards chunks to the frontend.
4. `res.end()` completes the HTTP response.
5. Fetch Streams allow the browser to read response chunks progressively.
6. SSE defines a standard format for server-to-client events.
7. `res.write()` does not automatically mean SSE.
8. Native `EventSource` is convenient for GET-based event subscriptions.
9. `fetch()` is more flexible for AI chat because it supports POST, request bodies, custom headers, and cancellation.
10. Frontend parsing depends on the format sent by the backend.
11. Aborting a frontend request does not necessarily cancel AI generation on the backend.

**Final takeaway:** AI SDK streaming, HTTP response streaming, Fetch Streams, and SSE are related concepts, but they serve different purposes. For a typical AI chat application, you can use an AI SDK to generate chunks, forward them through Node.js, and read them in React using Fetch Streams.