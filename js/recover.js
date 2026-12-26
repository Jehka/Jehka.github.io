// A textbook bang-bang clock recovery loop, one step per bit. It shows the idea only.
// It is not our circuit: the gains here were picked to make a clear picture.
(function (root) {
  const KP = 0.012, KI = KP / 400, BITS = 6000;
  // off: how fast the clock runs, as a fraction. shake: random jitter on the data, in bits rms. steer: loop on.
  function run({ off, shake, steer }) {
    let lfsr = 0x7f, seed = 11, e = 0.31, drift = 0, slips = 0, errors = 0, prev = 1, clean = 0, lateErrors = 0, lastSlip = 0;
    const bit = () => { const b = (lfsr >> 6 ^ lfsr >> 5) & 1; lfsr = (lfsr << 1 | b) & 127; return b; }; // PRBS7
    const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
    const noise = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()) * shake;
    const phase = [], late = [];
    let now = bit(), next = bit();
    for (let n = 0; n < BITS; n++) {
      const j = noise(), at = e + j; // where this sample lands, measured from the middle of its bit
      const wrong = at > .5 ? next !== now : at < -.5 ? prev !== now : false;
      if (wrong) { errors++; clean = n + 1; if (n >= BITS * .75) lateErrors++; }
      phase.push(e); if (n >= BITS - 400) late.push(at);
      // An edge says only "early" or "late". No edge, no news.
      if (steer && now !== prev) { const vote = e + noise() > 0 ? 1 : -1; e -= KP * vote; drift -= KI * vote; }
      e += off + drift;
      while (e > .5) { e -= 1; slips++; clean = lastSlip = n + 1; }
      while (e < -.5) { e += 1; slips++; clean = lastSlip = n + 1; }
      prev = now; now = next; next = bit();
    }
    return { phase, late, slips, errors, clean, lateErrors, held: lastSlip < BITS * .75, BITS };
  }
  root.Recover = { run, BITS };
  if (typeof module !== "undefined") module.exports = root.Recover;
})(typeof window === "undefined" ? globalThis : window);
