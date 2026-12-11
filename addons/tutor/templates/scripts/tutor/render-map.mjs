#!/usr/bin/env node
// Renders topics/<slug>/map.md into map.html: a page they can open to see the subject as a graph, coloured by status.
// Usage: node scripts/tutor/render-map.mjs topics/<slug>
// Reads only the map table (| id | Idea | Needs | Status | Last seen | Review due |) and the summary lines above it.
// The page is self-contained: the graph is drawn here as SVG, so map.html runs no scripts and loads nothing.
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2]
if (!dir) { console.error('usage: node render-map.mjs topics/<slug>'); process.exit(2) }
const mdPath = path.join(dir, 'map.md')
if (!fs.existsSync(mdPath)) { console.error(`no map.md in ${dir}`); process.exit(2) }
const md = fs.readFileSync(mdPath, 'utf8')

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const STATUS = ['new', 'taught', 'shaky', 'known', 'mastered']
const title = (md.match(/^#\s+(.+)$/m) || [, path.basename(dir)])[1].trim()
const summary = md.split('\n').filter((l) => /^(Where you are|Next up|Reviews due)/i.test(l.trim())).join(' ')

const ideas = []
for (const line of md.split('\n')) {
  if (!line.startsWith('|')) continue
  const c = line.split('|').slice(1, -1).map((x) => x.trim().replace(/^`|`$/g, ''))
  if (c.length < 4 || c[0] === 'id' || /^-+$/.test(c[0])) continue
  const status = c[3].toLowerCase()
  ideas.push({ id: c[0], text: c[1], needs: c[2] && c[2] !== '-' ? c[2].split(/[,;]\s*/).map((s) => s.replace(/`/g, '').trim()).filter(Boolean) : [], status: STATUS.includes(status) ? status : 'new', due: c[5] || '' })
}
if (!ideas.length) { console.error('no idea rows found in the map table'); process.exit(2) }

// The graph. An idea's column is the longest chain of prerequisites before it, so arrows run left to right. An arrow
// that skips columns runs through the gaps between ideas, not behind them, and ideas in a column move toward the
// ideas they connect to. An arrow pointing back (a loop in the map) is drawn dashed underneath and reported.
const byId = new Map(ideas.map((i) => [i.id, i]))
const needsOf = (i) => [...new Set(i.needs)].filter((n) => byId.has(n) && n !== i.id)
const level = new Map()
const depth = (id, trail = new Set()) => {
  if (level.has(id)) return level.get(id)
  if (trail.has(id)) return -1
  trail.add(id)
  const d = 1 + Math.max(-1, ...needsOf(byId.get(id)).map((n) => depth(n, trail)))
  trail.delete(id)
  level.set(id, d)
  return d
}
for (const i of ideas) depth(i.id)

const NW = 176, NH = 40, VH = 8, GX = 56, GY = 14, PAD = 10, DIP = 44
const cols = []
const put = (id, h, k) => (cols[k] ??= []).push({ id, h })
for (const i of ideas) put(i.id, NH, level.get(i.id))
const up = new Map(), down = new Map()
const link = (u, v) => { if (!down.has(u)) down.set(u, []); down.get(u).push(v); if (!up.has(v)) up.set(v, []); up.get(v).push(u) }
const routes = [], loops = []
for (const i of ideas) for (const n of needsOf(i)) {
  const from = level.get(n), to = level.get(i.id)
  if (to <= from) { loops.push([n, i.id]); continue }
  const chain = [n]
  for (let k = from + 1; k < to; k++) { const v = `\u0001${routes.length}:${k}`; put(v, VH, k); chain.push(v) }
  chain.push(i.id)
  for (let j = 1; j < chain.length; j++) link(chain[j - 1], chain[j])
  routes.push(chain)
}
for (let k = 0; k < cols.length; k++) cols[k] ??= []
const colH = (c) => c.reduce((sum, n) => sum + n.h, 0) + Math.max(0, c.length - 1) * GY
const T = Math.max(...cols.map(colH))
const slot = new Map()
const place = () => cols.forEach((c, k) => {
  let y = PAD + (T - colH(c)) / 2
  for (const n of c) { slot.set(n.id, { k, y, mid: y + n.h / 2 }); y += n.h + GY }
})
const centre = (list, own) => (list?.length ? list.reduce((sum, id) => sum + slot.get(id).mid, 0) / list.length : own)
place()
for (let pass = 0; pass < 4; pass++) {
  for (let k = 1; k < cols.length; k++) {
    cols[k].sort((a, b) => centre(up.get(a.id), slot.get(a.id).mid) - centre(up.get(b.id), slot.get(b.id).mid))
    place()
  }
  for (let k = cols.length - 2; k >= 0; k--) {
    cols[k].sort((a, b) => centre(down.get(a.id), slot.get(a.id).mid) - centre(down.get(b.id), slot.get(b.id).mid))
    place()
  }
}
const W = PAD * 2 + cols.length * NW + (cols.length - 1) * GX
const H = PAD * 2 + T + (loops.length ? DIP : 0)
const xy = (id) => { const s = slot.get(id); return { x: PAD + s.k * (NW + GX), y: s.y, mid: s.mid } }
const curve = (x1, y1, x2, y2) => { const c = Math.max(20, (x2 - x1) / 2); return `C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}` }
const fit = (t) => (t.length > 22 ? t.slice(0, 21) + '…' : t)
const edges = routes.map((chain) => {
  const a = xy(chain[0])
  let x = a.x + NW, y = a.mid, d = `M${x} ${y}`
  for (const v of chain.slice(1, -1)) { const p = xy(v); d += curve(x, y, p.x, p.mid) + `L${p.x + NW} ${p.mid}`; x = p.x + NW; y = p.mid }
  const b = xy(chain[chain.length - 1])
  return `<path d="${d}${curve(x, y, b.x, b.mid)}" marker-end="url(#arrow)"/>`
}).join('') + loops.map(([n, id]) => {
  const a = xy(n), b = xy(id), low = PAD + T + DIP - 6
  return `<path class="loop" d="M${a.x + NW / 2} ${a.y + NH}C${a.x + NW / 2} ${low} ${b.x + NW / 2} ${low} ${b.x + NW / 2} ${b.y + NH}" marker-end="url(#arrow)"/>`
}).join('')
const nodes = ideas.map((i) => {
  const { x, y } = xy(i.id)
  return `<g class="node ${i.status}"><title>${esc(i.id)}: ${esc(i.text)}</title><rect x="${x}" y="${y}" width="${NW}" height="${NH}" rx="8"/><text x="${x + NW / 2}" y="${y + NH / 2}">${esc(fit(i.id))}</text></g>`
}).join('')
const svg = `<svg class="map" width="${W}" height="${H}" style="min-width:${Math.round(W * 0.85)}px;max-width:${W}px" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prerequisite graph of ${ideas.length} ideas">` +
  `<defs><marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>` +
  `<g class="edges">${edges}</g>${nodes}</svg>`

const count = Object.fromEntries(STATUS.map((s) => [s, ideas.filter((i) => i.status === s).length]))
const rows = ideas.map((i) => `<tr class="${i.status}"><td><code>${esc(i.id)}</code></td><td>${esc(i.text)}</td><td>${esc(i.needs.join(', ') || '-')}</td><td><span class="pill ${i.status}">${i.status}</span></td><td>${esc(i.due)}</td></tr>`).join('\n')

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${esc(title)}</title><style>
:root{--bg:#fbfaf7;--fg:#1c1b19;--mut:#625d55;--card:#fff;--line:#e4dfd6}
@media (prefers-color-scheme:dark){:root{--bg:#151412;--fg:#ece8e1;--mut:#a59f94;--card:#1e1c19;--line:#34312c}}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif}
main{max-width:1100px;margin:auto;padding:20px 16px 48px}h1{font-size:22px;margin:0 0 6px}.sum{color:var(--mut);margin:0 0 14px}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;border:1px solid}
.pill.new{background:#eef0f3;border-color:#8a929c;color:#1d2228}.pill.taught{background:#dbe8ff;border-color:#3b6fd8;color:#10213f}
.pill.shaky{background:#ffe9c7;border-color:#c77a00;color:#3d2600}.pill.known{background:#d6f2dd;border-color:#2e8b4a;color:#0f2e18}
.pill.mastered{background:#1f7a3d;border-color:#145528;color:#fff}
.graph{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;overflow-x:auto}
.map{display:block;width:100%;height:auto}.edges path{fill:none;stroke:var(--mut);stroke-width:1.5}.edges .loop{stroke-dasharray:5 4}#arrow path{fill:var(--mut)}
.tbl{overflow-x:auto}
.node rect{stroke-width:1.5}.node text{font:600 13px system-ui,sans-serif;text-anchor:middle;dominant-baseline:central}
.node.new rect{fill:#eef0f3;stroke:#8a929c}.node.new text{fill:#1d2228}.node.taught rect{fill:#dbe8ff;stroke:#3b6fd8}.node.taught text{fill:#10213f}
.node.shaky rect{fill:#ffe9c7;stroke:#c77a00}.node.shaky text{fill:#3d2600}.node.known rect{fill:#d6f2dd;stroke:#2e8b4a}.node.known text{fill:#0f2e18}
.node.mastered rect{fill:#1f7a3d;stroke:#145528}.node.mastered text{fill:#fff}
table{width:100%;border-collapse:collapse;margin-top:18px;font-size:14px}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--mut);font-weight:600}code{font-size:12px}
</style></head><body><main>
<h1>${esc(title)}</h1><p class="sum">${esc(summary)}</p>
<div class="bar">${STATUS.map((s) => `<span class="pill ${s}">${s}: ${count[s]}</span>`).join('')}</div>
<div class="graph">${svg}</div>
<div class="tbl"><table><thead><tr><th>Idea</th><th>What it is</th><th>Needs first</th><th>Status</th><th>Review due</th></tr></thead><tbody>
${rows}
</tbody></table></div>
<p class="sum">Arrows point from what you need first to what it unlocks. Generated from map.md; regenerate after each session, never edit by hand.</p>
</main>
</body></html>
`
fs.writeFileSync(path.join(dir, 'map.html'), html)
if (loops.length) console.error(`loop in map.md, drawn dashed: ${loops.map(([n, id]) => `${id} needs ${n}`).join('; ')}. Fix the Needs column.`)
console.log(`map.html written: ${ideas.length} ideas (${STATUS.map((s) => `${s} ${count[s]}`).join(', ')})`)
