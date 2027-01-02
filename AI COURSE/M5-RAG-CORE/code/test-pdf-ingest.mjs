import { readFile } from "node:fs/promises";
import { ingestPdf, answerQuestion } from "./rag.mjs";

const buffer = await readFile("sample.pdf");
console.log(await ingestPdf("sample.pdf", buffer));
console.log(await answerQuestion("Which module covers LangGraph, and in which week?"));
process.exit();