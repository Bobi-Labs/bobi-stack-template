# second-brain (Bobi Stack add-on)

A second brain for a project: a folder of small linked markdown notes that Claude adds, links and finds when it
needs them, plus a script that draws the notes as a clickable map.

## What it changes

Installing copies these files, with your answers filled in:

| From | To |
| --- | --- |
| `templates/README.md` | `<brainPath>/README.md` (the brain's rules, headed with your display name) |
| `templates/me/example-person.md` | `<brainPath>/me/example-person.md` (made up; delete when you like) |
| `templates/shared/ideas/example-idea.md` | `<brainPath>/shared/ideas/example-idea.md` (made up) |
| `templates/scripts/build-map.mjs` | `<brainPath>/scripts/build-map.mjs` |

It also adds:

- one line to the Add-ons block of `CLAUDE.md`, naming the brain folder;
- the `second-brain` skill (loaded only when needed) and the `/brain-map` command;

Asks: your display name (default `Owner`) and the brain folder (default `brain`). No outside services, no
dependencies beyond Node, no hooks, nothing always on except the one `CLAUDE.md` line.

## Using it

Tell Claude to remember something, or ask what the notes say about a topic. Run `/brain-map` (or
`node <brainPath>/scripts/build-map.mjs`) to redraw `<brainPath>/map.html`, then open it in a browser. The map shows
note names and descriptions only and makes no network calls.

Keep secrets and client material out of it. The skill holds Claude to that.

## Removing it

1. Delete the `second-brain` line from the Add-ons block in `CLAUDE.md`.
2. Uninstall the `bobi-second-brain` plugin (that removes the skill and command).
3. Keep `<brainPath>/` if you want your notes, or delete it. Nothing else refers to it.
