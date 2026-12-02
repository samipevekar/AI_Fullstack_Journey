import Groq from "groq-sdk";
import { tavily } from "@tavily/core";
import dotenv from "dotenv";
import readline from "readline/promises";
import { stdin, stdout } from "process";

dotenv.config();

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const rl = readline.createInterface({ input: stdin, output: stdout });

async function main() {
  const messages = [
    {
      role: "system",
      content: ` You are a smart assistant.

    You have access to these tools:

    1. webSearch({query}): Search the internet.

    2. dateAndTime(): Get current date and time.

    IMPORTANT:
    - If a user asks about multiple cities,
      search for each city separately.
    - If multiple independent searches are needed,
      request multiple tool calls in the same response.
    - After receiving all tool results,
      provide one combined answer.
  `,
    },
  ];

  const tools = [
    {
      type: "function",
      function: {
        name: "webSearch",
        description:
          "Seach the latest information and realtime data on the internet.",
        parameters: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "The search query to perform search on.",
            },
          },
          required: ["query"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "dateAndTime",
        description: "Find the current date and time",
        parameters: {
          type: "object",
          properties: {},
          required: [],
        },
      },
    },
  ];

  async function executeToolCall(toolCall) {
    const functionName = toolCall.function.name;
    const args = JSON.parse(toolCall.function.arguments);

    if (functionName === "webSearch") {
      return await webSearch(args);
    }

    if (functionName === "dateAndTime") {
      return dateAndTime();
    }

    throw new Error(`Unknown tool: ${functionName}`);
  }

  while (true) {
    const userInput = await rl.question("\nUser: ");

    if (userInput.toLowerCase() === "exit") {
      console.log("Good Bye 😊");
      break;
    }

    messages.push({ role: "user", content: userInput });

    let maxRetries = 10;



    while (maxRetries-- > 0) {
      const chatCompletion = await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        temperature: 0.2,
        messages: messages,
        tools: tools,
        tool_choice: "auto",
        parallel_tool_calls: true,
        stream: true,
      });

        process.stdout.write("\nAI: ");

      let allToolCalls = [];
      let fullResponse = "";


      for await (const chunk of chatCompletion) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          fullResponse += delta.content;
          process.stdout.write(delta.content);
        }

        if (delta?.tool_calls) {
          for (const toolDelta of delta.tool_calls) {
            const index = toolDelta.index;

            if (!allToolCalls[index]) {
              allToolCalls[index] = {
                id: "",
                type: "function",
                function: {
                  name: "",
                  arguments: "",
                },
              };
            }

            const currentTool = allToolCalls[index];

            if (toolDelta.id) {
              currentTool.id = toolDelta.id;
            }

            if (toolDelta.function?.name) {
              currentTool.function.name += toolDelta.function.name;
            }

            if (toolDelta.function?.arguments) {
              currentTool.function.arguments += toolDelta.function.arguments;
            }
          }
        }
      }

      if (allToolCalls.length === 0) {
        messages.push({
          role: "assistant",
          content: fullResponse,
        });

        console.log("\n");
        break;
      }

      messages.push({
        role: "assistant",
        content: fullResponse || null,
        tool_calls: allToolCalls,
      });

      console.log("\nExecuting tools...");

      const results = await Promise.all(
        allToolCalls.map(async (toolCall) => {
          try {
            const result = await executeToolCall(toolCall);
            return {
              tool_call_id: toolCall.id,
              role: "tool",
              name: toolCall.function.name,
              content: String(result),
            };
          } catch (error) {
            return {
              tool_call_id: toolCall.id,
              role: "tool",
              name: toolCall.function.name,
              content: JSON.stringify({
                error: error.message,
              }),
            };
          }
        }),
      );

      messages.push(...results)
    }

    if (maxRetries <= 0) {
      console.log("\nMaximum tool iterations reached.");
    }

  }

  rl.close();

  console.log(messages);
}

main();

async function webSearch({ query }) {
  console.log("calling web serch...");

  const response = await tvly.search(query, { maxResults: 3 });

  const finalResult = response.results
    .map((result) => result.content)
    .join("\n\n");

  return finalResult;
}

function dateAndTime() {
  console.log("calling date and time web serch...");

  const now = new Date();
  const date = now.toLocaleDateString();
  const time = now.toLocaleTimeString();
  return `Current date: ${date} &  Current time: ${time}`;
}
