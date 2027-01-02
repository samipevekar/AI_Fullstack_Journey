import { cosineSimilarity } from "ai";

function mmr(query, docs, k = 2, lambda = 0.5) {
  const selected = [];
  const remaining = [...docs];

  while (selected.length < k && remaining.length > 0) {
    const scores = remaining.map((doc) => {
      const relevance = cosineSimilarity(query, doc.vec);
      const redundancy = selected.length
        ? Math.max(...selected.map((s) => cosineSimilarity(doc.vec, s.vec)))
        : 0;
      return lambda * relevance - (1 - lambda) * redundancy;
    });

    const best = scores.indexOf(Math.max(...scores));
    selected.push(...remaining.splice(best, 1));
  }

  return selected.map((d) => d.id);
}

const query = [1, 0];
const docs = [
  { id: "A", vec: [0.9, 0.1] },
  { id: "B", vec: [0.9, 0.12] }, // almost a copy of A
  { id: "C", vec: [0.7, -0.7] }, // less relevant, but different
];

console.log("only relevance:", mmr(query, docs, 2, 1));
console.log("with MMR:", mmr(query, docs, 2, 0.5));