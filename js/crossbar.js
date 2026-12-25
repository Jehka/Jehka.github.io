// The skills-by-projects crossbar, drawn from content.js.
(function () {
  const { esc } = window.Site, SKILLS = SITE.skills, MADE = SITE.projects.filter(p => p.did);
  const box = document.getElementById("xbar"), $ = id => document.getElementById(id), rows = Object.keys(SKILLS);
  // Split a name over two lines at the space nearest its middle.
  const twoLines = s => {
    const at = [...s].map((ch, i) => (ch === " " ? i : -1)).filter(i => i > 0).sort((a, b) => Math.abs(a - s.length / 2) - Math.abs(b - s.length / 2))[0];
    return at ? [s.slice(0, at), s.slice(at + 1)] : [s];
  };
  let sel = { col: 0 }, width = 0;

  function draw() {
    const W = width, small = W < 760, n = MADE.length;
    const left = small ? 112 : 190, right = small ? 14 : 60, top = small ? 24 : 34, dy = small ? 36 : 40, gap = (W - left - right) / (small ? n - .5 : n - .35),
      longest = Math.max(...MADE.flatMap(m => twoLines(m.name)).map(t => t.length)), size = Math.min(16, (gap - 8) / (longest * .56)),
      turned = size < 12, foot = turned ? 18 + 7.4 * Math.max(...MADE.map(m => m.name.length)) : 62;
    const dx = gap, H = top + dy * (rows.length - 1) + foot + 22;
    const X = c => left + dx * (small ? .5 : .6) + c * dx, Y = r => top + r * dy, base = Y(rows.length - 1) + 22;
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Crossbar of skills and projects">`;
    rows.forEach((k, r) => (s += `<line class="net" x1="${left}" x2="${X(n - 1)}" y1="${Y(r)}" y2="${Y(r)}"/>`));
    MADE.forEach((m, c) => (s += `<line class="net" x1="${X(c)}" x2="${X(c)}" y1="${Y(0)}" y2="${base}"/>`));
    MADE.forEach((m, c) => rows.forEach((k, r) => {
      if (m.did[k] && (sel.col === c || sel.row === k)) s += `<path class="live" pathLength="1" d="M${left} ${Y(r)}H${X(c)}V${base}"/>`;
    }));
    MADE.forEach((m, c) => rows.forEach((k, r) => {
      if (!m.did[k]) return;
      const on = sel.col === c || sel.row === k, q = small ? 5 : 7;
      s += `<rect class="dot${on ? " on" : ""}" data-c="${c}" data-r="${k}" x="${X(c) - q}" y="${Y(r) - q}" width="${q * 2}" height="${q * 2}"><title>${m.name}, ${SKILLS[k].name}</title></rect>`;
    }));
    const port = (attrs, on, name, inner) => `<g class="port${on ? " on" : ""}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${name}" ${attrs}>${inner}</g>`;
    rows.forEach((k, r) => (s += port(`data-row="${k}"`, sel.row === k, SKILLS[k].name,
      `<rect x="0" y="${Y(r) - dy / 2}" width="${left}" height="${dy}" fill="transparent"/><text x="${left - 10}" y="${Y(r) + 5}" text-anchor="end" font-size="${small ? 13 : 18}" font-weight="500">${small && SKILLS[k].short || SKILLS[k].name}</text>`)));
    MADE.forEach((m, c) => {
      const label = turned
        ? `<text transform="translate(${X(c) + 4} ${base + 8}) rotate(-90)" text-anchor="end" font-size="13" font-weight="500">${m.name}</text>`
        : twoLines(m.name).map((t, i) => `<text x="${X(c)}" y="${base + 20 + i * 18}" text-anchor="middle" font-size="${size.toFixed(1)}" font-weight="500">${t}</text>`).join("");
      s += port(`data-col="${c}"`, sel.col === c, m.name, `<rect x="${X(c) - dx / 2}" y="${base}" width="${dx}" height="${foot}" fill="transparent"/>${label}`);
    });
    box.innerHTML = s + "</svg>";
  }

  function tell() {
    const list = [];
    if (sel.col !== undefined) {
      const m = MADE[sel.col];
      $("xname").textContent = m.name; $("xsay").textContent = m.say;
      $("xlink").innerHTML = m.link ? `<a href="${esc(m.link[1])}">${esc(m.link[0])}</a>` : "";
      rows.forEach(k => m.did[k] && list.push([SKILLS[k].name, m.did[k], k === sel.hit]));
    } else {
      $("xname").textContent = SKILLS[sel.row].name; $("xsay").textContent = SKILLS[sel.row].say; $("xlink").innerHTML = "";
      MADE.forEach(m => m.did[sel.row] && list.push([m.name, m.did[sel.row], false]));
    }
    $("xlist").innerHTML = list.map(([a, b, on]) => `<div${on ? ' class="on"' : ""}><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("");
  }
  function pick(t, refocus) {
    const p = t.closest("[data-row],[data-col],[data-c]");
    if (!p) return;
    const d = p.dataset;
    sel = d.row ? { row: d.row } : d.col ? { col: +d.col } : { col: +d.c, hit: d.r };
    draw(); tell();
    if (refocus) box.querySelector(d.row ? `[data-row="${d.row}"]` : `[data-col="${d.col}"]`).focus();
  }
  box.addEventListener("click", e => pick(e.target));
  box.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e.target, true); } });
  new ResizeObserver(() => { const w = Math.round(box.clientWidth); if (w && w !== width) { width = w; draw(); } }).observe(box);
  tell();
})();
