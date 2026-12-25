// Compares the browser model with every row of the published campaign predictions.
const fs = require("fs"), path = require("path");
const M = require("../js/model.js");
const rows = fs.readFileSync(path.join(__dirname, "predicted.csv"), "utf8").trim().split(/\r?\n/).slice(1);
let bad = 0;
for (const row of rows) {
  const [region, off, bit, want] = row.split(",");
  const word = region === "imem" ? (parseInt(off, 16) - 0x80) / 4 : parseInt(off, 16) / 4;
  const got = M.classify({ region, word, bit: +bit }).verdict;
  if (got !== want) { bad++; console.log("mismatch", row, "got", got); }
}
console.log(`${rows.length - bad} of ${rows.length} match`);
process.exit(bad ? 1 : 0);
