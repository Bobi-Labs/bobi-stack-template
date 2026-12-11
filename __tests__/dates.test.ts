import { afterEach, describe, it, expect } from "vitest";

import {
  combineDateAndTime,
  dateRangeSchema,
  formatRange,
  fromDateOnly,
  momentRangeSchema,
  toDateOnly,
  toUtcIso,
} from "@/lib/dates";

// Node re-reads TZ whenever it changes, so each test can stand in a different place.
const original = process.env.TZ;
afterEach(() => {
  process.env.TZ = original;
});

describe("calendar dates", () => {
  it("keep their day far east of Greenwich, where midnight UTC would be the day before", () => {
    process.env.TZ = "Pacific/Auckland";
    const picked = new Date(2026, 2, 5); // 5 March, local midnight
    expect(toDateOnly(picked)).toBe("2026-03-05");
    expect(picked.toISOString().slice(0, 10)).toBe("2026-03-04"); // the bug the convention avoids
  });

  it("keep their day west of Greenwich", () => {
    process.env.TZ = "America/Los_Angeles";
    const back = fromDateOnly("2026-03-05");
    expect(back?.getDate()).toBe(5);
    expect(toDateOnly(back!)).toBe("2026-03-05");
  });

  it("reject dates that do not exist instead of rolling them over", () => {
    expect(fromDateOnly("2026-02-30")).toBeNull();
    expect(fromDateOnly("2026-13-01")).toBeNull();
    expect(fromDateOnly("5/3/2026")).toBeNull();
    expect(fromDateOnly(undefined)).toBeNull();
  });
});

describe("moments across a daylight-saving change", () => {
  it("refuses a time skipped when London's clocks go forward", () => {
    process.env.TZ = "Europe/London";
    expect(combineDateAndTime(new Date(2026, 2, 29), "01:30")).toEqual({ ok: false, reason: "skipped" });
  });

  it("stores the hour after the change at its real UTC instant", () => {
    process.env.TZ = "Europe/London";
    const r = combineDateAndTime(new Date(2026, 2, 29), "02:30");
    expect(r.ok && toUtcIso(r.value)).toBe("2026-03-29T01:30:00.000Z"); // BST is UTC+1
  });

  it("flags a time that happens twice when London's clocks go back, and takes the first", () => {
    process.env.TZ = "Europe/London";
    const r = combineDateAndTime(new Date(2026, 9, 25), "01:30");
    expect(r).toMatchObject({ ok: true, ambiguous: true });
    expect(r.ok && toUtcIso(r.value)).toBe("2026-10-25T00:30:00.000Z");
  });

  it("handles New York's change on its own dates", () => {
    process.env.TZ = "America/New_York";
    expect(combineDateAndTime(new Date(2026, 2, 8), "02:15")).toEqual({ ok: false, reason: "skipped" });
    expect(combineDateAndTime(new Date(2026, 10, 1), "01:15")).toMatchObject({ ok: true, ambiguous: true });
  });

  it("treats an ordinary day as ordinary", () => {
    process.env.TZ = "Europe/London";
    const r = combineDateAndTime(new Date(2026, 5, 1), "09:00");
    expect(r).toMatchObject({ ok: true, ambiguous: false });
    expect(r.ok && toUtcIso(r.value)).toBe("2026-06-01T08:00:00.000Z");
  });

  it("rejects a malformed time", () => {
    expect(combineDateAndTime(new Date(2026, 5, 1), "9am")).toEqual({ ok: false, reason: "invalid-time" });
    expect(combineDateAndTime(new Date(2026, 5, 1), "24:00")).toEqual({ ok: false, reason: "invalid-time" });
  });
});

describe("range schemas", () => {
  it("asks for the last day when only the first was picked", () => {
    const r = dateRangeSchema.safeParse({ from: "2026-03-05" });
    expect(!r.success && r.error.issues[0].message).toBe("Pick the last day too.");
  });

  it("passes a one-day range", () => {
    expect(dateRangeSchema.parse({ from: "2026-03-05", to: "2026-03-05" })).toEqual({ from: "2026-03-05", to: "2026-03-05" });
  });

  it("stores a booking as UTC instants", () => {
    process.env.TZ = "Europe/London";
    const r = momentRangeSchema.parse({ days: { from: "2026-06-01", to: "2026-06-01" }, startTime: "09:00", endTime: "17:30" });
    expect(r).toEqual({ start: "2026-06-01T08:00:00.000Z", end: "2026-06-01T16:30:00.000Z" });
  });

  it("puts a skipped start time on the start time field", () => {
    process.env.TZ = "Europe/London";
    const r = momentRangeSchema.safeParse({ days: { from: "2026-03-29", to: "2026-03-29" }, startTime: "01:30", endTime: "09:00" });
    expect(!r.success && r.error.issues.map((i) => i.path.join("."))).toEqual(["startTime"]);
  });

  it("puts an end before the start on the end time field", () => {
    const r = momentRangeSchema.safeParse({ days: { from: "2026-06-01", to: "2026-06-01" }, startTime: "17:00", endTime: "09:00" });
    expect(!r.success && r.error.issues[0]).toMatchObject({ path: ["endTime"], message: "This ends before it starts." });
  });

  it("puts missing days on the days field", () => {
    const r = momentRangeSchema.safeParse({ startTime: "09:00", endTime: "10:00" });
    expect(!r.success && r.error.issues[0].path).toEqual(["days"]);
  });
});

describe("formatRange", () => {
  it("shortens what the two ends share", () => {
    expect(formatRange(new Date(2026, 2, 5), new Date(2026, 2, 9))).toBe("5 to 9 Mar 2026");
    expect(formatRange(new Date(2026, 1, 28), new Date(2026, 2, 3))).toBe("28 Feb to 3 Mar 2026");
    expect(formatRange(new Date(2026, 11, 30), new Date(2027, 0, 2))).toBe("30 Dec 2026 to 2 Jan 2027");
    expect(formatRange(new Date(2026, 2, 5))).toBe("5 Mar 2026");
  });
});
