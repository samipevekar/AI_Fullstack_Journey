import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";

const buffer = await readFile("sample.pdf");
const pdf = await getDocumentProxy(new Uint8Array(buffer));
const { totalPages, text } = await extractText(pdf, { mergePages: false });

console.log("pages:", totalPages);
console.log(text[0]);