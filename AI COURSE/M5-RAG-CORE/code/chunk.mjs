import { readFileSync } from "node:fs";

const text = readFileSync("handbook.md", "utf8").replace(/\r\n/g, "\n");

function fixed(text, size, overlap = 0) {
  const out = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    out.push(text.slice(i, i + size));
    if (i + size >= text.length) break;
  }
  return out;
}

function recursive(text, size, seps = ["\n\n", "\n", ". ", " "]) {
  if (text.length <= size) return [text];
  const [sep, ...rest] = seps;
  if (sep === undefined) return fixed(text, size);

  const out = [];
  let current = "";
  for (const part of text.split(sep)) {
    const next = current ? current + sep + part : part;
    if (next.length <= size) {
      current = next;
      continue;
    }
    if (current) out.push(current);
    if (part.length <= size) current = part;
    else {
      out.push(...recursive(part, size, rest));
      current = "";
    }
  }
  if (current) out.push(current);
  return out;
}

const byHeading = text
  .split(/^(?=## )/m)
  .filter((s) => s.trim())
  .map((s) => ({
    content: s.trim(),
    metadata: { source: "handbook.md", heading: s.split("\n")[0].slice(3) },
  }));

// console.log("FIXED", fixed(text, 100));
// console.log("OVERLAP", fixed(text, 100, 30));
// console.log("RECURSIVE", recursive(text, 150));
console.log("HEADING", byHeading);

// console.log(recursive("Hi there. Bye now.\n\nOk.", 18))