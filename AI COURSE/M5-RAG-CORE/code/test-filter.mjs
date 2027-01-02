import { answerQuestion } from "./rag.mjs";

const question = "How many days can I work from home?";

console.log("NO FILTER", await answerQuestion(question));
console.log("ONLY PDF", await answerQuestion(question, "sample.pdf"));
process.exit();