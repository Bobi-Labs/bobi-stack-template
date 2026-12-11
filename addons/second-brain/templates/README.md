# Second brain: {{owner}}

Small linked notes that Claude loads on demand, one idea per file. The map (`map.html`) draws them as a graph.

- `me/` is {{owner}}'s own notebook: who they are, how they like to work, people they know, what they have learned.
- `shared/<group>/` holds one folder per knowledge group (for example `shared/ideas/`), notes any project or helper
  may read. Every project that points at this folder can read `shared/`, so put nothing there you would not show them all.
- **No secrets.** No passwords, keys, tokens or account numbers.
- **No client material.** No client names, scope, dates or amounts. That belongs in the client's own project.

## How a note looks

One idea per file, a few lines to a page. The file name is the slug (`kebab-case.md`) and matches `name`.

```markdown
---
name: the-slug
description: one line, used to decide whether to load it
links: [other-slug, another-slug]
---

The note. Link to other notes inline as [[other-slug]].
```

`links` and `[[slug]]` are what let the brain be drawn as a map. A link to a note that does not exist yet is fine:
it marks something worth writing.

## The map

Rebuild after editing notes:

```bash
node {{brainPath}}/scripts/build-map.mjs
```

It writes `{{brainPath}}/map.html` (names and descriptions only, never note bodies) and prints dangling links, name
mismatches and notes with no description. The page makes no network calls.

The two `example-` notes are made up. Delete them once you have notes of your own.
