import { readFile } from "node:fs/promises";
import { ingestPdf, answerQuestion } from "./rag.mjs";

const buffer = await readFile("sample.pdf");
// console.log(await ingestPdf("sample.pdf", buffer));
console.log(await answerQuestion("what does module 6 teaches"));
process.exit();