function rrf(lists, k = 60) {
  const scores = new Map();

  for (const list of lists) {
    list.forEach((id, index) => {
      const rank = index + 1;
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank));
    });
  }

  return [...scores].sort((a, b) => b[1] - a[1]);
}

const vectorResults = ["A", "B", "C"];
const keywordResults = ["B", "D", "A"];

console.log(rrf([vectorResults, keywordResults]));