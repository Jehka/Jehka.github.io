// The coupled RC circuit from package-interconnect-signal-integrity (study Q4).
// Component values are the ones extracted there. Check: node test/check-crosstalk.js
(function (root) {
  const R1 = 45.175, R2 = 45.172, CG1 = 1.554 + 0.5, CG2 = 1.55 + 0.5, V = 1.2; // ohm, pF, V. Time is in ps.
  function simulate(ramp, cm, end = 3000, keep = 0) {
    const start = 500, wide = 1500, c1 = CG1, c2 = CG2, det = c1 * c2 + cm * (c1 + c2), h = 0.25;
    const src = t => { t -= start; return t < 0 ? 0 : t < ramp ? V * t / ramp : t < ramp + wide ? V : t < 2 * ramp + wide ? V * (1 - (t - ramp - wide) / ramp) : 0; };
    const slope = (t, a, b) => { // 1 ohm * 1 pF = 1 ps
      const i1 = (src(t) - a) / R1, i2 = -b / R2;
      return [((c2 + cm) * i1 + cm * i2) / det, (cm * i1 + (c1 + cm) * i2) / det];
    };
    let a = 0, b = 0, peak = 0, half = 0; const trace = [];
    for (let k = 0; k * h < end; k++) {
      const t = k * h, m = slope(t, a, b), n = slope(t + h / 2, a + h / 2 * m[0], b + h / 2 * m[1]);
      a += h * n[0]; b += h * n[1];
      if (!half && a >= V / 2) half = t + h;
      if (Math.abs(b) > Math.abs(peak)) peak = b;
      if (keep && k % keep === 0) trace.push([t, a, b]);
    }
    return { peak: Math.abs(peak) * 1000, delay: half - start - ramp / 2, trace };
  }
  root.Crosstalk = { simulate, V };
  if (typeof module !== "undefined") module.exports = root.Crosstalk;
})(typeof window !== "undefined" ? window : globalThis);
