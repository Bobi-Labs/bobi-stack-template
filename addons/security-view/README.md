# Security view (add-on)

The data file and skill behind a Security page in your project. Content-free: it ships with placeholder rows, and your own security assistant fills it in.

- **Adds:** `docs/security/findings.json` (the data), one line in CLAUDE.md, and the `security-review` skill that tells your assistant how to keep the file true.
- **Does not:** scan anything, call any service, run any code. No hooks, no install scripts, no dependencies, no outside services, no permission changes.
- **Remove:** delete `docs/security/`, the skill and the CLAUDE.md line.

## What the page must show

1. **What is guarded:** `guarded[]`, grouped by `group`, one row per `item`, with `state`. `off` is red, `attention` is amber, `on` is green. Never show green for a missing state.
2. **What gets checked, and when:** `checks[]` as a table: name, cadence, last run, result. A weekly check whose `last_run` is more than 9 days old, or a monthly one more than 35, is amber with "overdue". Sort overdue and failed first.
3. **Findings:** `findings[]`, open first, then by severity (high, medium, low), then newest. Red means `status` open and `severity` high, or any `check` with `result` failed. Amber means open medium, or `attention`. A row with `owner_decision` true goes in a "Waiting on you" strip above the table.
4. **States:** empty (no findings: say "Nothing open"), filtered-out, and failed (file missing or not valid JSON: say so and name the file).
5. Plain words, no jargon. Text only from the file, escaped when shown.

## Sample rows

The template holds three guarded rows, three checks and one finding, with placeholder dates and wording only.

## Checking it

Install, then `verify` (the data file and the skill are present), then open the Security page: three guarded rows, three checks with `c3` flagged attention, one open finding. Delete the `findings` array: the page shows its empty state. Break the JSON: it shows its failed state. Then `remove` and run the content-free check: no trace is left.
