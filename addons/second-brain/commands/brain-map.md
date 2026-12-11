---
description: Rebuild the second-brain map and report what it found
---

Rebuild the second-brain map.

1. Find the brain folder on the `second-brain` line of the Add-ons block in `CLAUDE.md` (default `brain`).
2. Run `node <brain folder>/scripts/build-map.mjs`.
3. Report the note and link counts in one line, then any problems it printed. Fix name mismatches and missing
   descriptions; leave dangling links unless asked, since they mark notes worth writing.
