# Structured Outputs in LLM Applications

## 1. What Are Structured Outputs?

Structured outputs mean instructing an LLM to return information in a predefined structure instead of returning ordinary free-form text.

For example, suppose we ask an AI:

```text
Extract the following information:

John Doe is 25 years old and works as a software developer.
```

### Without structured output

The AI might respond:

```text
John Doe is a 25-year-old software developer.
```

This is readable, but extracting individual fields programmatically is difficult.

### With structured output

The AI returns:

```json
{
  "name": "John Doe",
  "age": 25,
  "profession": "Software Developer"
}
```

Now our application can directly access individual fields.

**Main purpose:** Make AI responses predictable and easier to use in application code.

---

## 2. Why Do We Need Structured Outputs?

LLMs normally generate natural language, which can vary between requests.

For example, the same question might produce:

```text
John is 25 years old.
```

Or:

```text
The person's name is John, and their age is 25.
```

Or:

```text
Name: John
Age: 25
```

This inconsistency makes it difficult for applications to process responses reliably.

Structured outputs solve this problem by defining the expected response structure.

Common use cases:

- Extracting information from documents.
- Classifying customer support tickets.
- Generating product information.
- Extracting names, dates and amounts from invoices.
- Creating database records from natural language.
- Generating structured API responses.
- Sentiment analysis.

---

## 3. What Is JSON Mode?

JSON mode is a feature provided by some LLM APIs that instructs the model to return a valid JSON object.

Example request conceptually:

```javascript
const response = await ai.generate({
  prompt: `
    Extract the name, age and profession.

    Text: John Doe is 25 years old and works
    as a software developer.

    Return the result as JSON.
  `,
  responseFormat: {
    type: "json_object"
  }
});
```

The exact parameter names and supported features depend on the AI provider.

The model might return:

```json
{
  "name": "John Doe",
  "age": 25,
  "profession": "Software Developer"
}
```

### Important: JSON Mode Does Not Guarantee Your Schema

JSON mode generally ensures that the response is valid JSON, but it does not necessarily guarantee that the response contains the exact fields and data types your application expects.

For example, this is valid JSON:

```json
{
  "name": "John Doe",
  "age": "twenty-five"
}
```

But suppose our application expects `age` to be a number.

The response is valid JSON but invalid for our application.

This is why we need schema validation.

---

## 4. What Is a Schema?

A schema defines the expected structure of data.

It describes:

- Which properties should exist.
- What data type each property should have.
- Which properties are required.
- Which properties are optional.
- What values are allowed.
- Additional constraints such as minimum and maximum values.

Example schema:

```json
{
  "name": "string",
  "age": "number",
  "profession": "string"
}
```

Expected response:

```json
{
  "name": "John Doe",
  "age": 25,
  "profession": "Software Developer"
}
```

An incorrect response:

```json
{
  "name": "John Doe",
  "age": "25",
  "profession": "Software Developer"
}
```

Here, `age` is a string instead of a number.

A schema helps us define exactly what our application expects.

---

## 5. What Is Zod?

Zod is a TypeScript-first schema validation library.

It allows us to define schemas using JavaScript or TypeScript and validate data against those schemas.

Install it:

```bash
npm install zod
```

### Creating a Zod schema

```javascript
import { z } from "zod";

const userSchema = z.object({
  name: z.string(),
  age: z.number(),
  profession: z.string()
});
```

Here:

- `z.object()` defines an object.
- `z.string()` expects a string.
- `z.number()` expects a number.

### Validating data

```javascript
const user = {
  name: "John Doe",
  age: 25,
  profession: "Software Developer"
};

const result = userSchema.safeParse(user);

if (result.success) {
  console.log("Valid data:", result.data);
} else {
  console.log("Validation errors:", result.error.issues);
}
```

If the data matches the schema, validation succeeds.

Otherwise, Zod returns validation errors.

### What if the data is invalid?

```javascript
const user = {
  name: "John Doe",
  age: "25",
  profession: "Software Developer"
};

const result = userSchema.safeParse(user);

console.log(result.success); // false
```

The validation fails because `age` is a string instead of a number.

---

## 6. Common Zod Validation Methods

### Required fields

By default, properties in a Zod object are required.

```javascript
const schema = z.object({
  name: z.string(),
  age: z.number()
});
```

### Optional fields

```javascript
const schema = z.object({
  name: z.string(),
  age: z.number().optional()
});
```

Now `age` can be omitted.

### Nullable fields

```javascript
const schema = z.object({
  name: z.string(),
  age: z.number().nullable()
});
```

Now `age` can be a number or `null`.

**Difference:**

- `optional()` means the property may be absent.
- `nullable()` means the property may exist with the value `null`.

### Minimum and maximum values

```javascript
const schema = z.object({
  name: z.string().min(2).max(50),
  age: z.number().min(18).max(100)
});
```

### Enums

Use enums when only specific values are allowed.

```javascript
const schema = z.object({
  sentiment: z.enum([
    "positive",
    "negative",
    "neutral"
  ])
});
```

### Arrays

```javascript
const schema = z.object({
  skills: z.array(z.string())
});
```

Expected data:

```json
{
  "skills": ["JavaScript", "React", "Node.js"]
}
```

### Nested objects

```javascript
const schema = z.object({
  name: z.string(),

  address: z.object({
    city: z.string(),
    country: z.string()
  })
});
```

These features help us describe complex AI responses.

---

## 7. JSON Mode vs Structured Outputs

These terms are related, but they are not identical.

### JSON Mode

JSON mode focuses on getting syntactically valid JSON.

Example:

```json
{
  "name": "John",
  "age": "25"
}
```

This is valid JSON even though the age might have the wrong type for our application.

### Schema-Constrained Structured Outputs

Some providers offer a feature that lets us supply a JSON schema to constrain the model's response.

For example, we define:

```json
{
  "type": "object",
  "properties": {
    "name": {
      "type": "string"
    },
    "age": {
      "type": "integer"
    }
  },
  "required": ["name", "age"],
  "additionalProperties": false
}
```

The provider uses this schema to constrain the generated output.

### Main difference

| JSON Mode | Schema-Constrained Output |
|---|---|
| Focuses on valid JSON syntax. | Focuses on a predefined structure. |
| Does not necessarily enforce field types or required fields. | Can enforce supported schema constraints. |
| Application-side validation is still important. | Application-side validation is still important. |

**Important:** Provider support and schema limitations vary. Always check the provider's documentation for supported JSON Schema features.

---

## 8. How to Parse and Validate AI Responses

Even when an AI provider returns JSON, we need to convert the response into a JavaScript object before using it.

### Step 1: Receive the AI response

```javascript
const aiResponse = `{
  "name": "John Doe",
  "age": 25,
  "profession": "Developer"
}`;
```

### Step 2: Parse JSON

```javascript
const parsedData = JSON.parse(aiResponse);
```

`JSON.parse()` converts a JSON string into a JavaScript object.

### Step 3: Validate using Zod

```javascript
const result = userSchema.safeParse(parsedData);
```

### Step 4: Use the validated data

```javascript
if (!result.success) {
  throw new Error("Invalid AI response");
}

console.log(result.data.name);
console.log(result.data.age);
```

**Remember the difference:**

- `JSON.parse()` checks whether a string can be parsed as JSON.
- `Zod` checks whether the parsed data matches our expected schema.

Both solve different problems.

---

## 9. Retrying When AI Output Is Invalid

Sometimes the model returns invalid or incomplete data.

For example:

```json
{
  "name": "John Doe",
  "age": "twenty-five"
}
```

Our Zod schema expects `age` to be a number.

Instead of immediately failing, we can retry the AI request with feedback about the validation error.

### Retry workflow

```text
Send prompt to AI
       |
       v
Receive response
       |
       v
Parse JSON
       |
       v
Validate using Zod
       |
       v
  Is it valid?
    /     \
  Yes      No
   |        |
   v        v
Return    Retry with
data      validation error
            |
            v
       Retry limit reached?
```

### Example implementation

```javascript
import { z } from "zod";

const userSchema = z.object({
  name: z.string(),
  age: z.number(),
  profession: z.string()
});

async function generateStructuredData(prompt) {
  const maxRetries = 2;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const aiResponse = await callAI(prompt);

      const parsedData = JSON.parse(aiResponse);

      const result = userSchema.safeParse(parsedData);

      if (result.success) {
        return result.data;
      }

      lastError = result.error.issues;

      // Give the model feedback for the next attempt
      prompt = `
        ${prompt}

        Your previous response did not match the schema.

        Validation errors:
        ${JSON.stringify(lastError)}

        Return corrected JSON.
      `;

    } catch (error) {
      lastError = error.message;
    }
  }

  throw new Error(
    `Could not generate valid structured output: ${JSON.stringify(lastError)}`
  );
}
```

Here, `callAI()` represents your provider-specific AI API function.

**Important points:**

- Retry only a limited number of times.
- Include validation errors in the next attempt.
- Do not retry every error blindly.
- Handle API errors, malformed JSON and schema validation errors appropriately.
- Retrying increases latency and API costs.

In production, distinguish retryable errors such as transient network failures from non-retryable errors such as invalid credentials or unsupported requests.

---

## 10. Provider-Side Schema vs Application-Side Validation

There are two separate layers of protection.

### Provider-side constraints

You send a schema to the AI provider, if its API supports schema-constrained output.

The provider uses it to constrain generation.

### Application-side validation

After receiving the response, your backend validates it again using Zod.

Why?

Because your application must never blindly trust external AI output.

Even when the provider supports structured outputs, application-side validation is important before saving data or performing actions.

```text
AI Provider
     |
     v
Schema-constrained generation
     |
     v
AI Response
     |
     v
JSON Parsing
     |
     v
Zod Validation
     |
     v
Validated Data
     |
     v
Database / Application
```

**Best practice:** Use provider-side structured output where available and validate the result again in your backend.

---

## 11. Important Production Considerations

### 1. Never trust AI output blindly

Validate the response before using it.

### 2. Handle missing fields

Your schema should clearly define which fields are required and which are optional.

### 3. Handle null values

Decide whether a field should be optional, nullable, or both.

### 4. Avoid unlimited retries

Unlimited retries can increase API costs and cause long response times.

### 5. Validate business rules too

A response can match the schema but still be logically incorrect.

For example:

```json
{
  "age": -10
}
```

It is a valid number, but it is not a valid age.

Add constraints such as:

```javascript
const schema = z.object({
  age: z.number().int().min(0).max(120)
});
```

### 6. Treat extracted information as untrusted

Do not execute SQL, commands, or sensitive operations directly from generated values. Validate and authorize actions separately.

### 7. Handle refusal and incomplete responses

A model may refuse a request or fail to produce a complete structured response. Handle these cases rather than assuming every response contains usable JSON.

---

## 12. Practical Use Case: Extract Structured Data from Free Text

This is the small project specified in Module 2 of the roadmap.

**Input:**

```text
John Doe is 25 years old. He works as a
software developer and has 3 years of experience.
```

**Expected output:**

```json
{
  "name": "John Doe",
  "age": 25,
  "profession": "Software Developer",
  "experience": 3
}
```

Define a Zod schema:

```javascript
const employeeSchema = z.object({
  name: z.string(),
  age: z.number().int().min(0),
  profession: z.string(),
  experience: z.number().min(0)
});
```

Your backend should:

1. Accept free text from the frontend.
2. Send the text and expected output schema to the AI provider, using its supported structured-output feature if available.
3. Receive the AI response.
4. Parse the JSON.
5. Validate it with Zod.
6. Retry if validation fails, within a fixed limit.
7. Return validated JSON to the frontend.

This demonstrates how to convert unstructured natural language into structured application data.

---

## 13. Important Concepts to Remember

| Concept | Meaning |
|---|---|
| Structured Outputs | AI returns data in a predefined structure. |
| JSON Mode | Requests valid JSON output. |
| JSON Schema | Defines the expected JSON structure and constraints. |
| Zod | JavaScript/TypeScript schema definition and validation library. |
| `JSON.parse()` | Converts a JSON string into a JavaScript value. |
| `safeParse()` | Validates data and returns success or validation errors without throwing. |
| Schema-constrained output | Provider uses a supplied schema to constrain generation. |
| Retry | Requests corrected output after a failed attempt. |
| Application-side validation | Checks AI output before trusting or using it. |

**Final takeaway:** Structured outputs make AI responses predictable enough for applications to process. JSON mode helps with JSON formatting, schemas define the expected structure, Zod validates the response, and controlled retries help recover from invalid output.