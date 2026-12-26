// Draws the clock recovery idea. The loop is in recover.js.
Object.assign(window.Demos, {
  recover: {
    html: `<p class="big" role="status"></p><svg data-eye viewBox="0 0 640 330" role="img" aria-label="The incoming bits laid over each other, with dots where the recovered clock reads them, and the clock's error over time"></svg>
      <label>How much too fast the clock runs<input type="range" min="0" max="4" step="0.1" value="0.8"></label>
      <label>How shaky the data is<input type="range" min="0.02" max="0.2" step="0.01" value="0.05"></label>
      <div class="ticks"><label><input type="checkbox" checked> Let the loop steer the clock</label></div><p class="told"></p>`,
    start(el) {
      const { run, BITS } = window.Recover, svg = el.querySelector("svg"), big = el.querySelector(".big"), told = el.querySelector(".told");
      const [off, shake, steer] = el.querySelectorAll("input"), X = t => 320 + t * 213, HI = 34, LO = 150, MID = 92;
      let seed = 3; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
      const draw = () => {
        const s = +shake.value, r = run({ off: off.value / 100, shake: s, steer: steer.checked });
        // The eye: every pattern of three bits, with the crossings moved by the jitter.
        let eye = ""; seed = 3;
        for (let k = 0; k < 40; k++) {
          const b = [k & 1, k >> 1 & 1, k >> 2 & 1].map(v => (v ? HI : LO)), j = () => (rnd() + rnd() + rnd() - 1.5) * 2 * s;
          const a = X(-.5 + j()), c = X(.5 + j()), w = 34, turn = (x, p, q) => `L${(x - w).toFixed(1)} ${p}C${x.toFixed(1)} ${p} ${x.toFixed(1)} ${q} ${(x + w).toFixed(1)} ${q}`;
          eye += `M0 ${b[0]}${turn(a, b[0], b[1])}${turn(c, b[1], b[2])}L640 ${b[2]}`;
        }
        const dots = r.late.map(t => `<circle cx="${X(Math.max(-1.45, Math.min(1.45, t))).toFixed(1)}" cy="${(MID + (rnd() - .5) * 44).toFixed(1)}" r="3"/>`).join("");
        let line = "", last = 0;
        for (let n = 0; n < BITS; n += 8) { const e = r.phase[n]; line += (n && Math.abs(e - last) < .5 ? "L" : "M") + (n / BITS * 640).toFixed(1) + " " + (279 - e * 90).toFixed(1); last = e; }
        svg.innerHTML = `<rect width="640" height="184" fill="#fff"/><path d="${eye}" fill="none" stroke="#2b1fd6" stroke-width="1.5" opacity=".45"/><g fill="#d600c4" opacity=".55">${dots}</g><text x="8" y="24">Where it reads each bit</text>
          <rect y="194" width="640" height="136" fill="#fff"/><path d="M0 279H640" stroke="#8d9bbd" stroke-dasharray="4 5"/><path d="${line}" fill="none" stroke="#d600c4" stroke-width="2.5"/><text x="8" y="218">Its error over ${BITS.toLocaleString("en-US")} bits</text>`;
        const good = r.held && !r.lateErrors; big.dataset.level = good ? 0 : 1;
        big.textContent = good ? (steer.checked ? "Locked" : "Not steering") : r.held ? "Holding, but misreading" : "Slipping";
        told.textContent = !steer.checked ? (+off.value ? `Nobody is steering, so the clock drifts through the bits. It lost its place ${r.slips} times.` : "Nobody is steering. With a perfect clock it stays put, but it never moves to the middle of the bit.")
          : !r.held ? `This clock is too far off to catch, and it lost its place ${r.slips} times. A receiver needs help getting close first.`
          : r.lateErrors ? "The loop is centred. The edges now shake so much that some bits are misread anyway."
          : r.slips ? `It lost its place ${r.slips} times, then caught on. Push it further.`
          : "It only ever hears early or late, and that's enough to find the middle of each bit.";
      };
      off.oninput = shake.oninput = steer.onchange = draw; draw();
    }
  }
});
