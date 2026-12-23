#!/usr/bin/env node
/**
 * Add-ons: optional packages a project picks at setup. Each lives in `addons/<id>/` with an `addon.json`.
 *
 *   ./ops.sh addons list
 *   ./ops.sh addons install <id...> [--set key=value ...] [--answers answers.json] [--allow-permissions] [--dry-run]
 *   ./ops.sh addons verify [id...]
 *   ./ops.sh addons remove <id>
 *
 * Safe to run twice. Every file it writes is recorded with its hash in `.bobi/addons.lock.json`, and a file someone
 * has edited since is never overwritten or removed: it is reported and left alone. Nothing is fetched from the network
 * and no add-on code runs. An add-on is data: files to copy, one line for CLAUDE.md, and permission rules.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LOCK = ".bobi/addons.lock.json";
const BLOCK_START = "<!-- addons:start -->";
const BLOCK_END = "<!-- addons:end -->";
const TEXT = new Set([".md", ".json", ".ts", ".tsx", ".js", ".mjs", ".css", ".html", ".txt", ".yml", ".yaml", ".sh"]);
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
// Files that decide what the agent may do. An add-on changes permissions only through its `permissions` field, where
// the installer can see and gate it, and never ships hooks.
const PROTECTED = [
  /^\.claude\/settings(\.local)?\.json$/i,
  /^\.claude\/hooks\//i,
  /^CLAUDE\.md$/i,
  /^\.env/i,
  /^\.bobi\//i,
  /^package\.json$/i,
  /^\.git(\/|$)/i,
];

export class AddonError extends Error {}

// ─── helpers ─────────────────────────────────────────

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^﻿/, ""));
const writeJson = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Keep the file's own line endings, so a Windows checkout shows no change once a rule is taken back out.
  const crlf = fs.existsSync(file) && fs.readFileSync(file, "utf8").includes("\r\n");
  const text = JSON.stringify(data, null, 2) + "\n";
  fs.writeFileSync(file, crlf ? text.replace(/\n/g, "\r\n") : text);
};

function parseSemver(v) {
  const m = SEMVER.exec(v ?? "");
  return m ? m.slice(1).map(Number) : null;
}

function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** Only ">=" is supported ("needs core 2.0 or later"): ">=2.0" reads as ">=2.0.0". Nothing else to misread. */
function satisfies(version, range) {
  const m = /^>=\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(range ?? "");
  if (!m) throw new AddonError(`unsupported version range "${range}"; use ">=x.y.z"`);
  const want = [m[1], m[2] ?? 0, m[3] ?? 0].map(Number);
  const have = parseSemver(version);
  return have !== null && compare(have, want) >= 0;
}

/** A path from a manifest must stay inside its root: no absolute paths, no "..", nothing in .git. */
function inside(root, rel, what) {
  if (typeof rel !== "string" || rel === "" || path.isAbsolute(rel) || /^[a-zA-Z]:/.test(rel)) {
    throw new AddonError(`${what} "${rel}" must be a relative path`);
  }
  const full = path.resolve(root, rel);
  const back = path.relative(root, full);
  if (back.startsWith("..") || path.isAbsolute(back)) throw new AddonError(`${what} "${rel}" leaves its folder`);
  if (back.split(path.sep)[0] === ".git") throw new AddonError(`${what} "${rel}" points into .git`);
  return full;
}

const posix = (p) => p.split(path.sep).join("/");

/**
 * A name the installer will write. Plain characters only, and no segment ending in a dot or space: Windows quietly
 * drops those, so "settings.json." would otherwise be a second spelling of a protected file. Checked before the
 * protected-file rule, so an odd spelling never reaches it.
 */
function safeName(rel, what) {
  const bad =
    !/^[A-Za-z0-9._ /-]+$/.test(rel) || rel.split("/").some((seg) => seg === "" || /[. ]$/.test(seg) || seg === "..");
  if (bad) throw new AddonError(`${what} "${rel}" has characters or a shape the installer does not write`);
}

/** Refuses a symlink anywhere from `root` down to `full`: following one would read or write outside the project. */
function noSymlinks(root, full, what) {
  let p = full;
  while (p.startsWith(root) && p !== root) {
    if (fs.existsSync(p) && fs.lstatSync(p).isSymbolicLink()) throw new AddonError(`${what} goes through a symlink`);
    p = path.dirname(p);
  }
}

const EXECUTABLE = /\.(sh|bash|zsh|ps1|bat|cmd|exe|com|mjs|cjs|js|ts|py|rb|pl)$/i;
const ID = /^_?[a-z0-9][a-z0-9-]*$/;

// ─── manifests ───────────────────────────────────────

export function loadAddon(root, id) {
  if (!ID.test(id ?? "")) throw new AddonError(`"${id}" is not an add-on id: lowercase letters, digits and dashes`);
  const dir = path.join(root, "addons", id);
  const file = path.join(dir, "addon.json");
  if (!fs.existsSync(file)) throw new AddonError(`no add-on "${id}" (looked for addons/${id}/addon.json)`);
  const m = readJson(file);
  const problems = [];
  if (m.id !== id) problems.push(`id is "${m.id}" but the folder is "${id}"`);
  for (const key of ["name", "summary"]) if (typeof m[key] !== "string" || !m[key].trim()) problems.push(`${key} is missing`);
  if (!parseSemver(m.version)) problems.push(`version "${m.version}" is not x.y.z`);
  if (m.claudeMdLine !== undefined && (typeof m.claudeMdLine !== "string" || m.claudeMdLine.includes("\n"))) {
    problems.push("claudeMdLine must be a single line");
  }
  if (fs.existsSync(path.join(dir, "hooks"))) {
    problems.push("ships hooks, which this installer does not install: hooks run code and need the plugin route");
  }
  for (const key of ["files", "asks", "needs", "verify"]) {
    if (m[key] !== undefined && !Array.isArray(m[key])) problems.push(`${key} must be a list (see addons/README.md)`);
  }
  for (const key of ["requires", "permissions"]) {
    if (m[key] !== undefined && (typeof m[key] !== "object" || m[key] === null || Array.isArray(m[key]))) {
      problems.push(`${key} must be an object, like {} when empty`);
    }
  }
  for (const [kind, rules] of Object.entries(m.permissions && !Array.isArray(m.permissions) ? m.permissions : {})) {
    if (!Array.isArray(rules)) problems.push(`permissions.${kind} must be a list`);
  }
  if (Array.isArray(m.verify) && m.verify.some((c) => !c || (!c.file && !c.skill))) {
    problems.push('every verify entry needs "file" or "skill"');
  }
  if (problems.length) throw new AddonError(`addons/${id}/addon.json: ${problems.join("; ")}`);
  for (const f of m.files ?? []) {
    if (!f || typeof f.from !== "string" || typeof f.to !== "string") problems.push("every files entry needs from and to");
  }
  for (const a of Array.isArray(m.asks) ? m.asks : []) {
    if (!a?.key || !a?.question) problems.push("every asks entry needs key and question");
    else if (!/^[a-z][a-zA-Z0-9]*$/.test(a.key)) problems.push(`asks key "${a.key}" must be camelCase, like teamName`);
  }
  for (const n of Array.isArray(m.needs) ? m.needs : []) {
    if (!n?.name || !n?.price || !n?.terms) problems.push("every needs entry needs name, price and terms");
  }
  if (problems.length) throw new AddonError(`addons/${id}/addon.json: ${problems.join("; ")}`);
  return {
    asks: [],
    files: [],
    needs: [],
    verify: [],
    requires: {},
    permissions: {},
    ...m,
    dir,
  };
}

export function listAddons(root) {
  const dir = path.join(root, "addons");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_") && fs.existsSync(path.join(dir, d.name, "addon.json")))
    .map((d) => d.name)
    .sort();
}

const readLock = (root) => {
  const file = path.join(root, LOCK);
  return fs.existsSync(file) ? readJson(file) : { lockVersion: 1, addons: {} };
};

// ─── what an add-on writes ───────────────────────────

const fillWith = (answers) => (text) =>
  text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (whole, key) => (key in answers ? String(answers[key]) : whole));

/**
 * The manifest with setup answers filled in everywhere a path or rule can use them: file targets, the CLAUDE.md
 * line, permission rules and verify checks. Every safety check runs on the filled result, so an answer like "../.."
 * or ".claude/hooks" is caught the same as a manifest that wrote it directly.
 */
function withAnswers(addon, answers) {
  const fill = fillWith(answers);
  const filled = {
    ...addon,
    files: addon.files.map((f) => ({ ...f, to: fill(f.to) })),
    claudeMdLine: addon.claudeMdLine === undefined ? undefined : fill(addon.claudeMdLine),
    permissions: Object.fromEntries(Object.entries(addon.permissions).map(([k, v]) => [k, (v ?? []).map(fill)])),
    verify: addon.verify.map((c) => ({ ...c, ...(c.file ? { file: fill(c.file) } : {}) })),
  };
  const left = [...filled.files.map((f) => f.to), ...Object.values(filled.permissions).flat()].find((s) =>
    /\{\{/.test(s),
  );
  if (left) throw new AddonError(`${addon.id}: "${left}" uses a placeholder with no matching question in asks`);
  return filled;
}

/** Every file the add-on puts in the project: its `files`, plus its skills and commands. */
function plannedFiles(addon, answers) {
  const out = [];
  const fill = fillWith(answers);
  const add = (src, rel) => {
    safeName(rel, `${addon.id}: target`);
    if (PROTECTED.some((p) => p.test(rel))) {
      throw new AddonError(`${addon.id}: may not write ${rel}; settings, hooks, CLAUDE.md and env files are off limits`);
    }
    noSymlinks(addon.dir, src, `${addon.id}: source ${posix(path.relative(addon.dir, src))}`);
    const isText = TEXT.has(path.extname(src).toLowerCase());
    const raw = fs.readFileSync(src);
    out.push({ to: rel, content: isText ? Buffer.from(fill(raw.toString("utf8"))) : raw });
  };
  for (const f of addon.files) {
    const src = inside(addon.dir, f.from, "from");
    noSymlinks(addon.dir, src, `${addon.id}: source ${f.from}`);
    if (!fs.existsSync(src) || !fs.lstatSync(src).isFile()) throw new AddonError(`${addon.id}: file ${f.from} not found`);
    add(src, posix(path.normalize(f.to)));
  }
  // Skills and commands are text the agent reads and follows, never programs: refuse anything runnable there.
  const walk = (base, prefix) => {
    if (!fs.existsSync(base)) return;
    for (const e of fs.readdirSync(base, { withFileTypes: true })) {
      const full = path.join(base, e.name);
      if (e.isSymbolicLink()) throw new AddonError(`${addon.id}: ${prefix}/${e.name} is a symlink`);
      if (e.isDirectory()) walk(full, `${prefix}/${e.name}`);
      else if (EXECUTABLE.test(e.name)) throw new AddonError(`${addon.id}: ${prefix}/${e.name} is runnable code`);
      else add(full, `${prefix}/${e.name}`);
    }
  };
  walk(path.join(addon.dir, "skills"), ".claude/skills");
  walk(path.join(addon.dir, "commands"), ".claude/commands");
  return out;
}

function answersFor(addon, given) {
  const answers = {};
  const missing = [];
  for (const a of addon.asks) {
    if (given[a.key] !== undefined) answers[a.key] = given[a.key];
    else if (a.default !== undefined) answers[a.key] = a.default;
    else missing.push(`${a.key} ("${a.question}")`);
  }
  if (missing.length) throw new AddonError(`${addon.id} needs an answer for ${missing.join(", ")}: pass --set key=value`);
  return answers;
}

// ─── CLAUDE.md and settings ──────────────────────────

const EMPTY_SECTION = `\n\n## Add-ons\n\n${BLOCK_START}\n${BLOCK_END}\n`;

/** Sets or clears one add-on's line in CLAUDE.md, keeping the file's own line endings. */
function setClaudeMdLine(root, id, line, dryRun) {
  const file = path.join(root, "CLAUDE.md");
  if (!fs.existsSync(file)) return;
  const original = fs.readFileSync(file, "utf8");
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  let text = original.replace(/\r\n/g, "\n");
  const marker = `<!-- addon:${id} -->`;
  if (!text.includes(BLOCK_START)) {
    if (line === null) return;
    text = text.replace(/\s*$/, EMPTY_SECTION);
  }
  const [head, rest] = text.split(BLOCK_START);
  const [block, tail] = rest.split(BLOCK_END);
  const lines = block.split("\n").filter((l) => l.trim() && !l.includes(marker));
  if (line !== null) lines.push(`- ${line} ${marker}`);
  lines.sort();
  let next = `${head}${BLOCK_START}\n${lines.join("\n")}${lines.length ? "\n" : ""}${BLOCK_END}${tail}`;
  // The last add-on gone: take the section back out, as if it had never been added.
  if (!lines.length && next.endsWith(EMPTY_SECTION)) next = next.slice(0, -EMPTY_SECTION.length) + "\n";
  next = next.replace(/\n/g, eol);
  if (!dryRun && next !== original) fs.writeFileSync(file, next);
}

/** Adds rules to .claude/settings.json and returns the ones it added, so remove takes back only those. */
function addPermissions(root, perms, dryRun) {
  const file = path.join(root, ".claude/settings.json");
  const settings = fs.existsSync(file) ? readJson(file) : {};
  settings.permissions ??= {};
  const added = {};
  for (const kind of ["allow", "ask", "deny"]) {
    for (const rule of perms[kind] ?? []) {
      const list = (settings.permissions[kind] ??= []);
      if (!list.includes(rule)) {
        list.push(rule);
        (added[kind] ??= []).push(rule);
      }
    }
  }
  if (!dryRun && Object.keys(added).length) writeJson(file, settings);
  return added;
}

function removePermissions(root, added, stillWanted) {
  const file = path.join(root, ".claude/settings.json");
  if (!fs.existsSync(file)) return;
  const settings = readJson(file);
  let changed = false;
  for (const [kind, rules] of Object.entries(added ?? {})) {
    const list = settings.permissions?.[kind];
    if (!list) continue;
    const kept = list.filter((r) => !rules.includes(r) || stillWanted.has(`${kind}:${r}`));
    if (kept.length !== list.length) {
      // A list emptied here was made by an install, so it goes too.
      if (kept.length) settings.permissions[kind] = kept;
      else delete settings.permissions[kind];
      changed = true;
    }
  }
  // Untouched when nothing was taken back, so a remove leaves no diff behind.
  if (changed) writeJson(file, settings);
}

// ─── commands ────────────────────────────────────────

/** Install in dependency order. Returns a report; throws AddonError on anything that stops the run. */
export function install(root, ids, { answers = {}, allowPermissions = false, dryRun = false } = {}) {
  const coreVersion = readJson(path.join(root, "package.json")).version;
  const lock = readLock(root);
  const report = [];

  // Resolve requires: an add-on's prerequisites install first, and must exist.
  const order = [];
  const visit = (id, chain = []) => {
    if (chain.includes(id)) throw new AddonError(`circular requires: ${[...chain, id].join(" -> ")}`);
    if (order.includes(id)) return;
    const a = loadAddon(root, id);
    for (const dep of a.requires.addons ?? []) visit(dep, [...chain, id]);
    order.push(id);
  };
  ids.forEach((id) => visit(id));

  // Check every add-on before writing anything, so a refusal on the third never leaves the first half-installed.
  const planned = order.map((id) => {
    const given = answersFor(loadAddon(root, id), answers);
    const addon = withAnswers(loadAddon(root, id), given);
    if (addon.requires.core && !satisfies(coreVersion, addon.requires.core)) {
      throw new AddonError(`${id} needs core ${addon.requires.core}; this project is ${coreVersion}`);
    }
    if ((addon.permissions.allow ?? []).length && !allowPermissions) {
      throw new AddonError(
        `${id} asks to ALLOW: ${addon.permissions.allow.join(", ")}. Read them, then rerun with --allow-permissions.`,
      );
    }
    for (const f of addon.files) inside(root, f.to, "to");
    return { id, addon, given, files: plannedFiles(addon, given) };
  });

  for (const { id, addon, given, files } of planned) {
    const prev = lock.addons[id];
    const recorded = {};
    for (const f of files) {
      const full = inside(root, f.to, "to");
      noSymlinks(root, full, `${id}: target ${f.to}`);
      const want = sha(f.content);
      const exists = fs.existsSync(full);
      const now = exists ? sha(fs.readFileSync(full)) : null;
      const ours = prev?.files?.[f.to];
      if (now === want) {
        report.push({ id, file: f.to, action: "unchanged" });
        recorded[f.to] = want;
      } else if (!exists || (ours && now === ours)) {
        // Missing, or still exactly what we wrote last time: safe to write.
        if (!dryRun) {
          fs.mkdirSync(path.dirname(full), { recursive: true });
          fs.writeFileSync(full, f.content);
        }
        report.push({ id, file: f.to, action: exists ? "updated" : "created" });
        recorded[f.to] = want;
      } else {
        // Someone else's file, or one edited since install. Never overwrite.
        report.push({ id, file: f.to, action: ours ? "kept-edited" : "kept-existing" });
        if (ours) recorded[f.to] = ours;
      }
    }
    // Files the previous version wrote that this one no longer ships: remove them if untouched.
    for (const [rel, hash] of Object.entries(prev?.files ?? {})) {
      if (rel in recorded) continue;
      const full = inside(root, rel, "to");
      if (fs.existsSync(full) && sha(fs.readFileSync(full)) === hash) {
        if (!dryRun) fs.rmSync(full);
        report.push({ id, file: rel, action: "removed-old" });
      }
    }
    const added = addPermissions(root, addon.permissions, dryRun);
    // Every rule is shown: a deny can lock the user out of a tool, so none applies silently.
    for (const [kind, rules] of Object.entries(added)) {
      for (const rule of rules) report.push({ id, file: `settings ${kind}: ${rule}`, action: "rule-added" });
    }
    const permissions = mergeAdded(prev?.permissions, added);
    // A line that brings its own "- **name**:" bullet is used as written; a bare sentence gets the add-on's name.
    const line = addon.claudeMdLine?.replace(/^-\s+/, "");
    setClaudeMdLine(root, id, line ? (line.startsWith("**") ? line : `**${addon.name}**: ${line}`) : null, dryRun);
    // The answers are labels and paths (setup never takes secrets), kept so verify can fill the same placeholders.
    lock.addons[id] = { version: addon.version, answers: given, files: recorded, permissions };
    // Saved after each add-on: if the disk fails mid-run, everything written so far is still tracked.
    if (!dryRun) writeJson(path.join(root, LOCK), lock);
  }
  return report;
}

function mergeAdded(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = [...new Set([...(out[k] ?? []), ...v])];
  return out;
}

/** Checks each installed add-on: its recorded files exist and its own verify list passes. */
export function verify(root, ids) {
  const lock = readLock(root);
  const targets = ids.length ? ids : Object.keys(lock.addons);
  const failures = [];
  for (const id of targets) {
    const entry = lock.addons[id];
    if (!entry) {
      failures.push(`${id}: not installed`);
      continue;
    }
    for (const rel of Object.keys(entry.files)) {
      if (!fs.existsSync(inside(root, rel, "file"))) failures.push(`${id}: ${rel} is missing`);
    }
    for (const check of withAnswers(loadAddon(root, id), entry.answers ?? {}).verify) {
      if (check.file && !fs.existsSync(inside(root, check.file, "verify file"))) {
        failures.push(`${id}: ${check.file} is missing`);
      }
      if (check.skill) {
        const inProject = path.join(root, ".claude/skills", check.skill, "SKILL.md");
        if (!fs.existsSync(inProject)) failures.push(`${id}: skill ${check.skill} is not installed`);
      }
    }
  }
  return { checked: targets, failures };
}

export function remove(root, id) {
  const lock = readLock(root);
  const entry = lock.addons[id];
  if (!entry) throw new AddonError(`${id} is not installed`);
  const dependents = Object.keys(lock.addons).filter(
    (other) => other !== id && (loadAddon(root, other).requires.addons ?? []).includes(id),
  );
  if (dependents.length) throw new AddonError(`${id} is needed by ${dependents.join(", ")}: remove those first`);
  const report = [];
  for (const [rel, hash] of Object.entries(entry.files)) {
    const full = inside(root, rel, "file");
    if (!fs.existsSync(full)) continue;
    if (sha(fs.readFileSync(full)) === hash) {
      fs.rmSync(full);
      pruneEmptyDirs(root, path.dirname(full));
      report.push({ id, file: rel, action: "removed" });
    } else {
      report.push({ id, file: rel, action: "kept-edited" });
    }
  }
  // Keep any rule another installed add-on also asked for.
  const stillWanted = new Set();
  for (const [other, e] of Object.entries(lock.addons)) {
    if (other === id) continue;
    for (const [kind, rules] of Object.entries(e.permissions ?? {})) rules.forEach((r) => stillWanted.add(`${kind}:${r}`));
  }
  removePermissions(root, entry.permissions, stillWanted);
  setClaudeMdLine(root, id, null, false);
  delete lock.addons[id];
  if (Object.keys(lock.addons).length) writeJson(path.join(root, LOCK), lock);
  else {
    // The last add-on gone: no lock either, so the project is as it was before any install.
    fs.rmSync(path.join(root, LOCK), { force: true });
    pruneEmptyDirs(root, path.dirname(path.join(root, LOCK)));
  }
  return report;
}

function pruneEmptyDirs(root, dir) {
  while (dir !== root && dir.startsWith(root) && fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
    fs.rmdirSync(dir);
    dir = path.dirname(dir);
  }
}

// ─── command line ────────────────────────────────────

function parseArgs(argv) {
  const ids = [];
  const opts = { answers: {}, allowPermissions: false, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--set") {
      const [k, ...v] = (argv[++i] ?? "").split("=");
      if (!k || !v.length) throw new AddonError("--set needs key=value");
      opts.answers[k] = v.join("=");
    } else if (a === "--answers") {
      Object.assign(opts.answers, readJson(argv[++i]));
    } else if (a === "--allow-permissions") opts.allowPermissions = true;
    else if (a === "--dry-run") opts.dryRun = true;
    else if (a.startsWith("--")) throw new AddonError(`unknown option ${a}`);
    else ids.push(a);
  }
  return { ids, opts };
}

function printReport(report) {
  for (const r of report) console.log(`  ${r.action.padEnd(13)} ${r.id}  ${r.file}`);
  const kept = report.filter((r) => r.action.startsWith("kept"));
  if (kept.length) console.log(`\n  ${kept.length} file(s) left as they are: edited since install, or not ours.`);
}

function main() {
  const root = process.cwd();
  const [cmd = "list", ...rest] = process.argv.slice(2);
  const { ids, opts } = parseArgs(rest);
  if (cmd === "list") {
    const lock = readLock(root);
    for (const id of listAddons(root)) {
      const a = loadAddon(root, id);
      const have = lock.addons[id]?.version;
      console.log(`${id.padEnd(16)} ${a.version.padEnd(8)} ${have ? `installed ${have}` : "available".padEnd(15)}  ${a.summary}`);
    }
  } else if (cmd === "install") {
    if (!ids.length) throw new AddonError("name at least one add-on: ./ops.sh addons install <id>");
    printReport(install(root, ids, opts));
    if (opts.dryRun) console.log("\n  Dry run: nothing was written.");
  } else if (cmd === "verify") {
    const { checked, failures } = verify(root, ids);
    if (failures.length) {
      failures.forEach((f) => console.error(`  FAIL ${f}`));
      process.exit(1);
    }
    console.log(`  OK ${checked.length} add-on(s): ${checked.join(", ") || "none installed"}`);
  } else if (cmd === "remove") {
    if (ids.length !== 1) throw new AddonError("remove one add-on at a time: ./ops.sh addons remove <id>");
    printReport(remove(root, ids[0]));
  } else {
    throw new AddonError(`unknown command "${cmd}": use list, install, verify or remove`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    if (e instanceof AddonError) {
      console.error(`Error: ${e.message}`);
      process.exit(1);
    }
    throw e;
  }
}
