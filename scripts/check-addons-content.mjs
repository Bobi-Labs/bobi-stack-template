#!/usr/bin/env node
/**
 * Add-ons ship to every project, so they must carry no one's real content. This fails the build on anything that
 * looks like it came from a real setup: a personal path, an email address, something shaped like a key. Your own
 * names (people, projects, clients) go in a private terms file, one per line, outside this repo:
 *
 *   ./ops.sh check-addons [--terms ~/my-private-terms.txt]
 *   ADDON_TERMS_FILE=~/my-private-terms.txt ./ops.sh check-addons
 *
 * A grep is the gate because a reviewer skims what a grep does not. A hit names the file and line, never the match
 * beyond the term itself.
 */
import fs from "node:fs";
import path from "node:path";

const GENERIC = [
  { name: "a personal path", re: /\b[A-Za-z]:[\\/](Users|dev)[\\/]|\/Users\/[a-z]|\/home\/[a-z]/ },
  { name: "an email address", re: /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/ },
  { name: "something shaped like a key", re: /\b(sk|pk|ghp|gho|github_pat|xox[bap])[-_][A-Za-z0-9_]{16,}|eyJ[A-Za-z0-9_-]{20,}\./ },
];
const SKIP = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip)$/i;

function argTerms() {
  const i = process.argv.indexOf("--terms");
  const file = i > -1 ? process.argv[i + 1] : process.env.ADDON_TERMS_FILE;
  if (!file) return [];
  const resolved = file.replace(/^~(?=$|[\\/])/, process.env.HOME ?? process.env.USERPROFILE ?? "~");
  return fs
    .readFileSync(resolved, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((term) => ({ name: `a private term (${term.length} characters)`, re: new RegExp(`\\b${escape(term)}\\b`, "i") }));
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function* files(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(full);
    else if (!SKIP.test(e.name)) yield full;
  }
}

const root = path.join(process.cwd(), "addons");
if (!fs.existsSync(root)) {
  console.log("  no addons/ folder: nothing to check");
  process.exit(0);
}
const patterns = [...GENERIC, ...argTerms()];
const hits = [];
for (const file of files(root)) {
  fs.readFileSync(file, "utf8")
    .split(/\r?\n/)
    .forEach((line, n) => {
      for (const p of patterns) if (p.re.test(line)) hits.push(`${path.relative(process.cwd(), file)}:${n + 1}: ${p.name}`);
    });
}
if (hits.length) {
  hits.forEach((h) => console.error(`  FAIL ${h}`));
  console.error(`\n  ${hits.length} hit(s). Add-ons must be content-free: use placeholders filled from setup questions.`);
  process.exit(1);
}
console.log(`  OK addons/ is content-free against ${patterns.length} pattern(s)`);
