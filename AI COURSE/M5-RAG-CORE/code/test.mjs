import { ingestDocument, answerQuestion } from "./rag.mjs";

console.log(await ingestDocument("wfh.md", "## WFH\nEmployees can work from home 2 days a week."));
console.log(await answerQuestion("How many days can I work from home?"));
process.exit();