# CLAUDE.md slimming map

On 2026-12-11 the template's `CLAUDE.md` went from 35,155 to under 10,000 characters (`wc -m`) by progressive
disclosure: always-on text keeps only what every session needs, and the rest moved to `docs/` files that load on
demand, each reached by one "Read before" line in CLAUDE.md. No rule was dropped. This table says where every
original section now lives.

| Original heading | Now lives |
|---|---|
| Session-start checklist | Kept in CLAUDE.md, tightened |
| Session-END checklist | Kept in CLAUDE.md, tightened |
| Project Overview | Kept |
| Tech Stack | Kept, as one paragraph |
| Database State | Kept |
| Commands | Kept as a short list plus a pointer to `./ops.sh help` |
| Drive CLI (opt-in) | Moved to `docs/opt-in-tools.md` |
| Test suite (opt-in) | Moved to `docs/opt-in-tools.md` |
| Sharing images with Claude | Moved to `docs/opt-in-tools.md` |
| Project Structure | Moved to `docs/architecture.md` |
| Architecture | Moved to `docs/architecture.md` (data layer also covered by the `supabase-query-system` and `supabase-mutations` skills) |
| Data Layer (Supabase + TanStack Query) | Moved to `docs/architecture.md`; one-line summary kept in Conventions |
| Role System | Moved to `docs/architecture.md` |
| Two-tenant / Multi-company (optional) | Moved to `docs/architecture.md` |
| Conventions | Kept; adds the "never via the CLI" rule for `components/ui/` from Project Structure |
| Commits | Kept, tightened |
| Working with the project owner (Answer first; Steps to execute; Name the question; Do not ask for a decision you can make; Hold your position; Pre-mortem) | Moved to `docs/working-with-the-owner.md` |
| Verification: check the instrument (all nine subsections) | Moved to `docs/verification.md` |
| Security | Hard lines kept in CLAUDE.md ("Security: the hard lines"); full text moved to `docs/security.md` |
| Triage before you escalate | Moved to `docs/security.md`; one-line rule kept |
| Probe, do not classify | Moved to `docs/security.md`; "never infer liveness from `exp`" kept |
| NEVER PRINT A CREDENTIAL VALUE | Kept in CLAUDE.md (rule and corollaries); the reasoning moved to `docs/security.md` |
| Standing rules | Moved to `docs/security.md`; "Redaction at HEAD is cosmetic" kept |
| Two scanner defects | Moved to `docs/security.md` |
| Row-level security: the three ways it silently fails (all subsections) | Moved to `docs/rls-failure-modes.md` |
| Claims and public surfaces | Moved to `docs/claims-and-public-surfaces.md` (em dashes replaced, wording otherwise unchanged) |
| Current Phase | Moved to `docs/project-status.md` |
| Known Issues | Moved to `docs/project-status.md` |
| What's Wired vs Mock | Moved to `docs/project-status.md` |
| Key Workflows: Docs, TODO | Kept, as two lines in "Skills and workflows" |
| Key Workflows: Skills | Kept in "Skills and workflows" |
| Memory | Kept, tightened |
| `<!-- addons:start -->` block | Not present in the template; `./ops.sh addons install` creates it when the first add-on is installed |

## Rule-coverage check

Every sentence of the old file containing never, always, must, do not or don't (36 sentences, 37 lines) was
checked against the new CLAUDE.md plus the files it points to. 30 sentences appear verbatim. The other 6 were
reworded in the kept checklists, Commits and Memory sections and were confirmed restated by hand. Missing: 0.
The check script lives outside the repo; rerun it by extracting those sentences from the parent of the slimming commit (`git show <commit>~1:CLAUDE.md`).
