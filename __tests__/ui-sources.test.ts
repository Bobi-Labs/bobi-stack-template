/**
 * Every file in components/ui must be listed in components/ui/SOURCES.md with
 * a licence. The template is public, so code of unknown origin or a licence
 * that forbids redistribution must never land here.
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

const dir = path.join(__dirname, "../components/ui");
const ledger = fs.readFileSync(path.join(dir, "SOURCES.md"), "utf8");

const rows = new Map<string, string>();
for (const line of ledger.split("\n")) {
  const cells = line.split("|").map((c) => c.trim());
  const m = cells[1]?.match(/^`([^`]+)`$/);
  if (m) rows.set(m[1], cells[4] ?? "");
}

const PERMISSIVE = /^(MIT|Apache-2\.0|ISC|BSD-[23]-Clause|0BSD|Unlicense)$/;

describe("components/ui sources", () => {
  const files = fs.readdirSync(dir).filter((f) => f !== "SOURCES.md");

  for (const file of files) {
    it(`${file} is listed in SOURCES.md`, () => {
      expect(rows.has(file), `${file} has no row in components/ui/SOURCES.md`).toBe(true);
    });
    it(`${file} carries a permissive licence`, () => {
      expect(rows.get(file) ?? "", `${file}: licence must be one of MIT, Apache-2.0, ISC, BSD, 0BSD, Unlicense`).toMatch(PERMISSIVE);
    });
  }

  it("every row in SOURCES.md points at a file that exists", () => {
    for (const name of rows.keys()) expect(files, `SOURCES.md lists ${name}, which is missing`).toContain(name);
  });
});
