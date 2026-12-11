---
name: estate-map
description: Keep the estate registry current and rebuild the estate map. Use when a box (a project folder with its own Claude sessions) is added, renamed, shelved, woken, retired, starts or stops talking to another box, or when its toolbelt changes; also when asked to show or rebuild the estate map.
---

# Estate map

The registry is the one source of truth for which boxes exist and how they connect. Its folder is on the
`estate-map` line of the Add-ons block in `CLAUDE.md` (default `estate/`). The map page is built from it and never
edited by hand.

## The registry: `<estate folder>/registry.json`

```json
{
  "title": "Estate map",
  "updated": "YYYY-MM-DD",
  "keeper": "<id of the box drawn in the middle>",
  "boxes": [
    {
      "id": "lowercase-with-hyphens",
      "name": "Shown on the map",
      "folder": "where the box lives",
      "purpose": "one or two sentences",
      "state": "live | shelf | retired",
      "talksTo": ["other-box-id"],
      "tools": { "ready": [], "unlockFirst": [], "gaps": [] }
    }
  ]
}
```

- `live`: in use. `shelf`: paused, can wake again. `retired`: no new work, records kept.
- `talksTo`: boxes this box sends questions or work to. Two boxes that list each other get a thicker line.
- `tools.ready`: tools the box can use now. `tools.unlockFirst`: tools it wants that need a check before use.
  `tools.gaps`: needs with no tool yet. Names only.
- Text uses commas, colons or hyphens, never em or en dashes; the build refuses them.

## When to update it

In the same turn as the change, without asking:

- **Box added:** add an entry with `state: "live"` and a one-line purpose; add it to the `talksTo` of boxes that
  will reach it.
- **Box shelved or woken:** flip `state` between `live` and `shelf`.
- **Box retired:** set `state: "retired"` and clear its `talksTo`. Keep the entry; the map shows it on the retired
  strip. Remove its id from other boxes' `talksTo`.
- **Box renamed or moved:** change `name` or `folder`; keep `id` stable.
- **Toolbelt changed:** move the tool name between `ready`, `unlockFirst` and `gaps`.

Set `updated` to today's date. Keep client names out if the map is shown to anyone else; use a neutral name such
as "Client A".

## Rebuilding

```bash
node <estate folder>/scripts/build-estate-map.mjs
```

It checks the registry first (ids, states, unknown `talksTo` ids, a missing or retired keeper, dashes) and stops
with a list of problems instead of drawing a wrong map. On success it writes `estate-map.html` next to the registry
and prints the box count by state. Report that line. The page is self-contained, makes no network calls, follows
the device's light or dark setting and has a theme switch.
