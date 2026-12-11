---
name: lessons
description: Use when you learn something the project should keep (an incident, a near miss, or a rerun showing a change helps), before work that matches a cue in docs/lessons/INDEX.md, and at the quarterly review. Writes every lesson in one evidence format and keeps lessons out of always-on files.
---

# Lessons

A lesson is a change to how this project works, kept only with evidence. "No lesson" is a valid result: when the
evidence isn't there, write nothing.

## Reading

Before you start a task, read the cues in `docs/lessons/INDEX.md` (it's one short table). Open only the lessons whose
cue matches the task. Never load the whole folder.

## Writing

Write a lesson after an incident, a near miss, or a rerun showing that a change helps. Put the change itself in the
smallest home that works:

1. a script or check that catches it;
2. then a skill or a `docs/` file reached by a "Read before" line;
3. then `CLAUDE.md`, and only by replacing a line rather than adding one.

The lesson records where the change went.

Changes to `.claude/settings*.json`, `.claude/hooks/` and the security baseline are the owner's. Write the lesson with
the change proposed and let the owner make it; never edit those yourself. No credentials, tokens, personal data or
client names in a lesson; link to where the incident is recorded instead.

Create `docs/lessons/YYYY-MM-DD-<slug>.md`:

```markdown
# <the lesson in one line>

- **Cue:** when it applies, in words a future session will recognise: the files, commands or requests involved.
- **Change:** what changed and where (a script, a check, a skill, a docs file, CLAUDE.md, a hook or a setting),
  with the commit.
- **Evidence:** what happened, when, and where it's recorded. Link the incident, the log entry or the rerun.
- **Verdict:** pending. After the change has met real work, set it to helped, hurt, no effect or confounded, with
  the date and what you checked.
- **Confidence:** low, medium or high, and why.
- **Undo:** how to revert the change (the commit to revert, the line to delete), and what would tell you to.
```

Then add a row to the top of the index table: the lesson's file, its cue, where the change lives, its verdict, its
confidence, and the date.

## Checking a verdict

When a task touches a lesson whose verdict is still pending, look at what happened and set the verdict. Leave it
pending if you can't tell.

## Retiring

At each quarterly review, retire a lesson in any of these cases:

- its cue no longer occurs;
- its change was undone;
- its verdict is hurt or no effect.

Move its row to "Retired" with the reason and the date. Keep the file: the evidence stays useful.

## What goes elsewhere

Notes about a person or a client's preferences stay in memory (`feedback_*`, `user_*`), as before. Lessons here are
about how the project's own rules, docs, skills, scripts and hooks should work.
