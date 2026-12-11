# Lessons

One evidence format for lessons, and an index read on demand. Every lesson records six things:

- the cue it applies to;
- the change and where it lives;
- the evidence;
- the verdict after rollout;
- the confidence;
- how to undo it.

Nothing is always-on: `CLAUDE.md` gets one line pointing at the index, and the skill loads when a lesson is in play.
The format comes from the Harness² study, which found that a lessons library helped only when every lesson was
backed by a rerun. Ours adds what Harness² left as future work: stale lessons are retired at the quarterly review.

## Install and remove

```bash
./ops.sh addons install lessons
./ops.sh addons remove lessons     # keeps the index once you've added lessons to it
```

Installing:

- copies `skills/lessons/` to `.claude/skills/lessons/`;
- copies an empty index to `docs/lessons/INDEX.md`;
- adds one line to the Add-ons section of `CLAUDE.md`.

It sets no permission rules and asks nothing.

## What it writes as you use it

- `docs/lessons/YYYY-MM-DD-<slug>.md`: one lesson per file.
- A row per lesson in `docs/lessons/INDEX.md`. Retired lessons move to the index's "Retired" table, and their
  files stay.

Lessons live in the repo, beside the rules and scripts they change. Notes about people stay in memory, as before.
