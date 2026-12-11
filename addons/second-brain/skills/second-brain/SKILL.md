---
name: second-brain
description: Add, link and find notes in this project's second brain, and rebuild its map. Use when a durable fact comes up that is worth keeping across sessions, when asked to remember or note something, when looking up what is already known about a person, idea or way of working, or after notes change. Never for secrets or client material.
---

# Second brain

The brain is a folder of small markdown notes. Its path is on the `second-brain` line of the Add-ons block in
`CLAUDE.md` (default `brain/`). Its `README.md` holds the rules for that brain; read it once per session before
writing.

- `me/`: the owner's own notebook (who they are, how they work, people they know, lessons).
- `shared/<group>/`: one folder per knowledge group, readable by any project or helper.

## When to write a note

Write one when something durable comes up that a later session would otherwise have to relearn:

- a preference or way of working the owner states;
- a decision and the reason for it;
- how something works, once it was hard to find out;
- context about a person the owner shares, kept to what that person would be fine reading;
- an idea worth keeping.

Do not write one for:

- **secrets**: passwords, keys, tokens, account numbers, anything that should not be read aloud;
- **client material**: client names, scope, dates or amounts; that lives in the client's own project;
- task state or to-dos (they go in the project's TODO);
- anything the code, git history or project docs already say.

If unsure whether something belongs, ask the owner in one line rather than guessing.

## Finding notes

1. Search the frontmatter first: grep the brain folder for `description:` lines matching the topic, and for the slug.
2. Read the notes that match, then follow their `links` and inline `[[slug]]` links one step out.
3. Say which notes an answer came from. If nothing matches, say so; do not invent a note's content.

## Adding a note

1. Check it is not already there (grep names and descriptions). Update an existing note in place rather than
   writing a second one on the same idea.
2. One idea per file. File name is the slug, `kebab-case.md`, and matches `name`.
3. Frontmatter: `name`, `description` (one line, specific enough to decide whether to load the note), `links`
   (a list of slugs). The description is shown on the map, so keep it safe to show.
4. Body: a few lines to a page. Link related notes inline as `[[slug]]`, and add the reverse link in the other note
   where it helps.
5. A link to a note that does not exist yet is allowed; it marks something worth writing.
6. Rebuild the map (below) and fix any name mismatch or missing description it reports.

## Rebuilding the map

```bash
node <brain folder>/scripts/build-map.mjs
```

It writes `map.html` in the brain folder and prints counts plus problems: duplicate names, a name that differs from
its file name, a missing description, a link to a missing note. Dangling links are information, not errors. Report
the counts in one line. The map shows names and descriptions only and makes no network calls.
