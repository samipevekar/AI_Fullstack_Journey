# Tool / Function Calling in LLMs

## 1. What is Tool Calling?

Tool calling allows an LLM to request the execution of external functions or tools when it needs information or wants to perform an action.

An LLM cannot directly:

- Fetch live weather information.
- Query our database.
- Perform actions in our backend.
- Call our application functions by itself.

We provide tools that the model can choose to use.

**Example:** If a user asks, "What's the weather in Mumbai?", the LLM can request our `getWeather` tool instead of guessing the weather.

**Important:** The LLM does not execute our JavaScript function. It only returns a structured request telling our application which tool to execute and with what arguments.

## 2. How Tool Calling Works

The basic flow:

1. **Define tools:** We create functions in our backend and describe them to the LLM.
2. **Send the request:** We send the user's message along with the available tool definitions.
3. **Model decides:** The LLM decides whether it needs a tool.
4. **Tool call response:** If a tool is needed, the model returns its name and arguments.
5. **Execute the tool:** Our backend finds and executes the corresponding function.
6. **Return the result:** We send the tool's result back to the LLM.
7. **Final response:** The LLM uses the result to generate a response for the user.

### Example

User:

> What's the weather in Mumbai?

The model returns a tool call:

```json
{
  "name": "getWeather",
  "arguments": {
    "city": "Mumbai"
  }
}
```

Our backend executes:

```js
const result = await getWeather({ city: "Mumbai" });
```

Suppose the function returns:

```json
{
  "temperature": 32,
  "condition": "Sunny"
}
```

We send this result back to the model.

The model then responds:

> The current weather in Mumbai is 32°C and sunny.

## 3. Tool Schema

A tool schema describes a tool to the LLM so it understands:

- What the tool does.
- When it should use the tool.
- What parameters the tool requires.
- What types of values those parameters accept.

A typical tool definition contains:

| Property      | Meaning                                              |
| ------------- | ---------------------------------------------------- |
| `name`        | Unique tool name                                     |
| `description` | Explains what the tool does                          |
| `parameters`  | Defines the expected arguments                       |
| `type`        | Data type, such as string, number, boolean or object |
| `required`    | Lists mandatory parameters                           |

Example JSON Schema:

```json
{
  "type": "object",
  "properties": {
    "city": {
      "type": "string",
      "description": "Name of the city"
    }
  },
  "required": ["city"]
}
```

Here, the model knows that `getWeather` needs a city name as a string.

**Remember:** A schema describes the expected arguments; it does not implement or execute the function.

## 4. Single Tool Calling

Single tool calling means the model requests one tool to complete a task.

Example:

User: "Calculate 25 multiplied by 4."

Available tool: `calculator`

The model requests:

```json
{
  "name": "calculator",
  "arguments": {
    "operation": "multiply",
    "a": 25,
    "b": 4
  }
}
```

Our backend executes the calculator and returns `100`.

The model uses that result to answer the user.

## 5. Multiple Tool Calling

We can provide multiple tools to the same LLM.

For example:

- `getWeather()` – retrieves weather information.
- `calculate()` – performs calculations.
- `getUserDetails()` – retrieves user information from a database.

The model chooses the appropriate tool based on the user's request.

Example:

User: "Find my order status."

The model can select `getOrderStatus()` rather than the weather or calculator tool.

**Important:** Providing multiple tools does not mean the model must call all of them. It selects the tools it considers necessary.

## 6. Tool Calling Loop

A tool-calling loop allows the model to request tools repeatedly until it has enough information to answer the user.

Example:

User: "Find the price of 3 products and calculate their total."

The model might:

1. Call `getProductPrice()` for product A.
2. Call `getProductPrice()` for product B.
3. Call `getProductPrice()` for product C.
4. Receive all three prices.
5. Call `calculateTotal()`.
6. Receive the calculated total.
7. Generate the final response.

The application continues the cycle of sending model requests, executing tools, and returning results until the model produces a final response or a safety limit is reached.

**Basic loop:**

```text
User message
     |
     v
Send message + tool definitions to LLM
     |
     v
Does the model request a tool?
     |
   Yes ---------------- No
     |                   |
     v                   v
Execute tool        Final response
     |
     v
Send tool result back to LLM
     |
     v
Repeat the process
```

## 7. Parallel Tool Calls

Parallel tool calling means executing multiple independent tool calls at the same time instead of waiting for each one to finish.

Example:

User: "Get the weather in Mumbai and Pune."

The model may request two calls:

- `getWeather("Mumbai")`
- `getWeather("Pune")`

Since both calls are independent, our backend can execute them using `Promise.all()`.

```js
const results = await Promise.all([
  getWeather({ city: "Mumbai" }),
  getWeather({ city: "Pune" })
]);
```

**Sequential vs Parallel:**

- Sequential: Execute tool A, wait for its result, then execute tool B.
- Parallel: Execute tool A and B simultaneously.

Parallel execution can reduce overall response time when tools are independent.

Note: The model must actually return multiple tool calls for the application to execute them together. If one tool depends on another tool's result, they must be executed sequentially.

## 8. Tool Choice

Some LLM APIs allow us to control whether the model can call tools.

Common tool-choice modes include:

| Mode          | Meaning                                                    |
| ------------- | ---------------------------------------------------------- |
| `auto`        | Model decides whether to call a tool                       |
| `none`        | Model cannot call tools                                    |
| `required`    | Model must call at least one tool                          |
| Specific tool | Force the model to call a particular tool, where supported |

Exact names and supported modes depend on the provider.

## 9. Error Handling

Tool execution can fail even when the model generates a valid tool call.

Common errors:

- Invalid arguments.
- Unknown tool name.
- Database connection failure.
- External API failure.
- Request timeout.
- Missing or unauthorized user access.

Our backend should validate arguments, handle errors, and return a useful tool result or error message to the model.

Never assume that tool arguments generated by an LLM are valid.

## 10. Tool Calling Security

Tool calls can perform real operations, so the backend must enforce security.

Important rules:

- Validate every argument before execution.
- Check user authentication and authorization.
- Never expose API keys or secrets to the model.
- Do not let the model directly execute arbitrary code or SQL.
- Ask for user confirmation before sensitive actions, such as deleting records or sending payments.
- Apply timeouts and maximum tool-call limits.

**Important:** The LLM can suggest an action, but our backend remains responsible for deciding whether that action is allowed.

## 11. Tool Calling Across Providers

Different LLM providers have different ways of defining tools and representing tool calls.

For example:

- OpenAI has its own tool and function-calling format.
- Gemini has its own function declarations and function-call responses.
- Claude has its own tool definitions and tool-use responses.

The overall concept remains the same:

1. Define tools.
2. Send tools to the model.
3. Receive a tool-call request.
4. Execute the function in our backend.
5. Return the result to the model.

When building multi-provider applications, keep your actual JavaScript tool implementations separate from provider-specific request and response formats.

## 12. Important Difference: Tool Calling vs MCP

**Tool Calling:** A way for an LLM to request that our application execute a tool.

**MCP (Model Context Protocol):** A standard protocol that allows AI applications to connect to external tools and context providers through a common interface.

For now, focus on understanding and implementing tool calling without MCP.

---

## Key Takeaways

- Tool calling connects LLMs with external functions and services.
- The LLM requests a tool; our backend executes it.
- Tool schemas tell the model what tools are available and which arguments they need.
- Multiple tools can be provided to one model.
- Tool-calling loops allow multi-step tasks.
- Independent tool calls can run in parallel using `Promise.all()`.
- Always validate tool arguments and enforce security in the backend.
- Tool-calling formats differ between LLM providers.

## Practical Goal

Build a Node.js application with:

1. A calculator tool.
2. A weather API tool.
3. A database lookup tool.
4. A tool-calling loop.
5. Parallel tool execution.
6. Support for two LLM providers.

**Done when:** Your tool-calling loop works without using an AI framework.
