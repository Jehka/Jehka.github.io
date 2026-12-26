// Draws the memory that reads ahead. The behaviour is in memory.js.
Object.assign(window.Demos, {
  memory: {
    html: `<div class="cells" role="img" aria-label="The 64 words of memory. The buttons below read them in a pattern."></div>
      <p class="key"><span class="hit">ready in time</span><span class="miss">had to wait</span><span class="wait">fetched ahead</span></p>
      <div class="try"><button type="button" data-do="one">Step by 1</button><button type="button" data-do="three">Step by 3</button><button type="button" data-do="random">At random</button><button type="button" data-do="runs">Runs of 4</button></div>
      <div class="ticks"><label><input type="checkbox" checked> Look two steps ahead, not one</label><label><input type="checkbox" checked> Let it learn when not to bother</label></div>
      <p class="told" aria-live="polite"></p>`,
    start(el) {
      const { Memory, Lfsr } = window.MemoryModel, READS = 64, still = matchMedia("(prefers-reduced-motion: reduce)");
      const grid = el.querySelector(".cells"), told = el.querySelector(".told"), [far, learn] = el.querySelectorAll(".ticks input"), rnd = new Lfsr();
      grid.innerHTML = Array.from({ length: 64 }, (_, i) => `<i data-n="${i}">${i}</i>`).join("");
      const cells = [...grid.children];
      let m, timer = 0, last = null, taps = 0;
      const fresh = () => { stop(); m = new Memory({ ahead: far.checked ? 2 : 1, gate: learn.checked }); last = null; taps = 0; };
      const stop = () => { clearInterval(timer); timer = 0; };
      const paint = () => {
        const ahead = new Set([...m.buf, ...[m.s0, m.s1].filter(s => s && s.pf)].filter(Boolean).map(e => e.addr));
        cells.forEach((c, i) => (c.className = last && last.addr === i ? (last.hit ? "hit" : "miss") : ahead.has(i) ? "wait" : ""));
      };
      // The same pace as the testbench: an idle clock, then a read, held until the memory takes it.
      const read = addr => { m.clock(null); let o; do o = m.clock({ addr, sid: 0 }); while (!o.ready); last = { addr, hit: o.hit }; };
      const idle = n => { while (n--) m.clock(null); };
      const NEXT = { one: j => j & 63, three: j => (j * 3) & 63, random: () => rnd.next(), runs: (j, a) => (j % 4 ? (a + 1) & 63 : rnd.next()) };
      const plural = (n, w) => `${n} ${w}${n === 1 ? "" : w.endsWith("h") ? "es" : "s"}`;
      const report = (name, was) => {
        const c = m.count, d = k => c[k] - was[k], n = d("reads"), mean = d("wait") / n, got = d("issued"), lost = d("wasted");
        const why = name === "random" ? "There's no pattern, so it mostly leaves the memory alone."
          : !far.checked && mean > 1.6 ? "It guessed the right words, but each one arrived just too late. Looking two steps ahead fixed that."
          : name === "runs" ? (learn.checked ? "Every jump breaks its guess, so it learns to hold back. Run it again and it holds back more." : "Every jump breaks its guess, and it keeps guessing anyway. Now let it learn.")
          : "It found the step and stayed in front.";
        told.textContent = `${n} reads took ${mean.toFixed(2)} cycles each, against 2 without help. It made ${plural(got, "early fetch")} and threw ${lost} away. ${why}`;
      };
      const play = name => {
        stop();
        const was = { ...m.count }; let j = 0, a = 0;
        const one = () => { a = NEXT[name](j++, a); read(a); if (j < READS) return true; stop(); idle(8); report(name, was); return false; };
        told.textContent = "Reading. Watch the fetched words stay in front.";
        if (name === "random") told.textContent = "Reading at random.";
        if (still.matches) { while (one()); paint(); } else timer = setInterval(() => { one(); paint(); }, 110);
      };
      el.querySelector(".try").onclick = e => e.target.dataset.do && play(e.target.dataset.do);
      far.onchange = learn.onchange = () => { fresh(); paint(); told.textContent = "Starting again with nothing learned. Pick a pattern."; };
      grid.onclick = e => {
        if (!e.target.dataset.n) return;
        stop(); read(+e.target.dataset.n); idle(8); paint(); taps++;
        const ready = m.buf.filter(Boolean).length;
        told.textContent = last.hit ? "It had that one ready before you asked." : ready ? "You had to wait for that one. It has a guess at what's next." : taps < 3 ? "You had to wait. Keep going in even steps and it will catch on." : "You had to wait. It has no guess it trusts yet.";
      };
      fresh(); paint();
      told.textContent = "Tap 1 to 6 in turn. By 6 it should be ahead of you. Or let a button do the reading.";
    }
  }
});
