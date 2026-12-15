import { generateText } from "ai";
import { ai } from "./model.js";


const ask = async(alias: string, prompt: string) => {
    const result = await generateText({
        model: ai.languageModel(alias),
        prompt
    })

    return result.text
}

console.log('fast :', await ask('fast', 'Say hi in 5 words.'));
console.log('cheap:', await ask('cheap', 'Say hi in 5 words.'));
console.log('smart:', await ask('smart', 'Say hi in 5 words.'));

// unkown alias
try {
  await ask('nope', 'hello');
} catch (e) {
  console.log('error:', e instanceof Error ? e.message : e);
}