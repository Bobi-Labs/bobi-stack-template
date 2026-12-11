---
description: Rebuild the estate map from the registry and report the result
---

Rebuild the estate map.

1. Find the estate folder on the `estate-map` line of the Add-ons block in `CLAUDE.md` (default `estate`).
2. Run `node <estate folder>/scripts/build-estate-map.mjs`.
3. If it lists registry problems, fix them in `registry.json` (the `estate-map` skill has the format) and run it
   again. Report the box count line it prints.
