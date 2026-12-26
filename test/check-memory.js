// Runs the memory demo's model through the testbench's traffic and compares every prefetch and
// every hit, in order, with the RTL of Jehka/aiMemory (memory-rtl.txt).
// The perceptron gate was synthesised to a netlist first. Simulated straight from source it scores
// with stale weights, because "assign y_now = dot(x_now)" doesn't wake when the weights change.
const fs = require("fs"), path = require("path"), { Memory, Lfsr } = require("../js/memory.js");
const rows = fs.readFileSync(path.join(__dirname, "memory-rtl.txt"), "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split(" : "));
const MODES = { BASELINE: { fetch: false }, UNGATED: { gate: false }, AI: {} };
let bad = 0, line = 0, events = 0;
for (const ahead of [2, 1]) {
  const rnd = new Lfsr();
  for (const mode of Object.keys(MODES)) {
    const m = new Memory({ ahead, ...MODES[mode] });
    let ev = [], before;
    const clock = r => { const o = m.clock(r); if (o.launch >= 0) ev.push(o.launch); if (o.hit) ev.push("+" + r.addr); return o; };
    const read = (addr, sid = 0) => { clock(null); while (!clock({ addr, sid }).ready); };
    const walk = (step, n, wait) => { for (let j = 0, a = 0; j < n; j++, a = (a + step) % 64) { read(a); if (wait) while (!clock(null).reply); } };
    const streams = tag => { const at = [0, 16, 32]; for (let j = 0; j < 144; j++) { const k = j % 3; read(at[k], tag ? k : 0); at[k] = (at[k] + (k % 2 ? 3 : 1)) % 64; } };
    const phases = [() => walk(1, 128), () => walk(3, 96), () => { for (let j = 0; j < 96; j++) read(rnd.next()); }, () => walk(1, 96, true),
      () => { for (let j = 0, a = 0; j < 128; j++) { read(a); a = j % 4 === 3 ? rnd.next() : (a + 1) % 64; } }, () => streams(true), () => streams(false)];
    phases.forEach((run, i) => {
      before = { ...m.count }; ev = []; run(); for (let g = 0; g < 8; g++) clock(null);
      const c = m.count, d = k => c[k] - before[k], got = [ahead, mode, d("reads"), d("hits"), d("issued"), d("wasted"), d("array")].join(" "), [want, list = ""] = rows[line++];
      events += ev.length;
      if (got !== want.trim()) { bad++; console.log(`counts, phase ${i}\n  got  ${got}\n  want ${want}`); }
      if (ev.join(" ") !== list.trim()) { bad++; console.log(`order differs, ahead ${ahead} ${mode} phase ${i}\n  got  ${ev.slice(0, 25)}\n  want ${list.slice(0, 80)}`); }
    });
  }
}
if (line !== rows.length) { bad++; console.log(`compared ${line} of ${rows.length} rows`); }
console.log(bad ? `${bad} mismatches` : `Matches the RTL in all ${line} runs, ${events} prefetches and hits in order`);
process.exit(bad ? 1 : 0);
