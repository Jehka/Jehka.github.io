(function () {
  const M = window.Minerva, $ = id => document.getElementById(id);

  /* ---------- the fault lab ---------- */
  const COLORS = { MASKED: "#ccd5e8", SDC: "#2b1fd6", NO_RESULT: "#d600c4", UNCERTAIN: "#0091b8" };
  const LABEL = { MASKED: "Still right", SDC: "Finished, but wrong", NO_RESULT: "Never finished", UNCERTAIN: "Model unsure" };
  const WHY = {
    MASKED: "The flip landed somewhere it didn't matter. This time.",
    SDC: "The program ended normally and raised no error. Nothing in the machine knows the answer is bad.",
    NO_RESULT: "The core got lost, looped, or asked for an address nobody answers. At least you'd notice.",
    UNCERTAIN: "This makes an instruction whose behaviour I didn't model, so I'd rather not guess."
  };
  // What each instruction is doing, in plain words.
  const SAY = ["Point at the input numbers", "Point at the output space", "There are eight numbers to copy", "Start the checksum at zero",
    "Read a number", "Write it to the output", "Shift the checksum along", "Mix the number into the checksum", "Move to the next input", "Move to the next output slot",
    "One fewer left to copy", "If any are left, go again", "Save the checksum", "Plan seven sorting passes", "Go back to the first number", "Seven neighbours to compare",
    "Pick up a number", "Pick up its neighbour", "Already in order? Skip the swap", "Put the smaller one first", "Put the larger one second", "Step along by one",
    "One fewer pair to check", "If pairs remain, keep comparing", "One pass finished", "If passes remain, start over", "Prepare the word that means “done”", "Write “done” to memory",
    "Aim at the cache", "Push the first results out to memory", "Push the rest out to memory", "Push out the checksum and “done”", "Stop here, forever"];

  const N = M.PROGRAM.length, outcome = [];
  for (let w = 0; w < N; w++) for (let b = 0; b < 32; b++) outcome.push(M.classify({ region: "imem", word: w, bit: b }).verdict);

  const count = {};
  outcome.forEach(v => (count[v] = (count[v] || 0) + 1));
  $("key").innerHTML = Object.keys(LABEL).map(k => `<li><i style="background:${COLORS[k]}"></i>${LABEL[k]}, ${count[k]}</li>`).join("");

  let word = 18, bit = null;
  const map = $("map"), g = map.getContext("2d"), CW = 22;
  function drawMap() {
    g.clearRect(0, 0, map.width, map.height);
    for (let w = 0; w < N; w++) for (let c = 0; c < 32; c++) {
      g.fillStyle = COLORS[outcome[w * 32 + 31 - c]];
      g.fillRect(c * CW + 1, w * CW + 1, CW - 2, CW - 2);
    }
    g.strokeStyle = "#0f1a3d"; g.lineWidth = 3;
    g.strokeRect(1.5, word * CW + .5, 32 * CW - 3, CW - 1);
    if (bit !== null) {
      const x = (31 - bit) * CW, y = word * CW;
      g.fillStyle = "#0f1a3d"; g.fillRect(x - 3, y - 3, CW + 6, CW + 6);
      g.fillStyle = COLORS[outcome[word * 32 + bit]]; g.fillRect(x + 3, y + 3, CW - 6, CW - 6);
    }
  }

  const bits = $("bits");
  for (let b = 31; b >= 0; b--) {
    const el = document.createElement("button");
    el.type = "button"; el.dataset.b = b;
    el.addEventListener("click", () => { bit = bit === b ? null : b; show(); });
    bits.append(el);
  }
  const cells = (row, vals, cls) => {
    const tr = $(row);
    tr.querySelectorAll("td").forEach(e => e.remove());
    vals.forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; td.title = v; if (cls && cls[i]) td.className = cls[i]; tr.append(td); });
  };
  const good = Array.from(M.golden.out, v => v | 0).slice(0, 8);
  cells("rin", M.INPUT); cells("rok", good);

  function show() {
    const orig = M.PROGRAM[word], now = bit === null ? orig : (orig ^ (1 << bit)) >>> 0;
    $("say").textContent = SAY[word];
    $("before").textContent = M.disasm(orig);
    $("after").hidden = bit === null; $("after").textContent = M.disasm(now);
    $("before").parentElement.classList.toggle("hit", bit !== null);
    for (const el of bits.children) {
      const b = +el.dataset.b, v = (now >>> b) & 1;
      el.textContent = v; el.setAttribute("aria-pressed", b === bit);
      el.setAttribute("aria-label", `Bit ${b}, now ${v}`);
    }
    if (bit === null) {
      $("result").style.setProperty("--c", COLORS.MASKED);
      $("verdict").textContent = "Undamaged";
      $("why").textContent = "The program sorts eight numbers correctly. Flip a bit to change that.";
      cells("rgot", good);
    } else {
      const r = M.classify({ region: "imem", word, bit }), v = r.verdict;
      $("result").style.setProperty("--c", COLORS[v]);
      $("verdict").textContent = LABEL[v];
      const got = Array.from(r.out, x => x | 0).slice(0, 8), same = got.every((x, i) => x === good[i]);
      let why = WHY[v];
      if (v === "MASKED" && r.steps > M.golden.steps * 5) why = `The right answer, after ${r.steps.toLocaleString("en")} instructions instead of ${M.golden.steps.toLocaleString("en")}. Only a stopwatch would notice.`;
      if (v === "SDC" && same) why = "The numbers are sorted, but the checksum beside them is wrong. " + "No error was raised.";
      $("why").textContent = why;
      const done = v === "SDC" || v === "MASKED";
      cells("rgot", done ? got : got.map(() => "–"), got.map((x, i) => (done ? (x !== good[i] ? "bad" : "") : "none")));
    }
    drawMap();
  }
  map.addEventListener("click", e => {
    const r = map.getBoundingClientRect();
    word = Math.min(N - 1, Math.max(0, Math.floor((e.clientY - r.top) / r.height * N)));
    bit = 31 - Math.min(31, Math.max(0, Math.floor((e.clientX - r.left) / r.width * 32)));
    show();
  });
  const step = d => { word = (word + d + N) % N; bit = null; show(); };
  $("prev").onclick = () => step(-1); $("next").onclick = () => step(1);
  $("reset").onclick = () => { bit = null; show(); };
  document.querySelectorAll(".try [data-w]").forEach(b => (b.onclick = () => { word = +b.dataset.w; bit = +b.dataset.b; show(); }));
  show();

  /* ---------- one line of RTL ---------- */
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  $("chain").innerHTML = Array.from({ length: 15 }, (_, i) => `<b style="--i:${i}"></b>`).join("");
  function open(i, focus) {
    tabs.forEach((t, k) => {
      const on = k === i, p = $(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; t.classList.toggle("past", k < i);
      p.hidden = !on; p.classList.toggle("play", on);
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach((t, i) => {
    t.onclick = () => open(i);
    t.onkeydown = e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); open((i + d + tabs.length) % tabs.length, true); }
    };
  });
  open(0);
  function compare() {
    const raw = $("rem").value, n = Number(raw);
    if (raw === "" || !Number.isInteger(n) || n < 0 || n > 4294967295) { $("cmpout").textContent = "Enter a whole number from 0 to 4,294,967,295."; return; }
    const v = n >>> 0, bit = b => (v >>> b) & 1;
    const slow = v <= 4, fast = !((v >>> 3) !== 0 || (bit(2) && (bit(1) || bit(0))));
    const w = x => (x ? "last beat" : "keep going");
    $("cmpout").textContent = `Original says ${w(slow)}. Replacement says ${w(fast)}. ${slow === fast ? "They agree." : "They disagree!"}`;
  }
  $("rem").oninput = compare; compare();

  /* ---------- layout lens ---------- */
  const die = $("die"), lens = $("lens"), Z = 3.2;
  function look(e) {
    const r = die.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) { lens.hidden = true; return; }
    if (!lens.dataset.on) { lens.style.backgroundImage = "url(img/die.webp)"; lens.dataset.on = 1; }
    lens.hidden = false;
    lens.style.left = x + "px"; lens.style.top = y + "px";
    lens.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
    lens.style.backgroundPosition = `${lens.clientWidth / 2 - x * Z}px ${lens.clientHeight / 2 - y * Z}px`;
  }
  die.addEventListener("pointermove", look); die.addEventListener("pointerdown", look);
  die.addEventListener("pointerleave", () => (lens.hidden = true));

  /* ---------- phone menu ---------- */
  const menu = $("menu");
  menu.addEventListener("click", e => { if (e.target.closest("a")) menu.open = false; });
  document.addEventListener("click", e => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });

  // Everything above ran, so the "haven't loaded" message can go.
  $("fallback").hidden = true;
})();
