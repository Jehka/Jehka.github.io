// Builds the changing parts of the page from content.js. All text is escaped.
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const a = l => `<a href="${esc(l[1])}">${esc(l[0])}</a>`;
  const put = (id, html) => (document.getElementById(id).innerHTML = html);
  const entry = (when, body) => `<article class="entry"><p class="when">${esc(when)}</p><div>${body}</div></article>`;
  window.Site = { esc, slug };

  put("papers", SITE.papers.map(p => entry(p.when,
    `<h3>${esc(p.title)}</h3>` + (p.authors ? `<p class="by">${esc(p.authors)}</p>` : "") + (p.venue ? `<p class="by">${esc(p.venue)}</p>` : "") +
    `<p>${esc(p.summary)}</p>` + (p.links && p.links.length ? `<p class="links">${p.links.map(a).join("")}</p>` : ""))).join(""));
  put("positions", SITE.positions.map(p => entry(p.when, `<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>`)).join("") + entry("Interests", `<p>${esc(SITE.interests)}</p>`));
  put("asks", SITE.questions.map(q => `<div class="q"><h4>${esc(q.ask)}</h4><p>${esc(q.text)}${q.link ? " " + a(q.link) + "." : ""}</p></div>`).join(""));

  // Projects with a step follow the signal and lead the section. Then other demos, then photographs.
  const big = SITE.projects.filter(p => p.feature), D = window.Demos;
  let side = 0;
  const feature = p => {
    const f = p.feature, own = p.link && p.link[1][0] !== "#" ? `<p>${a(p.link)}</p>` : "";
    const words = `<div><h3>${esc(f.title)}</h3>${f.text.map(t => `<p>${esc(t)}</p>`).join("")}${own}</div>`;
    if (f.demo && D[f.demo].full) return `<article class="demo full" id="${slug(p.name)}">${words}${f.image ? `<img src="${esc(f.image)}" loading="lazy" alt="${esc(f.alt)}">` : ""}<div class="scope" data-demo="${f.demo}">${D[f.demo].html}</div></article>`;
    if (f.demo) return `<article class="demo" id="${slug(p.name)}">${words}<div class="scope" data-demo="${f.demo}">${D[f.demo].html}</div></article>`;
    if (f.image) return `<article class="wide${side++ % 2 ? " flip" : ""}" id="${slug(p.name)}"><img src="${esc(f.image)}" loading="lazy" alt="${esc(f.alt)}">${words}</article>`;
    return `<article class="plain" id="${slug(p.name)}">${words}</article>`;
  };
  const rank = p => (p.feature.step ? 0 : p.feature.demo ? 1 : 2), path = big.filter(p => p.feature.step);
  put("features", [...big].sort((x, y) => rank(x) - rank(y)).map(feature).join(""));
  put("path", path.map(p => `<li><a href="#${slug(p.name)}"><b>${esc(p.feature.step)}</b> <span>${esc(p.name)}</span></a></li>`).join(""));
  document.querySelectorAll("[data-demo]").forEach(el => D[el.dataset.demo].start(el));
  put("more", SITE.projects.filter(p => p.list).map(p => `<li>${p.link ? a([p.name, p.link[1]]) : `<b>${esc(p.name)}</b>`}<p>${esc(p.list)}</p></li>`).join(""));
  put("posts", SITE.writing.map(w => `<li>${a([w.title, w.url])}<span>${esc(w.about)}</span></li>`).join(""));
  put("background", SITE.background.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(""));
})();
