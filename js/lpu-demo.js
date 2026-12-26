// The LPULite port in two choices. Every number is from PORT_REPORT.md in Jehka/LPULite.
Object.assign(window.Demos, {
  lpu: {
    full: true,
    html: `<div class="fit"><h4>First, make it fit</h4><div class="bars"></div><div class="try"></div><p class="told" aria-live="polite"></p></div>
      <div class="speed"><h4>Then, make it fast</h4><div class="bars"></div><div class="try"></div><p class="told" aria-live="polite"></p></div>`,
    start(el) {
      const pick = (box, options, show) => {
        const tries = box.querySelector(".try"), told = box.querySelector(".told"), bars = box.querySelector(".bars");
        tries.innerHTML = options.map((o, i) => `<button type="button" data-i="${i}">${o.name}</button>`).join("");
        const set = i => { [...tries.children].forEach((b, k) => b.setAttribute("aria-pressed", k === i)); bars.innerHTML = show(options[i]); told.textContent = options[i].say; };
        tries.onclick = e => e.target.dataset.i && set(+e.target.dataset.i);
        set(0);
      };
      const n = v => v.toLocaleString("en-US");
      const LUTS = 53200, DSPS = 220, SCALE = 1.35;
      const bar = (label, v, max) => `<div class="meter${v > max ? " over" : ""}"><span>${label}</span><b>${n(v)} of ${n(max)}</b><div><i style="width:${(v / max / SCALE * 100).toFixed(1)}%"></i><u style="left:${(100 / SCALE).toFixed(1)}%"></u></div></div>`;
      pick(el.querySelector(".fit"), [
        { name: "Build for speed", lut: 61442, dsp: 182, say: "Too much logic for the chip. The line marks what the ZedBoard has." },
        { name: "Build for size", lut: 45849, dsp: 254, say: "The logic fits, but now it wants more multiplier blocks than there are." },
        { name: "Multipliers in logic", lut: 51929, dsp: 190, say: "Under both limits, and it still failed: 25 slices short when the tool tried to place it." },
        { name: "Split the multipliers", lut: 52464, dsp: 214, say: "Worse. The multipliers were never the problem." },
        { name: "Flatten everything", lut: 68597, dsp: 190, say: "Far worse. Pushing the tools harder wasn't going to work, so I read the RTL." },
        { name: "Merge the shifters", lut: 49016, dsp: 190, say: "It fits. Each of the 64 multipliers had two big shifters, and one of them was always shifting by zero." }
      ], o => bar("Logic (LUTs)", o.lut, LUTS) + bar("Multiplier blocks (DSPs)", o.dsp, DSPS));
      const time = o => `<div class="time" role="img" aria-label="${o.ms} milliseconds in total, about ${o.core} of them computing"><i class="move" style="width:${(o.ms - o.core) / 94 * 100}%"></i><i class="core" style="width:${o.core / 94 * 100}%"></i></div>
        <p class="key"><span class="move">feeding and waiting, ${o.ms - o.core} ms</span><span class="core">computing, ${o.core ? "about " : ""}${o.core} ms</span></p><p class="rate"><b>${o.rate}</b> tokens per second</p>`;
      pick(el.querySelector(".speed"), [
        { name: "As it first ran", ms: 94, core: 10, rate: "32", say: "One request takes 94 ms. What would you speed up?" },
        { name: "Imagine free maths", ms: 84, core: 0, rate: "about 36", say: "Even an infinitely fast accelerator would barely help. It spends its time being fed instructions." },
        { name: "Add a hardware loader", ms: 41, core: 10, rate: "74", say: "Measured on the board: 2.3 times faster, with the accelerator's own logic and its 12.5 MHz clock unchanged." }
      ], time);
    }
  }
});
