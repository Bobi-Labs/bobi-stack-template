import { format, isValid } from "date-fns";
import { z } from "zod";

/**
 * Two kinds of date, stored two ways. Mixing them up is the commonest date bug there is.
 *
 * - **A calendar date** (a due date, a birthday, a day off) has no time and no time zone. Store it as the
 *   text `YYYY-MM-DD` in a Postgres `date` column. Never as midnight UTC: midnight UTC on the 5th is still
 *   the 4th in New York, so the day shifts for anyone west of Greenwich (and east of it, the other way).
 * - **A moment** (a meeting at 14:00, a booking start) is one instant. Store it as a UTC ISO string in a
 *   `timestamptz` column, and show it in the viewer's local time.
 *
 * Everything here works in the browser's own time zone, which is the one the user sees.
 */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A picked day as the text to store. Uses the local calendar day, never UTC. */
export function toDateOnly(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Stored `YYYY-MM-DD` back to a Date at local midnight, for a picker. Null for anything malformed. */
export function fromDateOnly(value: string | null | undefined): Date | null {
  const m = value?.match(DATE_ONLY);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  // Rejects 2026-02-30, which Date would quietly roll into March.
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

/** Zod field for a stored calendar date. */
export const dateOnlySchema = z
  .string()
  .refine((v) => fromDateOnly(v) !== null, "Enter a real date.");

export type Combined =
  | { ok: true; value: Date; ambiguous: boolean }
  | { ok: false; reason: "invalid-time" | "skipped" };

/**
 * A picked day plus a typed `HH:mm`, as one moment in local time.
 *
 * - On the night clocks go forward, some times never happen (01:30 in London on the last Sunday in March).
 *   Those come back as `skipped` so the form can say so; Date alone would quietly move them an hour.
 * - On the night clocks go back, some times happen twice. Those come back with `ambiguous: true` and the
 *   first of the two, so the form can warn. Zones that shift by 30 minutes are not flagged.
 */
export function combineDateAndTime(day: Date, time: string): Combined {
  const m = time.match(/^(\d{2}):(\d{2})$/);
  if (!m) return { ok: false, reason: "invalid-time" };
  const [h, min] = [Number(m[1]), Number(m[2])];
  if (h > 23 || min > 59) return { ok: false, reason: "invalid-time" };

  const value = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, min);
  if (!isValid(value) || value.getHours() !== h || value.getMinutes() !== min) {
    return { ok: false, reason: "skipped" };
  }
  const anHourLater = new Date(value.getTime() + 60 * 60 * 1000);
  const ambiguous = anHourLater.getHours() === h && anHourLater.getMinutes() === min;
  return { ok: true, value, ambiguous };
}

/** Zod field for a date range picker's value. Parses to `{ from, to }`, both `YYYY-MM-DD`, `to` included. */
export const dateRangeSchema = z
  .object({ from: z.string().optional(), to: z.string().optional() }, { error: "Pick the first and last day." })
  .superRefine((v, ctx) => {
    if (!v.from) ctx.addIssue({ code: "custom", message: "Pick the first and last day." });
    else if (!v.to) ctx.addIssue({ code: "custom", message: "Pick the last day too." });
    else if (!fromDateOnly(v.from) || !fromDateOnly(v.to)) ctx.addIssue({ code: "custom", message: "Enter real dates." });
    else if (v.to < v.from) ctx.addIssue({ code: "custom", message: "The last day is before the first." });
  })
  .transform((v) => ({ from: v.from!, to: v.to! }));

const TIME_MESSAGES = {
  "invalid-time": "Enter a time, like 09:30.",
  skipped: "That time never happens on this day: the clocks go forward. Pick another time.",
} as const;

/**
 * Zod object for a range with start and end times, e.g. a booking. Parses to `{ start, end }` as UTC ISO
 * strings, ready for `timestamptz` columns. Errors land on `days`, `startTime` or `endTime`.
 */
export const momentRangeSchema = z
  .object({
    days: z.object({ from: z.string().optional(), to: z.string().optional() }).optional(),
    startTime: z.string(),
    endTime: z.string(),
  })
  .transform((v, ctx) => {
    const from = fromDateOnly(v.days?.from);
    const to = fromDateOnly(v.days?.to);
    if (!from || !to) {
      ctx.addIssue({ code: "custom", path: ["days"], message: from ? "Pick the last day too." : "Pick the days." });
      return z.NEVER;
    }
    const start = combineDateAndTime(from, v.startTime);
    const end = combineDateAndTime(to, v.endTime);
    if (!start.ok) ctx.addIssue({ code: "custom", path: ["startTime"], message: TIME_MESSAGES[start.reason] });
    if (!end.ok) ctx.addIssue({ code: "custom", path: ["endTime"], message: TIME_MESSAGES[end.reason] });
    if (!start.ok || !end.ok) return z.NEVER;
    if (end.value <= start.value) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "This ends before it starts." });
      return z.NEVER;
    }
    return { start: toUtcIso(start.value), end: toUtcIso(end.value) };
  });

/** What a moment is stored as. */
export function toUtcIso(moment: Date): string {
  return moment.toISOString();
}

/** How a calendar date or a moment's day reads on screen: "5 Mar 2026". */
export function formatDay(date: Date): string {
  return format(date, "d MMM yyyy");
}

/** How a range reads: "5 to 9 Mar 2026", "28 Feb to 3 Mar 2026", or across years in full. */
export function formatRange(from: Date, to?: Date): string {
  if (!to || toDateOnly(from) === toDateOnly(to)) return formatDay(from);
  if (from.getFullYear() !== to.getFullYear()) return `${formatDay(from)} to ${formatDay(to)}`;
  if (from.getMonth() !== to.getMonth()) return `${format(from, "d MMM")} to ${formatDay(to)}`;
  return `${format(from, "d")} to ${formatDay(to)}`;
}
