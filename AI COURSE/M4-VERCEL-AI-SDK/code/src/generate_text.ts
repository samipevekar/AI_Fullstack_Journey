// import { model } from "./model.js";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";

const result = await generateText({
    model: google('gemini-3.5-flash-lite'),
    instructions: 'You are a concise tutor. Answer in max 2 lines.',
    prompt: 'hi'
})

console.log(result)
console.log(result.text);         // the answer
console.log(result.usage);        // token counts
console.log(result.finishReason); // why it stoppe