#!/usr/bin/env node
// Builds estate-map.html from registry.json: the keeper in the middle, every box around it coloured by state,
// a panel per box and its toolbelt by name. One self-contained page, no network calls. Current state only.
// Node built-ins only. Run from anywhere: node <estate folder>/scripts/build-estate-map.mjs
// The registry is checked first, so a broken entry fails loudly instead of drawing a wrong map.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const regPath = join(root, "registry.json");
const outPath = join(root, "estate-map.html");

let reg;
try { reg = JSON.parse(readFileSync(regPath, "utf8")); }
catch (e) { console.error(`Cannot read ${regPath}: ${e.message}`); process.exit(1); }

const STATES = ["live", "shelf", "retired"];
const STATE_WORD = { live: "Live", shelf: "On the shelf", retired: "Retired" };
const errors = [];
const boxes = Array.isArray(reg.boxes) ? reg.boxes : (errors.push("registry needs a boxes array"), []);
const byId = new Map();
const strList = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");

for (const b of boxes) {
  if (!b || !b.id || !b.name) { errors.push(`box without id or name: ${JSON.stringify(b).slice(0, 80)}`); continue; }
  if (!/^[a-z0-9-]+$/.test(b.id)) errors.push(`${b.id}: ids are lowercase letters, digits and hyphens`);
  if (byId.has(b.id)) errors.push(`duplicate box id: ${b.id}`);
  byId.set(b.id, b);
  if (!STATES.includes(b.state)) errors.push(`${b.id}: state must be live, shelf or retired, not "${b.state}"`);
  if (b.talksTo !== undefined && !strList(b.talksTo)) errors.push(`${b.id}: talksTo must be a list of box ids`);
  const t = b.tools || {};
  for (const k of ["ready", "unlockFirst", "gaps"]) if (t[k] !== undefined && !strList(t[k])) errors.push(`${b.id}: tools.${k} must be a list of names`);
}
for (const b of byId.values()) for (const to of b.talksTo || []) {
  if (!byId.has(to)) errors.push(`${b.id}: talksTo names unknown box "${to}"`);
  if (to === b.id) errors.push(`${b.id}: talksTo names itself`);
}
const keeper = byId.get(reg.keeper);
if (!keeper) errors.push(`keeper "${reg.keeper}" is not a box id`);
else if (keeper.state === "retired") errors.push("the keeper cannot be retired");
// Visible text uses commas, colons or hyphens, never em or en dashes.
(function scan(v, where) {
  if (typeof v === "string") { if (/[\u2013\u2014]/.test(v)) errors.push(`${where}: has an em or en dash; use a comma, colon or hyphen`); }
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) scan(x, `${where}.${k}`);
})(reg, "registry");
if (errors.length) {
  console.error("registry.json has problems, so the map was not rebuilt:\n- " + errors.join("\n- "));
  process.exit(1);
}

// Layout: keeper in the middle, live and shelf boxes on a ring, retired boxes on a strip along the bottom.
const W = 800, H = 560, CX = W / 2, CY = 250;
const ring = boxes.filter((b) => b !== keeper && b.state !== "retired");
const retired = boxes.filter((b) => b.state === "retired");
const pos = new Map([[keeper.id, { x: CX, y: CY, r: 40 }]]);
ring.forEach((b, i) => {
  const a = (i / Math.max(ring.length, 1)) * Math.PI * 2 - Math.PI / 2;
  pos.set(b.id, { x: Math.round(CX + Math.cos(a) * 270), y: Math.round(CY + Math.sin(a) * 170), r: 26 });
});
retired.forEach((b, i) => {
  pos.set(b.id, { x: Math.round(W / 2 + (i - (retired.length - 1) / 2) * 150), y: H - 50, r: 18 });
});

// Lines between boxes that talk today. Retired boxes keep no live lines.
const edges = new Map();
for (const b of boxes) for (const to of b.talksTo || []) {
  const o = byId.get(to);
  if (b.state === "retired" || o.state === "retired") continue;
  const [a, c] = [b.id, to].sort();
  const k = a + " " + c;
  const e = edges.get(k) || { a, b: c, dirs: new Set() };
  e.dirs.add(b.id);
  edges.set(k, e);
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const title = reg.title || "Estate map";

const edgeSvg = [...edges.values()].map((e) => {
  const p = pos.get(e.a), q = pos.get(e.b);
  // Lines that skip the keeper bend aside, so they never hide behind it.
  const bend = e.a === keeper.id || e.b === keeper.id ? 0 : 0.3;
  const cx = Math.round((p.x + q.x) / 2 - (q.y - p.y) * bend), cy = Math.round((p.y + q.y) / 2 + (q.x - p.x) * bend);
  return `<path class="edge${e.dirs.size === 2 ? " both" : ""}" data-a="${esc(e.a)}" data-b="${esc(e.b)}" d="M${p.x} ${p.y} Q${cx} ${cy} ${q.x} ${q.y}"/>`;
}).join("\n");
const nodeSvg = boxes.map((b) => {
  const p = pos.get(b.id);
  const hub = b === keeper ? " hub" : "";
  return `<g class="node s-${b.state}${hub}" data-id="${esc(b.id)}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(b.name)}, ${esc(b === keeper ? "keeper, " : "")}${esc(STATE_WORD[b.state])}">
<circle cx="${p.x}" cy="${p.y}" r="${p.r}"/>
<text x="${p.x}" y="${p.y + p.r + 18}" text-anchor="middle">${esc(b.name)}</text></g>`;
}).join("\n");
const stripSvg = retired.length
  ? `<line class="strip" x1="40" y1="${H - 100}" x2="${W - 40}" y2="${H - 100}"/><text class="strip-label" x="40" y="${H - 108}">Retired, records kept</text>`
  : "";

const belt = (label, items) => items && items.length
  ? `<h4>${label}</h4><ul class="tools">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
const cards = [keeper, ...ring, ...retired].map((b) => {
  const t = b.tools || {};
  const tools = belt("Ready", t.ready) + belt("Unlock first", t.unlockFirst) + belt("Gaps", t.gaps);
  return `<li class="box-card"><button type="button" class="pick" data-id="${esc(b.id)}"><span class="badge s-${b.state}" aria-hidden="true"></span><span class="nm">${esc(b.name)}</span><span class="st">${esc(b === keeper ? "Keeper, " + STATE_WORD[b.state].toLowerCase() : STATE_WORD[b.state])}</span></button>
<p class="ps">${esc(b.purpose || "")}</p>${tools || '<p class="muted">No toolbelt listed.</p>'}</li>`;
}).join("\n");

const count = (s) => boxes.filter((b) => b.state === s).length;
const sum = STATES.filter((s) => count(s)).map((s) => `${count(s)} ${STATE_WORD[s].toLowerCase()}`).join(", ");
const data = boxes.map((b) => ({
  id: b.id, name: b.name, folder: b.folder || "", purpose: b.purpose || "", state: b.state, keeper: b === keeper,
  talksTo: b.talksTo || [], heardFrom: boxes.filter((o) => (o.talksTo || []).includes(b.id)).map((o) => o.id),
  tools: { ready: (b.tools || {}).ready || [], unlockFirst: (b.tools || {}).unlockFirst || [], gaps: (b.tools || {}).gaps || [] },
}));
const json = JSON.stringify({ boxes: data, words: STATE_WORD }).replace(/</g, "\\u003c");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
:root{color-scheme:light dark;--bg:light-dark(#f6f5f1,#141513);--panel:light-dark(#ffffff,#1d1f1c);--ink:light-dark(#1d1d1b,#ecebe6);
--muted:light-dark(#55534d,#b3b0a7);--line:light-dark(#c9c6bd,#3a3c37);--edge:light-dark(#8f8b80,#77756e);--focus:light-dark(#1a56c4,#8ab4ff);
--live:light-dark(#2f6b2f,#8fcf8a);--shelf:light-dark(#8a5a00,#e8b44a);--retired:light-dark(#6b6862,#8f8c85);--hub:light-dark(#1d5e8c,#7cb8e8)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:28px 20px 48px}
header{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-start;justify-content:space-between}
h1{font-size:1.6rem;margin:0 0 4px;font-weight:650;letter-spacing:-.01em}
header p{margin:0;color:var(--muted)}
.legend{list-style:none;display:flex;gap:18px;padding:0;margin:12px 0 0;flex-wrap:wrap;color:var(--muted);font-size:.92rem}
.legend li{display:flex;align-items:center;gap:7px}
.badge{display:inline-block;width:12px;height:12px;border-radius:50%;flex:none}
.badge.s-live{background:var(--live)}.badge.s-shelf{border:3px solid var(--shelf)}.badge.s-retired{border:2px dashed var(--retired)}.badge.hub{background:var(--hub)}
button{font:inherit;color:inherit}
.theme{background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:8px 16px;min-height:44px;cursor:pointer}
button:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.main{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:20px;margin-top:20px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px}
.map{padding:6px}
svg{display:block;width:100%;height:auto}
.edge{stroke:var(--edge);stroke-width:1.4;fill:none}.edge.both{stroke-width:2.6}
.strip{stroke:var(--line);stroke-dasharray:4 6}.strip-label{fill:var(--muted);font-size:13px}
.node{cursor:pointer;outline:none}
.node circle{stroke-width:3}
.node.s-live circle{fill:var(--live);stroke:var(--panel)}
.node.s-shelf circle{fill:var(--panel);stroke:var(--shelf);stroke-width:5}
.node.s-retired circle{fill:var(--panel);stroke:var(--retired);stroke-dasharray:5 4}
.node.hub circle{fill:var(--hub);stroke:var(--panel)}
.node text{fill:var(--ink);font-size:15px;paint-order:stroke;stroke:var(--panel);stroke-width:4px;stroke-linejoin:round}
.node.hub text{font-weight:650}
.node:focus-visible circle{stroke:var(--focus);stroke-width:5}
.node.sel circle{stroke:var(--ink);stroke-width:4}
.node.sel text{font-weight:650}
svg.has-sel .node:not(.sel):not(.near) circle{opacity:.35}
svg.has-sel .edge{opacity:.2}
svg.has-sel .edge.near{opacity:1;stroke:var(--ink)}
.detail{padding:18px 18px 20px;align-self:start;position:sticky;top:16px}
.detail h2{margin:0 0 2px;font-size:1.25rem}
.detail .tag{color:var(--muted);font-size:.92rem;margin:0 0 10px}
.detail h3{font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:14px 0 6px}
.detail ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}
.detail code{font-size:.9rem}
.chip{background:transparent;border:1px solid var(--line);border-radius:999px;padding:6px 12px;min-height:36px;cursor:pointer}
.chip:hover{border-color:var(--ink)}
.tool{border:1px solid var(--line);border-radius:6px;padding:3px 9px;font-size:.92rem}
.muted{color:var(--muted)}
.list{margin-top:28px;padding:18px 20px}
.list h2{margin:0 0 10px;font-size:1.2rem}
.boxes{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
.box-card{border:1px solid var(--line);border-radius:10px;padding:6px 12px 12px}
.pick{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;width:100%;text-align:left;background:transparent;border:0;border-radius:8px;padding:8px 4px;cursor:pointer;min-height:48px}
.pick:hover,.pick[aria-current="true"]{background:color-mix(in srgb,var(--ink) 8%,transparent)}
.pick .nm{font-weight:650}.pick .st{color:var(--muted);font-size:.9rem;flex-basis:100%;padding-left:20px}
.ps{margin:2px 4px 6px;font-size:.95rem}
.box-card h4{font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:10px 4px 4px}
.tools{margin:0;padding:0 4px 0 22px;font-size:.95rem}
footer{margin-top:20px;color:var(--muted);font-size:.85rem}
@media (max-width:860px){.main{grid-template-columns:1fr}.detail{position:static}}
@media (max-width:560px){.node text{font-size:26px;stroke-width:6px}}
</style>
</head>
<body>
<div class="wrap">
<header>
<div>
<h1>${esc(title)}</h1>
<p>${boxes.length} boxes around ${esc(keeper.name)}: ${esc(sum)}.${reg.updated ? " Updated " + esc(reg.updated) + "." : ""}</p>
<ul class="legend" aria-label="Key">
<li><span class="badge hub" aria-hidden="true"></span>Keeper</li>
<li><span class="badge s-live" aria-hidden="true"></span>Live</li>
<li><span class="badge s-shelf" aria-hidden="true"></span>On the shelf</li>
<li><span class="badge s-retired" aria-hidden="true"></span>Retired</li>
<li>Thick line: both talk to each other</li>
</ul>
</div>
<button type="button" class="theme" id="theme" aria-label="Colour theme: follows the device. Change it">Theme: auto</button>
</header>
<main class="main">
<div class="card map">
<svg id="graph" viewBox="0 0 ${W} ${H}" role="group" aria-label="Map of boxes around the keeper. The list below has the same boxes.">
${stripSvg}
${edgeSvg}
${nodeSvg}
</svg>
</div>
<aside class="card detail" id="detail" aria-live="polite">
<h2>No box picked</h2>
<p class="muted">Click a circle, or press Tab to reach one and Enter to open it.</p>
</aside>
</main>
<section class="card list" aria-labelledby="list-h">
<h2 id="list-h">Boxes and their toolbelts</h2>
<ul class="boxes">${cards}</ul>
</section>
<footer>Built from registry.json. Shows the estate as it stands now.</footer>
</div>
<script type="application/json" id="registry">${json}</script>
<script>
(function(){
var reg=JSON.parse(document.getElementById("registry").textContent),byId={};
reg.boxes.forEach(function(b){byId[b.id]=b;});
var svg=document.getElementById("graph"),detail=document.getElementById("detail");
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function section(title,ids){
  var f=document.createDocumentFragment();if(!ids.length)return f;
  f.appendChild(el("h3",null,title));var ul=el("ul");
  ids.forEach(function(id){var li=el("li"),b=el("button","chip",byId[id].name);b.type="button";
    b.addEventListener("click",function(){select(id,true);});li.appendChild(b);ul.appendChild(li);});
  f.appendChild(ul);return f;}
function tools(title,names){
  var f=document.createDocumentFragment();if(!names.length)return f;
  f.appendChild(el("h3",null,title));var ul=el("ul");
  names.forEach(function(n){var li=el("li","tool",n);ul.appendChild(li);});
  f.appendChild(ul);return f;}
function select(id,moveFocus){
  var b=byId[id];if(!b)return;
  var near={};b.talksTo.concat(b.heardFrom).forEach(function(x){near[x]=1;});
  svg.classList.add("has-sel");
  svg.querySelectorAll(".node").forEach(function(g){var k=g.getAttribute("data-id");g.classList.toggle("sel",k===id);g.classList.toggle("near",!!near[k]);g.setAttribute("aria-pressed",k===id?"true":"false");});
  svg.querySelectorAll(".edge").forEach(function(l){l.classList.toggle("near",l.getAttribute("data-a")===id||l.getAttribute("data-b")===id);});
  document.querySelectorAll(".pick").forEach(function(p){p.setAttribute("aria-current",p.getAttribute("data-id")===id?"true":"false");});
  detail.textContent="";
  var h=el("h2",null,b.name);h.tabIndex=-1;detail.appendChild(h);
  detail.appendChild(el("p","tag",(b.keeper?"Keeper, ":"")+reg.words[b.state]));
  detail.appendChild(el("p",null,b.purpose||"No purpose written yet."));
  if(b.folder){var p=el("p","muted","Folder: ");p.appendChild(el("code",null,b.folder));detail.appendChild(p);}
  detail.appendChild(section("Talks to",b.talksTo));
  detail.appendChild(section("Hears from",b.heardFrom.filter(function(x){return b.talksTo.indexOf(x)<0;})));
  detail.appendChild(tools("Ready",b.tools.ready));
  detail.appendChild(tools("Unlock first",b.tools.unlockFirst));
  detail.appendChild(tools("Gaps",b.tools.gaps));
  if(moveFocus)h.focus();
}
svg.querySelectorAll(".node").forEach(function(g){
  g.addEventListener("click",function(){select(g.getAttribute("data-id"),false);});
  g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();select(g.getAttribute("data-id"),true);}});
});
document.querySelectorAll(".pick").forEach(function(p){p.addEventListener("click",function(){select(p.getAttribute("data-id"),true);});});
var modes=["auto","light","dark"],btn=document.getElementById("theme"),mode="auto";
try{mode=localStorage.getItem("estate-map-theme")||"auto";}catch(e){}
function apply(){if(mode==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",mode);
  btn.textContent="Theme: "+mode;btn.setAttribute("aria-label","Colour theme: "+(mode==="auto"?"follows the device":mode)+". Change it");}
btn.addEventListener("click",function(){mode=modes[(modes.indexOf(mode)+1)%3];try{localStorage.setItem("estate-map-theme",mode);}catch(e){}apply();});
apply();
})();
</script>
</body>
</html>
`;

writeFileSync(outPath, html);
console.log(`estate-map.html: ${boxes.length} boxes (${sum}), ${edges.size} lines`);
