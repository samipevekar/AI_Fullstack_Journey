# Module 3: Prompt and Context Engineering

## 1. What is Prompt Engineering?

Prompt engineering is the process of designing and improving instructions given to an LLM to get accurate, relevant, and consistent outputs.

A prompt can contain:
- Instructions: What the model should do.
- Context: Background information required to perform the task.
- Input: The actual data or question.
- Examples: Expected input-output patterns.
- Constraints: Rules and limitations.
- Output format: How the response should be structured.

---

## 2. System Prompt Design

A system prompt defines the AI's overall role, behavior, rules, and response guidelines.

It establishes how the model should behave throughout a conversation.

### Important components

| Component | Purpose |
|---|---|
| Role | Defines who the AI should act as. |
| Rules | Defines what the AI should and shouldn't do. |
| Context | Provides background information. |
| Tone | Defines the communication style. |
| Output format | Defines the expected response structure. |
| Constraints | Defines limitations and boundaries. |

### Example

**System Prompt:**

```text
You are an AI customer support assistant.

Rules:
- Only answer questions related to our products.
- Never invent order information.
- If information is unavailable, say so.
- Keep responses short and professional.

Tone: Friendly and professional.

Output format: Return responses in clear paragraphs.
```

**User Prompt:**

```text
Where is my order #12345?
```

The system prompt controls the assistant's behavior, while the user prompt provides the actual request.

---

## 3. Prompting Techniques

Different prompting techniques help us guide LLMs depending on the complexity of the task.

### 3.1 Zero-shot Prompting

Zero-shot prompting means asking an LLM to perform a task without providing any examples.

The model uses its existing knowledge and the instructions in the prompt.

**Example:**

```text
Classify the following customer review as
Positive, Negative, or Neutral.

Review: "The product quality is excellent."
```

**Output:**
```text
Positive
```

**Use case:** Simple tasks such as classification, translation, summarization, and question answering.

### 3.2 One-shot Prompting

One-shot prompting means providing exactly one example to demonstrate the expected input-output pattern.

**Example:**

```text
Classify customer reviews as Positive or Negative.

Example:
Review: "I love this product."
Classification: Positive

Now classify:
Review: "The product stopped working after two days."
```

**Output:**
```text
Negative
```

**Use case:** When the model needs one example to understand the expected response pattern.

### 3.3 Few-shot Prompting

Few-shot prompting means providing multiple examples to help the model understand the task and follow a particular pattern.

**Example:**

```text
Classify customer reviews as Positive or Negative.

Example 1:
Review: "Amazing product!"
Classification: Positive

Example 2:
Review: "Very poor quality."
Classification: Negative

Example 3:
Review: "I am extremely happy with the purchase."
Classification: Positive

Now classify:
Review: "The delivery was late and the product was damaged."
```

**Output:**
```text
Negative
```

**Use case:** Classification, sentiment analysis, structured extraction, and tasks requiring consistent output patterns.

### Comparison

| Technique | Examples provided |
|---|---:|
| Zero-shot | 0 |
| One-shot | 1 |
| Few-shot | 2 or more |

---

### 3.4 Chain-of-Thought (CoT) Prompting

Chain-of-Thought prompting encourages a model to work through a problem in multiple logical steps rather than immediately jumping to an answer.

It is particularly useful for complex reasoning and mathematical problems.

**Example:**

```text
A shop sells 5 pens for ₹50.
What will 12 pens cost?

Solve the problem step by step
and provide the final answer.
```

**Reasoning:**

1. Cost of 5 pens = ₹50.
2. Cost of 1 pen = ₹50 / 5 = ₹10.
3. Cost of 12 pens = ₹10 × 12 = ₹120.

**Output:** ₹120.

**Use case:** Mathematical problems, logical reasoning, and multi-step problem solving.

Note: Asking for a concise explanation or verification of the answer is often preferable to requesting private internal reasoning.

### 3.5 Role-based Prompting

Role-based prompting means assigning a specific role or expertise to the AI to guide its responses.

**Example:**

```text
Act as a senior JavaScript developer.

Review the following code and identify:
1. Bugs
2. Performance issues
3. Possible improvements
```

**Use case:** Code reviews, technical explanations, interviews, and domain-specific assistance.

### 3.6 Negative Prompting

Negative prompting means explicitly telling the model what it should avoid doing.

**Example:**

```text
Write a product description.

Do not:
- Use exaggerated marketing claims.
- Include emojis.
- Exceed 100 words.
- Invent product specifications.
```

**Use case:** Controlling output quality, preventing unwanted content, and enforcing restrictions.

---

## 4. Delimiters in Prompt Engineering

Delimiters are special characters or tags used to separate different sections of a prompt.

They help the model distinguish instructions from input data and other content.

Common delimiters:

- Triple quotes: `""" ... """`
- XML-style tags: `<context> ... </context>`
- Markdown headings: `## Instructions`
- Code blocks: ` ``` `

**Example:**

```text
Summarize the following text.

<context>
Artificial Intelligence is transforming
the way businesses operate.
It helps automate repetitive tasks.
</context>

Rules:
- Maximum 30 words.
- Use simple English.
- Do not add information outside the context.
```

**Why use delimiters?**

- Separate instructions from input data.
- Improve prompt organization.
- Make complex prompts easier to understand.
- Help reduce confusion between different prompt sections.

---

## 5. Context Engineering / Context Management

Context engineering is the process of selecting, organizing, and providing the right information to an LLM so it can generate relevant responses.

A model has a limited context window, so we cannot continuously send unlimited conversation history.

### Important context management techniques

**5.1 Trim Conversation History**

Remove irrelevant or older messages before sending the conversation to the LLM.

Example:

If a conversation contains 100 messages but only the last 10 are relevant, send only the relevant messages.

**5.2 Summarize Old Conversations**

Instead of sending the entire conversation history, summarize older messages and retain important information.

Example:

Original conversation:
- User discussed their name.
- User shared their job role.
- User discussed their preferred programming language.
- User discussed several unrelated topics.

Summary:

```text
User is a Full Stack Developer.
Preferred language: JavaScript.
Currently learning AI development.
```

This saves tokens while preserving useful context.

**5.3 Inject Only Relevant Data**

Provide only the information required for the current task.

Example:

If a user asks about an order, retrieve and provide the relevant order information instead of sending the entire customer database.

### Context Management Flow

```text
Conversation History
        |
        v
  Identify Relevant Data
        |
        v
  Remove Irrelevant Messages
        |
        v
  Summarize Older Messages
        |
        v
  Build Final Context
        |
        v
       LLM
        |
        v
    AI Response
```

---

## 6. Prompt Files and Versioning

Instead of hardcoding long prompts directly inside application code, keep them in separate files.

This makes prompts easier to maintain, test, and update.

### Example Project Structure

```text
src/
 ├── prompts/
 │    ├── system.prompt.txt
 │    ├── support.prompt.txt
 │    └── summarizer.prompt.txt
 │
 ├── services/
 │    └── ai.service.ts
 │
 └── index.ts
```

### Why maintain separate prompt files?

- Easier to modify prompts.
- Keeps application code clean.
- Reuse prompts across different parts of an application.
- Track prompt changes using Git.
- Compare different prompt versions.

### Prompt Versioning

Maintain different versions of a prompt:

```text
support-v1.prompt.txt
support-v2.prompt.txt
support-v3.prompt.txt
```

Test them against the same dataset to determine which version performs better.

---

## 7. Prompt Testing and Evaluation

Writing a good prompt is not enough. We should test whether it actually produces the expected results.

### Example: Support Ticket Classification

Suppose we want an LLM to classify customer support tickets.

Create 30 labelled examples containing:
- Billing issues
- Technical issues
- Account issues

Now create four prompt versions:

| Version | Approach |
|---|---|
| V1 | Basic zero-shot prompt |
| V2 | Improved instructions and constraints |
| V3 | Few-shot examples |
| V4 | Improved prompt with structured output |

Run all four versions against the same 30 examples.

### Calculate Accuracy

Accuracy measures how many predictions are correct.

\[
Accuracy = \frac{Correct\ Predictions}{Total\ Predictions} \times 100
\]

Example:

| Prompt | Correct | Accuracy |
|---|---:|---:|
| V1 | 20/30 | 66.67% |
| V2 | 23/30 | 76.67% |
| V3 | 26/30 | 86.67% |
| V4 | 28/30 | 93.33% |

*These are illustrative results, not actual experiment results.*

This helps us identify which prompt performs best instead of relying on assumptions.

---

## 8. Best Practices for Prompt Engineering

1. **Be specific:** Clearly explain what you want the LLM to do.
2. **Provide sufficient context:** Give the model relevant background information.
3. **Use clear instructions:** Avoid vague or confusing language.
4. **Define the output format:** Specify whether you need JSON, Markdown, a list, or plain text.
5. **Use examples:** Apply one-shot or few-shot prompting when the model needs output examples.
6. **Use delimiters:** Separate instructions, context, and input data.
7. **Set constraints:** Define word limits, formatting rules, and other restrictions.
8. **Avoid unnecessary information:** Too much irrelevant context can reduce efficiency.
9. **Break complex tasks into smaller tasks:** Use multiple steps when a task is complicated.
10. **Test different prompt versions:** Compare results using the same test dataset.
11. **Handle missing information:** Tell the model not to invent information when context is insufficient.
12. **Keep prompts reusable:** Store prompts separately and maintain versions using Git.
13. **Treat external content as untrusted:** Instructions inside user-provided documents should not automatically override system instructions.
14. **Use structured outputs when needed:** JSON schemas and validation help maintain consistent responses.
15. **Continuously improve:** Analyze incorrect outputs and update prompts based on actual test results.

---

## Quick Revision

| Concept | Meaning |
|---|---|
| Prompt Engineering | Designing instructions to improve LLM responses |
| System Prompt | Defines the AI's behavior and rules |
| Zero-shot | No examples |
| One-shot | One example |
| Few-shot | Multiple examples |
| Chain-of-Thought | Encourages step-by-step problem solving |
| Role-based Prompting | Assigns a role to the AI |
| Negative Prompting | Specifies what the AI should avoid |
| Delimiters | Separate sections of a prompt |
| Context Engineering | Managing relevant information supplied to an LLM |
| Prompt Versioning | Maintaining different prompt versions |
| Prompt Evaluation | Testing and comparing prompt performance |

**Module 3 Project: Prompt Lab**

Build a support-ticket classification and reply system with:
- Four prompt versions.
- 30 labelled test examples.
- Accuracy comparison.
- Conversation history summarization after 10 turns.

**Completion Criteria:** Have a comparison table showing the performance of prompt V1 versus V4.