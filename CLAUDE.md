# CLAUDE.md: {{PROJECT_NAME}}

> **Template file.** Replace `{{PLACEHOLDERS}}` with project-specific content.
> Delete this blockquote once filled in.

This file holds only what every session needs. Longer rules live in `docs/` and skills, each reached by a
"Read before" line below. A pointed-to file binds as fully as this one; read it when its trigger fires.

## ⚠️ Session-start checklist: READ THIS FIRST, EVERY TIME

Skipping the context load is the #1 cause of unproductive sessions. Before touching code or client-facing output:

1. **Read `~/.claude/projects/{{PROJECT_DIR_SLUG}}/memory/session_history.md` in full.** It is the briefing: what shipped, what went wrong before, where the chat archive lives.
2. **Read every memory file it points to**: `feedback_*.md`, `project_*.md`, `user_*.md`, `reference_*.md`. `MEMORY.md` is a table of contents, not a briefing.
3. **Read the `docs/` files relevant to current work, plus `TODO.md`.** They are the live sources of truth.
4. **Run `./ops.sh check-integrity`** and resolve anything it flags (unfiled call transcripts, stale `handoff_note.md` / `session_history.md`) before starting work. It catches what relevance-gated loading misses.
5. **Run a health check** before touching anything client-visible: build passes, typecheck status known, deploy healthy.
6. **Summarize current state back to the user before proposing changes.** If you can't summarize it, you haven't read enough.
7. **Stay in the chat.** Long sessions compact and carry on; logs, memory and handoff notes keep everything. Never suggest the owner open a new chat. Read bulk inputs through a subagent or digest, not into the conversation. If a session is genuinely degrading (tool errors, drift, repeated mistakes), say so with evidence and hand the work off yourself.
8. **Never bundle "while I'm at it" fixes.** One commit per logical change.

If anything in this file conflicts with a memory file, **the memory file wins**. Memory is the record of lessons learned; CLAUDE.md is a summary that can drift.

## ⚠️ Session-END checklist: DO THIS BEFORE THE CHAT CLOSES

A permanent obligation with no end-of-session trigger is the #1 cause of cross-chat knowledge loss, so these run at the boundary every time, relevant to today's task or not. When work is committed and the session is wrapping:

1. **File new call transcripts.** Raw → `.transcripts/YYYY-MM-DD-slug.txt` (gitignored), parse the load-bearing ones → `docs/calls/YYYY-MM-DD-slug.md`, add a row to `docs/calls/INDEX.md`. See `docs/calls/README.md`; `./ops.sh check-integrity` lists what's unfiled.
2. **Update `handoff_note.md`** if project state changed, and bump its `lastWritten`. It is the next chat's first read.
3. **Update `session_history.md`** if a meaningful arc completed (shipped feature, scope change, new lesson).
4. **Update `TODO.md`**: mark done `[x]`, add anything discovered.
5. **Capture new lessons into memory** (`feedback_*` / `project_*` / `user_*`): anything learned the hard way that a future chat must not relearn.
6. **Push.** `git push`. Committed is not shipped: work stacks up in front of code that never left the machine, other sessions read a repo that disagrees with yours, and a disk failure loses everything since the last push. A session that ends with unpushed commits has not ended, it has stopped.
7. **Re-run `./ops.sh check-integrity`.** It must come back clean; it fails on unpushed commits, a missing upstream, or no remote. If it doesn't, you're not done.
8. **Sweep the project's recurring obligations:** a shared log that needs a reply or status flip, a demo that trails the product, a public surface that must move to past tense because something retired today, a decision a standing doc should now carry. If the project keeps a list of them, walk it; if it doesn't and this step keeps finding things, start the list.

## Project Overview

{{PROJECT_OVERVIEW_PARAGRAPH}}

<!-- One paragraph: who it's for, what it replaces/builds, current phase. -->

## Tech Stack

Next.js 16 (App Router), TypeScript / React, Tailwind CSS + shadcn/ui (Radix), Lucide icons, date-fns,
Supabase (PostgreSQL, Auth, RLS) via the client-side SDK, TanStack React Query, Zod (shared schemas),
React Hook Form + @hookform/resolvers, Vercel (auto-deploy on push to main), pnpm.

<!-- Add project-specific stack items here (charts, maps, specific APIs, etc.) -->

## Database State

**Connection:** `https://{{SUPABASE_PROJECT_REF}}.supabase.co` (env vars in `.env.local`)

<!-- Fill in after creating Supabase project. Keep the table refreshed periodically. -->

| Table | Count | Notes |
|-------|-------|-------|
| `example` | 0 | TODO |

**RLS:** {{RLS_STATE}} <!-- e.g., "dev_anon_read policies for open SELECT during dev. Tightened auth coming in Phase X." -->

## Commands

`./ops.sh help` lists every command. The everyday ones: `dev`, `build`, `check` (lint + typecheck),
`test`, `gen-types` (regenerate `lib/supabase/database.types.ts`), `deploy [prod]`, `env-pull`,
`check-integrity`, `audit-security`, `secret-scan`, `addons`.

## Security: the hard lines

- **NEVER PRINT A CREDENTIAL VALUE. Fingerprint it instead.** Hash, length, shape and location are reportable; the value never is. Not the whole value, not the first eight characters, not "just this once to compare". To identify one, write the comparison in code and print the verdict, not the input.
- **A tool's output is your output.** Never `cat`, `grep`, Read or search a `.env*` file or any file holding a credential in a way that prints it. Filter before you print, not after.
- **Your own scan reports are a claims surface.** Never quote the credential you found.
- **Triage before you escalate,** by role, not by count. Never infer liveness from a token's own `exp` claim; probe it read-only.
- **Redaction at HEAD is cosmetic. Rotation is the only remedy,** and only the account owner can do it.

## Read before

- **The moment you find a credential, key, token or password:** read `docs/SECURITY-DECISIONS.md`, then `docs/security.md` (triage table, probing, fingerprinting, standing rules, scanner defects).
- **Before any RLS, policy, view or grant change, or before reporting a table as protected:** read `docs/rls-failure-modes.md`.
- **Before reporting any result you did not watch happen:** read `docs/verification.md`.
- **Before writing a reply, an ask, a handoff or an open item for the owner, or before a big build:** read `docs/working-with-the-owner.md`.
- **Before writing anything someone will read as fact (page copy, seed data, dashboards, posts, module names):** read `docs/claims-and-public-surfaces.md`.
- **Before adding a route, table, role or tenant, or moving files:** read `docs/architecture.md` (project structure, data layer, roles).
- **Before planning a phase or claiming a feature works:** read `docs/project-status.md` (current phase, known issues, wired vs mock).
- **When using Google Drive, the daily test suite, or images the owner shares:** read `docs/opt-in-tools.md`.

## Conventions

- **TypeScript:** Strict typing. DB types are generated (`./ops.sh gen-types`), never written by hand.
- **Components:** One component per file (exceptions documented). `components/ui/` holds shadcn/ui primitives copied at a pinned commit (see `components/ui/SOURCES.md`); never add them via the CLI.
- **Styling:** Tailwind utility classes. shadcn/ui primitives.
- **Numbers:** Financial figures use `font-mono`.
- **No hardcoded strings** for enums or lookup values. Source them from DB or config.
- **Data:** reads and writes go through the query and mutation registries and their typed hooks.

### Commits

The git log is documentation: a reader skimming `git log --oneline` should follow the project's evolution without opening a diff.

- **Atomic.** One logical change per commit (the Session-start "never bundle" rule).
- **Conventional prefix.** `type(scope): imperative summary`. Types: `feat`, `fix`, `docs`, `refactor`, `chore`, `ci`, `test`, `scaffolding`. Scope optional.
- **Subject says what, body says why.** The body carries the reasoning, not a restatement of the diff.
- **No em dashes in messages** (the `/prose` skill binds commit text too). Use commas, colons, periods.
- **Commit with `git -C <this repo>` and stage by explicit path.** A command that `cd`s into a repo and runs `git add -A` sweeps up whatever else is dirty there, including another session's mid-flight work. Promoted after exactly that breach.

## Skills and workflows

**Do not rely on a skill loading itself.** Claude Code moved to explicit invocation (v2.1.215), so reference
skills are all `user-invocable: true`. **Invoke the relevant convention by name before writing code in its area:**

- `cli-first`: CLI tools + env files for third-party services
- `bobi-stack`: docs, TODO, ops.sh workflow conventions
- `supabase-query-system`: read path. Invoke before adding a query
- `supabase-mutations`: write path. Invoke before adding a mutation or form

Slash commands: `/new-query <table> [cols]` and `/new-mutation <action-table> [fields]` generate a query or mutation plus its registry entry.

`docs/` is the source of truth; update it as conventions evolve (`docs/calls/` holds parsed call notes).
`TODO.md` holds the backlog, blockers and future phases: mark `[~]` pending, `[x]` done.

## Memory

`~/.claude/projects/{{PROJECT_DIR_SLUG}}/memory/` holds lessons learned across sessions. **Before any client-facing work, read these.**
Starter files live in `.claude/memory-templates/` (see its `README.md`); copy them in when setting up the project.
Categories: `session_history.md` (the briefing), `feedback_*.md` (how to communicate, what the client values),
`project_*.md` (state that doesn't belong in committed docs: blocked items, DB state as of a date), `user_*.md` (people and their style),
`reference_*.md` (credentials, test accounts, keys: only what's safe to store locally).
