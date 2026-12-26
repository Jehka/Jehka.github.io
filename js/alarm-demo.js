// Draws the air-quality alarm. The behaviour is in alarm.js.
Object.assign(window.Demos, {
  alarm: {
    html: `<p class="big" role="status"></p><svg class="strips" viewBox="0 0 640 300" role="img" aria-label="Three sensor readings, each with the moving limit that would raise the alarm"></svg>
      <div class="three">
        <label>Alcohol gas<input type="range" min="0" max="4095" step="5" value="700"></label>
        <label>Air quality<input type="range" min="0" max="4095" step="5" value="900"></label>
        <label>Light<input type="range" min="0" max="4095" step="5" value="600"></label>
      </div>
      <div class="try"><button type="button" data-do="fast">Sudden leak</button><button type="button" data-do="slow">Slow leak</button><button type="button" data-do="all">Everything at once</button><button type="button" data-do="calm">Clear the air</button></div><p class="told"></p>`,
    start(el) {
      const { Monitor, LEVEL } = window.Alarm, REST = [700, 900, 600], KEEP = 220, NAMES = ["Alcohol gas", "Air quality", "Light"];
      const svg = el.querySelector("svg"), big = el.querySelector(".big"), told = el.querySelector(".told"), knobs = [...el.querySelectorAll("input")];
      const mon = new Monitor(), past = [];
      let goal = null, until = 0, timer = 0, shown = "", seed = 5;
      const noise = () => ((seed = (seed * 16807) % 2147483647) % 41) - 20;
      const step = () => {
        // Buttons move the sliders at a fixed number of counts per sample.
        if (goal) knobs.forEach((k, i) => { const d = goal.to[i] - k.value; k.value = +k.value + Math.sign(d) * Math.min(Math.abs(d), goal.rate); });
        const v = knobs.map(k => Math.max(0, Math.min(4095, +k.value + noise())));
        mon.sample(v);
        past.push(v.map((x, i) => [x, mon.ch[i].hi, mon.ch[i].on])); if (past.length > KEEP) past.shift();
      };
      const draw = () => {
        const H = 96, y = (v, i) => (i * 102 + 92 - Math.min(v, 6200) / 6200 * 74).toFixed(1), x = k => (k / (KEEP - 1) * 640).toFixed(1);
        svg.innerHTML = NAMES.map((n, i) => {
          const line = j => past.map((p, k) => (k ? "L" : "M") + x(k) + " " + y(p[i][j], i)).join("");
          let hot = "", from = -1;
          past.forEach((p, k) => { const on = p[i][2]; if (on && from < 0) from = k; if (from >= 0 && (!on || k === past.length - 1)) { hot += `<rect x="${x(from)}" y="${i * 102}" width="${Math.max(3, x(k) - x(from))}" height="${H}" fill="#d600c4" opacity=".16"/>`; from = -1; } });
          return `<rect y="${i * 102}" width="640" height="${H}" fill="#fff"/>${hot}<path d="${line(1)}" fill="none" stroke="#d600c4" stroke-width="2" stroke-dasharray="7 5"/><path d="${line(0)}" fill="none" stroke="#2b1fd6" stroke-width="2.5"/><text x="8" y="${i * 102 + 22}">${n}</text>` + (i ? "" : `<text x="632" y="22" text-anchor="end">dashed: its limit</text>`);
        }).join("");
        const now = LEVEL[mon.level]; big.dataset.level = mon.level;
        if (now !== shown) big.textContent = shown = now;
      };
      const tick = () => { step(); draw(); if (performance.now() > until) { clearInterval(timer); timer = 0; } };
      const run = () => { until = performance.now() + 14000; if (!timer) timer = setInterval(tick, 45); };
      const SAY = {
        fast: "The reading outran the limit, so it warned. Now watch the limit climb until this counts as normal.",
        slow: "The same amount of gas, arriving slowly. The limit stays ahead of it, so nothing is raised.",
        all: "One sensor is a warning, both gas sensors are danger, and all three are critical.",
        calm: "Back to rest. The limits drift down again.",
        hand: "Drag quickly, then slowly, and compare. This is slowed down so you can see it."
      };
      const go = { fast: [[3700, 900, 600], 400], slow: [[3700, 900, 600], 16], all: [[3700, 3900, 3600], 400], calm: [REST, 60] };
      el.querySelector(".try").onclick = e => {
        const k = e.target.dataset.do; if (!k) return;
        // Leaks start from rested sensors, so the two are a fair comparison.
        if (k !== "calm") { knobs.forEach((s, i) => (s.value = REST[i])); goal = null; for (let n = 0; n < 600; n++) step(); }
        goal = { to: go[k][0], rate: go[k][1] }; told.textContent = SAY[k]; run();
      };
      knobs.forEach(k => (k.oninput = () => { goal = null; told.textContent = SAY.hand; run(); }));
      for (let n = 0; n < 700; n++) step();
      told.textContent = "Drag a sensor, or start a leak."; draw();
    }
  }
});
