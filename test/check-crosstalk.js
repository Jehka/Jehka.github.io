// Compares the browser circuit with the Ansys results published in the signal integrity repo.
const { simulate } = require("../js/crosstalk.js");
const r = simulate(150, 0.135, 3000);
const near = (name, got, want) => { const off = Math.abs(got / want - 1) * 100; console.log(`${name}: ${got.toFixed(2)} here, ${want} in Ansys (${off.toFixed(1)}% apart)`); return off < 2; };
const ok = [near("Peak crosstalk, mV", r.peak, 24.60), near("50% delay, ps", r.delay, 78.19)].every(Boolean);
process.exit(ok ? 0 : 1);
