#!/usr/bin/env node
// Builds map.html: the second brain drawn as a graph, plus a list view.
// Node built-ins only. Run from anywhere: node <brain folder>/scripts/build-map.mjs
// Only each note's name, description and links reach the page; bodies never do.
// The page title is the first "# " heading of the brain's README.md.

import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = ["me", "shared"];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (entry.endsWith(".md") && entry.toLowerCase() !== "readme.md") out.push(p);
  }
  return out;
}

function parseNote(file) {
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const kv = line.match(/^(\w+):\s*(.*)$/);
      if (kv) meta[kv[1]] = kv[2].trim();
    }
  }
  const body = m ? m[2] : text;
  const fm = (meta.links || "")
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const inline = [...body.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map((x) => x[1].trim());
  const rel = relative(root, file).replace(/\\/g, "/");
  return {
    id: meta.name || basename(file, ".md"),
    name: meta.name || basename(file, ".md"),
    description: meta.description || "",
    folder: dirname(rel),
    file: rel,
    targets: [...new Set([...fm, ...inline])],
  };
}

const files = SOURCES.flatMap((s) => {
  try { return walk(join(root, s)); } catch { return []; }
}).sort();
const notes = files.map(parseNote);

const problems = [];
const byId = new Map();
for (const n of notes) {
  if (byId.has(n.id)) problems.push(`duplicate name "${n.id}" in ${n.file} and ${byId.get(n.id).file}`);
  byId.set(n.id, n);
  if (basename(n.file, ".md") !== n.id) problems.push(`${n.file}: name "${n.id}" differs from file name`);
  if (!n.description) problems.push(`${n.file}: no description`);
}

const links = [];
for (const n of notes) {
  n.out = [];
  n.dangling = [];
  for (const t of n.targets) {
    if (byId.has(t) && t !== n.id) { links.push([n.id, t]); n.out.push(t); }
    else if (!byId.has(t)) { n.dangling.push(t); problems.push(`${n.file}: link to missing note "${t}"`); }
  }
}
for (const n of notes) n.in = links.filter(([, t]) => t === n.id).map(([s]) => s);

// Undirected edges for drawing; "both" when the link runs each way.
const edgeMap = new Map();
for (const [s, t] of links) {
  const k = [s, t].sort().join("\u0000");
  const e = edgeMap.get(k) || { a: [s, t].sort()[0], b: [s, t].sort()[1], dirs: new Set() };
  e.dirs.add(s);
  edgeMap.set(k, e);
}
const edges = [...edgeMap.values()];

// Deterministic force layout.
const W = 760, H = 520, PAD = 70;
const folders = [...new Set(notes.map((n) => n.folder))].sort();
const pos = new Map();
notes.forEach((n, i) => {
  const fi = folders.indexOf(n.folder);
  const a = (fi / folders.length) * Math.PI * 2 + i * 0.7;
  pos.set(n.id, { x: W / 2 + Math.cos(a) * 160 + (i % 3) * 7, y: H / 2 + Math.sin(a) * 120 + (i % 5) * 5, vx: 0, vy: 0 });
});
const centers = new Map(folders.map((f, i) => {
  const a = (i / folders.length) * Math.PI * 2 - Math.PI / 2;
  return [f, { x: W / 2 + Math.cos(a) * 150, y: H / 2 + Math.sin(a) * 110 }];
}));
for (let step = 0; step < 600; step++) {
  const cool = 1 - step / 600;
  const ps = notes.map((n) => pos.get(n.id));
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    let dx = ps[i].x - ps[j].x, dy = ps[i].y - ps[j].y;
    const d2 = Math.max(dx * dx + dy * dy, 100), d = Math.sqrt(d2), f = 9000 / d2;
    dx /= d; dy /= d;
    ps[i].vx += dx * f; ps[i].vy += dy * f; ps[j].vx -= dx * f; ps[j].vy -= dy * f;
  }
  for (const e of edges) {
    const p = pos.get(e.a), q = pos.get(e.b);
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.max(Math.hypot(dx, dy), 1), f = (d - 150) * 0.02;
    p.vx += (dx / d) * f; p.vy += (dy / d) * f; q.vx -= (dx / d) * f; q.vy -= (dy / d) * f;
  }
  for (const n of notes) {
    const p = pos.get(n.id), c = centers.get(n.folder);
    p.vx += (c.x - p.x) * 0.01; p.vy += (c.y - p.y) * 0.01;
    p.x += Math.max(-20, Math.min(20, p.vx * cool)); p.y += Math.max(-20, Math.min(20, p.vy * cool));
    p.vx *= 0.6; p.vy *= 0.6;
  }
}
// Fit into the view box.
const xs = notes.map((n) => pos.get(n.id).x), ys = notes.map((n) => pos.get(n.id).y);
const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
// One scale for both axes, capped so a small brain is not stretched, and centred.
const s = Math.min((W - 2 * PAD) / Math.max(x1 - x0, 1), (H - 2 * PAD) / Math.max(y1 - y0, 1), 1.6);
for (const n of notes) {
  const p = pos.get(n.id);
  n.x = Math.round(W / 2 + (p.x - (x0 + x1) / 2) * s);
  n.y = Math.round(H / 2 + (p.y - (y0 + y1) / 2) * s);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// "me" reads as "Me", "shared/ideas" as "Ideas".
const label = (f) => { const last = f.split("/").pop(); return last.charAt(0).toUpperCase() + last.slice(1).replace(/-/g, " "); };
const fclass = (f) => "f" + (folders.indexOf(f) % 6);
let title = "Second Brain";
try {
  const h = readFileSync(join(root, "README.md"), "utf8").match(/^#\s+(.+)$/m);
  if (h) title = h[1].trim();
} catch { /* no README: keep the default title */ }

const edgeSvg = edges.map((e) => {
  const p = byId.get(e.a), q = byId.get(e.b);
  return `<line class="edge" data-a="${esc(e.a)}" data-b="${esc(e.b)}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
}).join("\n");
const nodeSvg = notes.map((n) => {
  const r = 9 + Math.min(n.out.length + n.in.length, 8) * 1.5;
  const anchor = n.x > W - 160 ? "end" : n.x < 160 ? "start" : "middle";
  const tx = anchor === "end" ? n.x + r : anchor === "start" ? n.x - r : n.x;
  return `<g class="node ${fclass(n.folder)}" data-id="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.name)}, ${esc(label(n.folder))}">
<circle cx="${n.x}" cy="${n.y}" r="${r}"/>
<text x="${tx}" y="${n.y + r + 16}" text-anchor="${anchor}">${esc(n.name)}</text></g>`;
}).join("\n");

const listHtml = folders.map((f) => {
  const items = notes.filter((n) => n.folder === f).map((n) =>
    `<li><button type="button" class="pick" data-id="${esc(n.id)}"><span class="nm">${esc(n.name)}</span><span class="ds">${esc(n.description)}</span></button></li>`).join("");
  return `<section class="group"><h3><span class="dot ${fclass(f)}" aria-hidden="true"></span>${esc(label(f))} <span class="muted">${esc(f)}/</span></h3><ul>${items}</ul></section>`;
}).join("");

const legend = folders.map((f) => `<li><span class="dot ${fclass(f)}" aria-hidden="true"></span>${esc(label(f))}</li>`).join("");

const data = notes.map((n) => ({ id: n.id, name: n.name, description: n.description, folder: label(n.folder), out: n.out, in: n.in, dangling: n.dangling }));
const dataJson = JSON.stringify(data).replace(/</g, "\\u003c");
const d = new Date();
const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="An interactive map of a personal knowledge base of linked notes. Notes appear as coloured circles joined by lines; pick one to read its name, short description and links, and step to linked notes. A list view groups the same notes by folder. Similar to a mind map or a note graph.">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f6f5f1,#141513);--panel:light-dark(#ffffff,#1d1f1c);--ink:light-dark(#1d1d1b,#ecebe6);
--muted:light-dark(#55534d,#b3b0a7);--line:light-dark(#c9c6bd,#3a3c37);--edge:light-dark(#9b978c,#6d6b64);--focus:light-dark(#1a56c4,#8ab4ff);
--c0:light-dark(#8a3d00,#f0a868);--c1:light-dark(#1d5e8c,#7cb8e8);--c2:light-dark(#2f6b2f,#8fcf8a);
--c3:light-dark(#7a2e6e,#e09ad4);--c4:light-dark(#5b4a00,#d9c46a);--c5:light-dark(#00666b,#6fd0d4);--hi:var(--ink)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:28px 20px 48px}
header h1{font-size:1.6rem;margin:0 0 4px;font-weight:650;letter-spacing:-.01em}
header p{margin:0;color:var(--muted)}
.legend{list-style:none;display:flex;gap:18px;padding:0;margin:14px 0 0;flex-wrap:wrap;color:var(--muted);font-size:.92rem}
.legend li{display:flex;align-items:center;gap:7px}
.dot{display:inline-block;width:11px;height:11px;border-radius:50%}
.dot.f0{background:var(--c0)}.dot.f1{background:var(--c1)}.dot.f2{background:var(--c2)}.dot.f3{background:var(--c3)}.dot.f4{background:var(--c4)}.dot.f5{background:var(--c5)}
.main{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:20px;margin-top:20px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px}
.map{padding:6px}
svg{display:block;width:100%;height:auto}
.edge{stroke:var(--edge);stroke-width:1.4;transition:opacity .15s}
.node{cursor:pointer;outline:none}
.node circle{fill:var(--muted);stroke:var(--panel);stroke-width:2.5}
.dot{background:var(--muted)}
.node.f0 circle{fill:var(--c0)}.node.f1 circle{fill:var(--c1)}.node.f2 circle{fill:var(--c2)}.node.f3 circle{fill:var(--c3)}.node.f4 circle{fill:var(--c4)}.node.f5 circle{fill:var(--c5)}
.node text{fill:var(--ink);font-size:14px;paint-order:stroke;stroke:var(--panel);stroke-width:4px;stroke-linejoin:round}
.node:focus-visible circle{stroke:var(--focus);stroke-width:4}
.node.sel circle{stroke:var(--hi);stroke-width:3.5}
.node.sel text{font-weight:650}
svg.has-sel .node:not(.sel):not(.near) circle{opacity:.35}
svg.has-sel .node:not(.sel):not(.near) text{opacity:.75}
svg.has-sel .edge{opacity:.25}
svg.has-sel .edge.near{opacity:1;stroke:var(--ink);stroke-width:2}
.detail{padding:18px 18px 20px;align-self:start;position:sticky;top:16px}
.detail h2{margin:0 0 2px;font-size:1.25rem}
.detail .tag{color:var(--muted);font-size:.9rem;margin:0 0 10px}
.detail p.desc{margin:0 0 14px}
.detail h3{font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:14px 0 6px}
.detail ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}
.muted{color:var(--muted);font-weight:400}
button{font:inherit;color:inherit}
.chip{background:transparent;border:1px solid var(--line);border-radius:999px;padding:6px 12px;min-height:36px;cursor:pointer}
.chip:hover{border-color:var(--ink)}
.missing{border-style:dashed;color:var(--muted);cursor:default}
button:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.list{margin-top:28px;padding:18px 20px}
.list h2{margin:0 0 4px;font-size:1.2rem}
.groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px 24px}
.group h3{font-size:1rem;margin:14px 0 6px;display:flex;align-items:center;gap:8px}
.group ul{list-style:none;margin:0;padding:0}
.pick{display:block;width:100%;text-align:left;background:transparent;border:0;border-radius:8px;padding:8px 10px;cursor:pointer;min-height:48px}
.pick:hover,.pick[aria-current="true"]{background:color-mix(in srgb,var(--ink) 8%,transparent)}
.pick .nm{display:block;font-weight:600}
.pick .ds{display:block;color:var(--muted);font-size:.92rem}
footer{margin-top:20px;color:var(--muted);font-size:.85rem}
@media (max-width:820px){.main{grid-template-columns:1fr}.detail{position:static}}
@media (max-width:560px){.node text{font-size:24px;stroke-width:6px}.node circle{stroke-width:4}}
@media (prefers-reduced-motion:reduce){.edge{transition:none}}
</style>
</head>
<body>
<div class="wrap">
<header>
<h1>${esc(title)}</h1>
<p>${notes.length} notes, ${links.length} links. Pick a note on the map or in the list.</p>
<ul class="legend" aria-label="Folders">${legend}</ul>
</header>
<div class="main">
<div class="card map">
<svg id="graph" viewBox="0 0 ${W} ${H}" role="group" aria-label="Map of notes. The list below has the same notes.">
${edgeSvg}
${nodeSvg}
</svg>
</div>
<aside class="card detail" id="detail" aria-live="polite">
<h2>No note picked</h2>
<p class="desc muted">Click a circle, or press Tab to reach one and Enter to open it.</p>
</aside>
</div>
<section class="card list" aria-labelledby="list-h">
<h2 id="list-h">All notes by folder</h2>
<div class="groups">${listHtml}</div>
</section>
<footer>Built ${stamp}. Shows names and descriptions only, never note bodies.</footer>
</div>
<script type="application/json" id="notes">${dataJson}</script>
<script>
(function(){
var notes=JSON.parse(document.getElementById("notes").textContent);
var byId={};notes.forEach(function(n){byId[n.id]=n;});
var svg=document.getElementById("graph"),detail=document.getElementById("detail");
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function chips(title,ids,missing){
  var frag=document.createDocumentFragment();if(!ids.length&&!(missing&&missing.length))return frag;
  frag.appendChild(el("h3",null,title));var ul=el("ul");
  ids.forEach(function(id){var li=el("li"),b=el("button","chip",byId[id].name);b.type="button";
    b.addEventListener("click",function(){select(id,true);});li.appendChild(b);ul.appendChild(li);});
  (missing||[]).forEach(function(id){var li=el("li"),s=el("span","chip missing",id+" (not written yet)");li.appendChild(s);ul.appendChild(li);});
  frag.appendChild(ul);return frag;}
function select(id,moveFocus){
  var n=byId[id];if(!n)return;
  var near={};near[id]=1;n.out.concat(n.in).forEach(function(x){near[x]=1;});
  svg.classList.add("has-sel");
  svg.querySelectorAll(".node").forEach(function(g){var k=g.getAttribute("data-id");g.classList.toggle("sel",k===id);g.classList.toggle("near",!!near[k]&&k!==id);g.setAttribute("aria-pressed",k===id?"true":"false");});
  svg.querySelectorAll(".edge").forEach(function(l){l.classList.toggle("near",l.getAttribute("data-a")===id||l.getAttribute("data-b")===id);});
  document.querySelectorAll(".pick").forEach(function(b){b.setAttribute("aria-current",b.getAttribute("data-id")===id?"true":"false");});
  detail.textContent="";
  var h=el("h2",null,n.name);h.tabIndex=-1;detail.appendChild(h);
  detail.appendChild(el("p","tag",n.folder));
  detail.appendChild(el("p","desc",n.description||"No description."));
  var outs=n.out.filter(function(x){return n.in.indexOf(x)<0;}),both=n.out.filter(function(x){return n.in.indexOf(x)>=0;}),ins=n.in.filter(function(x){return n.out.indexOf(x)<0;});
  detail.appendChild(chips("Linked both ways",both));
  detail.appendChild(chips("Links to",outs,n.dangling));
  detail.appendChild(chips("Linked from",ins));
  if(moveFocus)h.focus();
}
svg.querySelectorAll(".node").forEach(function(g){
  g.addEventListener("click",function(){select(g.getAttribute("data-id"),false);});
  g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();select(g.getAttribute("data-id"),true);}});
});
document.querySelectorAll(".pick").forEach(function(b){b.addEventListener("click",function(){select(b.getAttribute("data-id"),true);});});
})();
</script>
</body>
</html>
`;

writeFileSync(join(root, "map.html"), html);
console.log(`map.html: ${notes.length} notes, ${links.length} links (${edges.length} edges drawn)`);
if (problems.length) { console.log("Problems:"); for (const p of problems) console.log("  " + p); }
