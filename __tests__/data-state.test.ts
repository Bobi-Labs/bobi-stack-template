/**
 * The data-state convention: lib/data-state.ts.
 *
 * Two halves:
 *   1. getDataState returns the right one of five states.
 *   2. Every query function throws on a Supabase error, so a failure can never
 *      render as an empty list. This is the most likely way the convention
 *      breaks, so it is checked mechanically rather than by review.
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";
import { getDataState } from "@/lib/data-state";

describe("getDataState", () => {
  const base = { isPending: false, isError: false, rowCount: 3 };

  it("is ready when rows came back", () => {
    expect(getDataState(base)).toBe("ready");
  });

  it("is loading while the query is pending", () => {
    expect(getDataState({ ...base, isPending: true, rowCount: undefined })).toBe("loading");
  });

  it("is nothing-yet when the table is empty and no filter is active", () => {
    expect(getDataState({ ...base, rowCount: 0 })).toBe("nothing-yet");
  });

  it("is filtered-out when rows are hidden by a filter", () => {
    expect(getDataState({ ...base, rowCount: 0, filtersActive: true })).toBe("filtered-out");
  });

  it("is failed on an error, never an empty state", () => {
    expect(getDataState({ ...base, isError: true, rowCount: undefined })).toBe("failed");
    // Even if stale rows are cached, an error must still read as failed.
    expect(getDataState({ ...base, isError: true, rowCount: 0 })).toBe("failed");
  });

  it("is signed-out without a session, whatever the query did", () => {
    expect(getDataState({ ...base, rowCount: 0, signedIn: false })).toBe("signed-out");
    expect(getDataState({ ...base, isError: true, signedIn: false })).toBe("signed-out");
  });

  it("treats an omitted signedIn as public data", () => {
    expect(getDataState({ ...base, rowCount: 0 })).toBe("nothing-yet");
  });
});

describe("query functions throw on Supabase errors", () => {
  const dir = path.join(__dirname, "../lib/queries");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts");

  // Accepts the generator's pattern (`if (error) throw error;`) or any `throw`
  // guarded by the error value. Rejects falling back to an empty value, which
  // turns every failure into "nothing-yet".
  for (const file of files) {
    const src = fs.readFileSync(path.join(dir, file), "utf8");

    it(`${file} throws when Supabase returns an error`, () => {
      expect(src, `${file} reads { error } but never throws it`).toMatch(/if\s*\(\s*error\s*\)\s*throw/);
    });

    it(`${file} never falls back to an empty list or null`, () => {
      expect(src, `${file} uses "?? []" or "|| []", which hides failures`).not.toMatch(/(\?\?|\|\|)\s*(\[\]|null)/);
    });
  }

  it("the check itself catches a swallowed error", () => {
    const bad = "const { data, error } = await q;\nreturn data ?? [];";
    expect(bad).not.toMatch(/if\s*\(\s*error\s*\)\s*throw/);
    expect(bad).toMatch(/(\?\?|\|\|)\s*(\[\]|null)/);
  });
});
