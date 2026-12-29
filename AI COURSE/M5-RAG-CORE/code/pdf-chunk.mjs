import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const buffer = await readFile("sample.pdf");
const pdf = await getDocumentProxy(new Uint8Array(buffer));
const { text: pages } = await extractText(pdf, { mergePages: false });

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 150,
});

const chunks = [];

for (let i = 0; i < pages.length; i++) {
  const parts = await splitter.splitText(pages[i]);
  for (const part of parts) {
    chunks.push({
      content: part,
      metadata: { source: "sample.pdf", page: i + 1 },
    });
  }
}

console.log("chunks:", chunks.length);
console.log(chunks[0]);
console.log(chunks[1]);