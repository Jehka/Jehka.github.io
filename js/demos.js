// Interactive pieces a project can use with feature.demo. Each has html and start(element).
window.Demos = {
  filter: {
    html: `<svg viewBox="0 0 640 220" role="img" aria-label="Input and filtered output waveforms"></svg>
      <label>Input frequency<input type="range" min="0.5" max="40" step="0.5" value="4"></label><p aria-live="polite"></p>`,
    start(el) {
      const svg = el.querySelector("svg"), input = el.querySelector("input"), out = el.querySelector("p");
      // Coefficients from the HLS source.
      const TAPS = [21, 11, -11, -19, -14, 20, 36, 16, -43, -70, -18, 128, 281, 351, 281, 128, -18, -70, -43, 16, 36, 20, -14, -19, -11, 11, 21];
      const SUM = TAPS.reduce((a, b) => a + b);
      const draw = () => {
        const f = +input.value / 100, len = 120; // cycles per sample
        const x = n => Math.sin(2 * Math.PI * f * n);
        // Evaluated between samples too, so fast waves draw as waves. The delay is removed for comparison.
        const y = n => TAPS.reduce((a, c, i) => a + c * x(n + 13 - i), 0) / SUM;
        const path = fn => { let d = ""; for (let k = 0; k <= len * 8; k++) d += (k ? "L" : "M") + (k / (len * 8) * 640).toFixed(1) + " " + (110 - fn(k / 8) * 78).toFixed(1); return d; };
        const amp = Math.abs(TAPS.reduce((a, c, i) => a + c * Math.cos(2 * Math.PI * f * (i - 13)), 0) / SUM), p = Math.round(amp * 100);
        svg.innerHTML = `<path d="${path(x)}" fill="none" stroke="#9aa8cc" stroke-width="2"/><path d="${path(y)}" fill="none" stroke="#d600c4" stroke-width="4"/>`;
        out.textContent = `At ${(f * 100).toFixed(1)}% of the sample rate, ${p < 1 ? "less than 1" : p}% of the signal gets through. ` + (amp > .7 ? "Slide right to lose it." : amp > .1 ? "This is the filter's edge." : "The pink output is nearly flat.");
      };
      input.oninput = draw; draw();
    }
  },

  crosstalk: {
    html: `<svg viewBox="0 0 640 240" role="img" aria-label="Voltage on the switching wire and on its quiet neighbour"></svg>
      <label>Edge time<input type="range" min="40" max="600" step="10" value="150"></label>
      <label>Coupling between the wires<input type="range" min="0.02" max="0.6" step="0.005" value="0.135"></label><p aria-live="polite"></p>`,
    start(el) {
      const svg = el.querySelector("svg"), [edge, cm] = el.querySelectorAll("input"), out = el.querySelector("p");
      const draw = () => {
        const r = window.Crosstalk.simulate(+edge.value, +cm.value, 3000, 20);
        const path = (k, gain, mid) => r.trace.map((p, i) => (i ? "L" : "M") + (p[0] / 3000 * 640).toFixed(1) + " " + (mid - p[k] * gain).toFixed(1)).join("");
        svg.innerHTML = `<text x="0" y="16">Switching wire</text><path d="${path(1, 75, 118)}" fill="none" stroke="#2b1fd6" stroke-width="3"/>
          <text x="0" y="146">Quiet neighbour, magnified 10 times</text><path d="${path(2, 750 * .62, 198)}" fill="none" stroke="#d600c4" stroke-width="3"/>`;
        const real = edge.value === "150" && cm.value === "0.135";
        out.textContent = `A ${edge.value} ps edge with ${(+cm.value).toFixed(3)} pF between the wires puts ${r.peak.toFixed(1)} mV on the quiet one, ${(r.peak / 12).toFixed(1)}% of the swing.` + (real ? " These are my extracted values. Ansys gave 24.6 mV." : "");
      };
      edge.oninput = cm.oninput = draw; draw();
    }
  }
};
