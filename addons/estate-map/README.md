# estate-map (Bobi Stack add-on)

For anyone running several boxes (project folders, each with its own Claude sessions). One registry lists every box,
its state, who it talks to and its toolbelt. A script draws it as one self-contained page: the keeper box in the
middle, the other boxes around it coloured by state, a panel per box, and each box's tools by name.

## What it changes

Installing copies these files, with your answers filled in:

| From | To |
| --- | --- |
| `templates/registry.json` | `<estateDir>/registry.json` (a made-up estate of six boxes to edit or replace) |
| `templates/scripts/build-estate-map.mjs` | `<estateDir>/scripts/build-estate-map.mjs` |

It also adds:

- one line to the Add-ons block of `CLAUDE.md`, naming the registry;
- the `estate-map` skill (loaded only when needed) and the `/estate-map` command;

Asks: the keeper box's name (default `Keeper`) and the estate folder (default `estate`). No outside services, no
dependencies beyond Node, no hooks.

## Using it

Replace the example boxes in `registry.json` with your own, then run `/estate-map` and open
`<estateDir>/estate-map.html` in a browser. The page shows the estate as it stands now, works offline, follows the
device's light or dark setting and has a theme switch. Claude keeps the registry current when a box is added,
shelved or retired.

**Keep the map local.** The registry's `folder` field holds real paths on your machine, so do not publish `registry.json` or the generated page.

## Removing it

1. Delete the `estate-map` line from the Add-ons block in `CLAUDE.md`.
2. Uninstall the `bobi-estate-map` plugin (that removes the skill and command).
3. Keep `<estateDir>/` for your registry, or delete it. Nothing else refers to it.
