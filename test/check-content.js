// Checks content.js for mistakes before publishing: node test/check-content.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const S = require("../content.js"), bad = [], warn = [];
const demos = [...fs.readdirSync(path.join(root, "js")).filter(f => /demos?\.js$/.test(f)).map(f => "js/" + f).map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n").matchAll(/^  (\w+): \{$/gm)].map(m => m[1]);
const page = fs.readFileSync(path.join(root, "index.html"), "utf8");
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const anchors = new Set([...page.matchAll(/id="([^"]+)"/g)].map(m => m[1]).concat(S.projects.filter(p => p.feature).map(p => slug(p.name))));
const need = (o, keys, where) => keys.forEach(k => { if (!o[k] || !String(o[k]).trim()) bad.push(`${where}: "${k}" is missing`); });
const link = (l, where) => {
  if (!Array.isArray(l) || l.length !== 2 || !l[0]) return bad.push(`${where}: a link must be ["label", "address"]`);
  if (l[1][0] === "#") { if (!anchors.has(l[1].slice(1))) bad.push(`${where}: nothing on the page is called ${l[1]}`); }
  else if (!/^https:\/\/[^\s]+\.[^\s]+/.test(l[1])) bad.push(`${where}: "${l[1]}" is not an https address`);
};
S.papers.forEach((p, i) => { const w = `Paper ${i + 1}`; need(p, ["when", "title", "summary"], w); (p.links || []).forEach(l => link(l, w)); });
S.positions.forEach((p, i) => need(p, ["when", "title", "text"], `Position ${i + 1}`));
S.questions.forEach((q, i) => { need(q, ["ask", "text"], `Question ${i + 1}`); if (q.link) link(q.link, `Question ${i + 1}`); });
S.writing.forEach((w, i) => { need(w, ["title", "about", "url"], `Writing ${i + 1}`); link([w.title, w.url || ""], `Writing ${i + 1}`); });
const seen = new Set();
S.projects.forEach((p, i) => {
  const w = p.name || `Project ${i + 1}`;
  need(p, ["name"], w);
  if (seen.has(slug(w))) bad.push(`${w}: listed twice`); seen.add(slug(w));
  if (p.link) link(p.link, w);
  if (!p.did && !p.feature && !p.list) bad.push(`${w}: needs did, feature or list, or it won't appear`);
  if (p.did) { need(p, ["say"], w); Object.keys(p.did).forEach(k => { if (!S.skills[k]) bad.push(`${w}: "${k}" is not one of the skills`); }); if (!Object.keys(p.did).length) bad.push(`${w}: did is empty`); }
  if (p.feature) {
    need(p.feature, ["title"], w);
    if (!Array.isArray(p.feature.text)) bad.push(`${w}: feature.text must be a list of paragraphs`);
    if (p.feature.demo && !demos.includes(p.feature.demo)) bad.push(`${w}: there is no demo called "${p.feature.demo}"`);
    if (p.feature.image) {
      need(p.feature, ["alt"], w);
      const f = path.join(root, p.feature.image);
      if (!fs.existsSync(f)) bad.push(`${w}: ${p.feature.image} does not exist`);
      else if (fs.statSync(f).size > 500000) warn.push(`${w}: ${p.feature.image} is over 500 KB`);
    }
  }
});
const cols = S.projects.filter(p => p.did).length;
if (cols > 14) warn.push(`The crossbar has ${cols} projects. Past 14 it gets cramped on phones, so drop "did" from an older one.`);
if (/\b(TODO|TBD|lorem|Paper title)\b/i.test(JSON.stringify(S))) bad.push("Placeholder text is still in content.js");
warn.forEach(m => console.log("Note: " + m));
bad.forEach(m => console.log("Fix: " + m));
console.log(bad.length ? `${bad.length} to fix` : `Content is fine: ${S.papers.length} papers, ${S.projects.length} projects`);
process.exit(bad.length ? 1 : 0);
