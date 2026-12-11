# Tutor

A tutor that teaches one person a subject over weeks. It maps the subject into ideas with prerequisites, builds a
reading list from primary sources, teaches each idea before testing it, schedules spaced reviews, and keeps a living
map of what the learner knows. A job-study mode covers a company, product, role or industry before an interview.

## Install and remove

```bash
./ops.sh addons install tutor
./ops.sh addons remove tutor     # keeps any file you have edited
```

Installing:

- copies `skills/tutor/` to `.claude/skills/tutor/`;
- copies the Standard Cheat Sheet to `docs/templates/cheat-sheet.html`;
- copies the map renderer to `scripts/tutor/render-map.mjs`;
- adds one line to the Add-ons section of `CLAUDE.md`, pointing at the skill.

It adds no permission rule, so Claude Code asks you the first time the agent runs the renderer. Don't add an allow
rule for it: a session could change the script and then run it without asking.

## What it writes as you use it

- `topics/learner.md`, once: who the learner is, what they already know, how they like to learn, and the gate anything
  they send must pass. The tutor asks four short questions the first time.
- One folder per subject, `topics/<topic>/`, holding `goal.md`, `map.md` and its `map.html`, `sources.md`, `notes.md`
  and `quiz-log.md`. A cheat sheet request adds `cheat-sheet.html`.

Say "teach me", "continue", "where am I", "practice", "what should I read", "cheat sheet", "project", "quiz me" or
"study <company>".

## Outside services

None. The renderer reads `map.md` and writes `map.html` beside it, drawing the graph itself as SVG. The page runs no
scripts and loads nothing, so it works offline.

## Material stays put

A topic folder never leaves the project it was made in. Study a client's material only in that client's own project.
`topics/learner.md` describes a person, so `topics/` is personal data: keep it out of any public repo.
