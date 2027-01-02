import { createHash } from "node:crypto";

function hashOf(data) {
  return createHash("sha256").update(data).digest("hex");
}

console.log(hashOf("Employees can work from home 2 days a week."));
console.log(hashOf("Employees can work from home 2 days a week."));
console.log(hashOf("Employees can work from home 3 days a week."));