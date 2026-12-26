// Sanity checks for the clock recovery demo. It is a textbook loop, so there is no RTL to match.
const { run, BITS } = require("../js/recover.js"), bad = [];
const ok = (what, yes) => { if (!yes) bad.push(what); };
const quiet = { shake: 0.05, steer: true };
[0, .002, .004, .008].forEach(off => { const r = run({ off, ...quiet }); ok(`should lock at ${off}`, r.held && !r.lateErrors && !r.slips); });
ok("should end near the middle", run({ off: .002, ...quiet }).late.every(t => Math.abs(t) < .35));
ok("should give up when far off", !run({ off: .04, ...quiet }).held);
[.01, .02].forEach(off => ok(`unsteered at ${off} should slip once per ${1 / off} bits`, Math.abs(run({ off, shake: .05, steer: false }).slips - BITS * off) <= 1));
ok("shaky data should cause misreads without slips", (r => r.held && r.lateErrors > 0)(run({ off: 0, shake: .2, steer: true })));
bad.forEach(b => console.log("Fix: " + b));
console.log(bad.length ? `${bad.length} wrong` : "The recovery loop locks, slips and misreads where it should");
process.exit(bad.length ? 1 : 0);
