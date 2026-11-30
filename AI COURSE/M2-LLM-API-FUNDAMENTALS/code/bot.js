import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import readline from "readline/promises";
import * as z from "zod";

import { stdin, stdout } from "process";

dotenv.config();

const rl = readline.createInterface({ input: stdin, output: stdout });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


const messages = [];

async function bot() {
  while (true) {
    const userInput = await rl.question("\nUser: ");

    if (userInput.toLowerCase() === "exit") {
      break;
    }

    messages.push({ role: "user", parts: [{ text: userInput }] });

    const response = await ai.models.generateContentStream({
      model: "gemini-3.5-flash-lite",
      contents: messages,
      config: {
        systemInstruction:
          "Your role is to assist with database questions only. nothing else",
        temperature: 0.2,
        topK: 40,
        topP: 0.8,
      },

    });

    let fullResponse = "";

    process.stdout.write("\nAI: ");
    for await (const chunk of response) {
      const text = chunk.text || "";
      process.stdout.write(text);
      fullResponse += text;
    }

    console.log();

    messages.push({ role: "model", parts: [{ text: fullResponse }] });
  }

  rl.close();
}

bot();




// zod validation  structured output



// const structure = z.object({
//     name: z.string(),
//     age: z.number(),
//     salary: z.number(),
//     profession: z.string(),
//     city: z.string(),
// })

// const prompt = `
// My name is sami pevekar, i am 25 year old, and i am a full stack developer. i live in mumbai and my salary is 25000.
// please provide this information based on provided schema okay.
// `;

// const interaction = await ai.models.generateContent({
//   model: "gemini-3.5-flash-lite",
//   contents: prompt,
//   config: {
//     responseMimeType: 'application/json',
//     responseJsonSchema: z.toJSONSchema(structure)
//   },
// });

// const recipe = JSON.parse(interaction.text);
// console.log(recipe);