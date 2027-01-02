function cleanText(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/(\w)-\n(\w)/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/^ ?\d+ ?$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const messy = "Employees   can    work from\nhome 2 days a week.\n\n\n\n 7 \nManager appro-\nval is needed.";

console.log("BEFORE:\n" + messy);
console.log("AFTER:\n" + cleanText(messy));