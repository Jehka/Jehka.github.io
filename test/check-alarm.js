// Compares the alarm demo's model with the simulated RTL of Jehka/multiSignalProcessing.
// Each line of alarm-rtl.txt: three readings, alarm level, channel, upper limits 0 and 1, lower limit 2.
const fs = require("fs"), path = require("path"), { Monitor } = require("../js/alarm.js");
const rows = fs.readFileSync(path.join(__dirname, "alarm-rtl.txt"), "utf8").trim().split(/\r?\n/), m = new Monitor();
let bad = 0;
rows.forEach((l, i) => {
  const [hex, ...want] = l.split(" ");
  m.sample([0, 4, 8].map(k => parseInt(hex.slice(k, k + 4), 16)));
  const got = [m.level, m.from, m.ch[0].hi, m.ch[1].hi, m.ch[2].lo].join(" ");
  if (got !== want.join(" ") && bad++ < 5) console.log(`sample ${i}\n  got  ${got}\n  want ${want.join(" ")}`);
});
console.log(bad ? `${bad} mismatches` : `Matches the RTL on all ${rows.length} samples`);
process.exit(bad ? 1 : 0);
