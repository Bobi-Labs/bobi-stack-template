# CLAUDE.md: {{PROJECT_NAME}}

> **Template file.** Replace `{{PLACEHOLDERS}}` with project-specific content.
> Delete this blockquote once filled in.

## ⚠️ Session-start checklist: READ THIS FIRST, EVERY TIME

The #1 cause of unproductive sessions is skipping the context load. Before touching code or client-facing output:

1. **Read `~/.claude/projects/{{PROJECT_DIR_SLUG}}/memory/session_history.md` in full.** It's the briefing. It tells you what's shipped, what went wrong in prior sessions, and where the full chat archive lives.
2. **Open and read every memory file the session history points to**: `feedback_*.md`, `project_*.md`, `user_*.md`, `reference_*.md`. The `MEMORY.md` index is a table of contents, not a briefing.
3. **Read `docs/` files relevant to current work** + `TODO.md`. These are live sources of truth for what's in flight.
4. **Run `./ops.sh check-integrity`.** Mechanical drift detector for permanent ongoing obligations: unfiled call transcripts, stale `handoff_note.md` / `session_history.md`. Resolve anything it flags before starting work. This catches the gaps that relevance-gated context loading structurally misses.
5. **Run a health check** before touching anything client-visible: build passes, typecheck status known, deploy healthy.
6. **Summarize current state back to the user before proposing changes.** If you can't summarize it, you haven't read enough.
7. **Stay in the chat.** Long sessions compact and carry on; logs, memory and handoff notes mean nothing is lost when they do. Never suggest the owner open a new chat. Read bulk inputs through a subagent or digest, not into the conversation. If a session is genuinely degrading (tool errors, drift, repeated mistakes), say so with evidence and hand the work off yourself.
8. **Never bundle "while I'm at it" fixes.** One commit per logical change.

If anything in this file conflicts with a memory file, **the memory file wins**. Memory files are the record of lessons learned; CLAUDE.md is a summary that can drift.

## ⚠️ Session-END checklist: DO THIS BEFORE THE CHAT CLOSES

The #1 cause of cross-chat knowledge loss is a permanent obligation with no end-of-session trigger. Relevance-gated context loading cannot catch obligations that aren't relevant to today's task, so they get caught here, at the boundary, every time. When a batch of work is committed and the session is wrapping:

1. **File any new call transcripts.** Raw → `.transcripts/YYYY-MM-DD-slug.txt` (gitignored), parse the load-bearing ones → `docs/calls/YYYY-MM-DD-slug.md`, add a row to `docs/calls/INDEX.md`. See `docs/calls/README.md`. `./ops.sh check-integrity` tells you what's unfiled.
2. **Update `handoff_note.md`** if project state changed. It's the next chat's first read. Bump its `lastWritten`.
3. **Update `session_history.md`** if a meaningful arc completed (shipped feature, scope change, new lesson).
4. **Update `TODO.md`**: mark done `[x]`, add anything discovered.
5. **Capture new lessons into memory** (`feedback_*` / `project_*` / `user_*`): anything learned the hard way this session that a future chat must not relearn.
6. **Push.** `git push`. Committed is not shipped: work stacks in front of code that never
   left the machine, other sessions read a repo that disagrees with your reality, and a
   disk failure costs everything since the last push. A session that ends with unpushed
   commits has not ended, it has stopped.
7. **Re-run `./ops.sh check-integrity`.** It should come back clean, and it now fails on
   unpushed commits, a missing upstream, or no remote. If it doesn't come back clean,
   you're not done.
8. **Sweep the project's recurring obligations.** Anything this project owes on a cadence or at a
   boundary — a shared log that needs a reply or status flip, a demo that trails the product, a
   published surface that must move to past tense because something retired today, a decision made
   this session that a standing doc should now carry. Relevance-gated loading cannot catch an
   obligation that was irrelevant to today's task; this step exists precisely for those. If the
   project keeps a list of its recurring obligations, walk it; if it doesn't and this step keeps
   finding things, start the list.

## Project Overview

{{PROJECT_OVERVIEW_PARAGRAPH}}

<!-- One paragraph: who it's for, what it replaces/builds, current phase. -->

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript / React
- **Styling:** Tailwind CSS + shadcn/ui (Radix UI primitives)
- **Icons:** Lucide React
- **Dates:** date-fns
- **Backend:** Supabase (PostgreSQL, Auth, RLS) via the client-side SDK
- **Data Fetching:** TanStack React Query + Supabase browser client
- **Validation:** Zod (client-side, shared schemas)
- **Forms:** React Hook Form + @hookform/resolvers
- **Deployment:** Vercel (auto-deploy from GitHub on push to main)
- **Package Manager:** pnpm

<!-- Add project-specific stack items here (charts, maps, specific APIs, etc.) -->

## Database State

**Connection:** `https://{{SUPABASE_PROJECT_REF}}.supabase.co` (env vars in `.env.local`)

<!-- Fill in after creating Supabase project. Keep the table refreshed periodically. -->

| Table | Count | Notes |
|-------|-------|-------|
| `example` | 0 | TODO |

**RLS:** {{RLS_STATE}} <!-- e.g., "dev_anon_read policies for open SELECT during dev. Tightened auth coming in Phase X." -->

## Commands

```bash
./ops.sh dev          # Start Next.js dev server (localhost:3000)
./ops.sh build        # Production build
./ops.sh install      # pnpm install
./ops.sh lint         # ESLint
./ops.sh typecheck    # TypeScript type checker (tsc --noEmit)
./ops.sh check        # Run lint + typecheck together
./ops.sh test         # Run vitest tests
./ops.sh deploy       # Deploy preview to Vercel
./ops.sh deploy prod  # Deploy to production
./ops.sh gen-types    # Regenerate Supabase DB types → lib/supabase/database.types.ts
./ops.sh env-pull     # Pull env vars from Vercel
./ops.sh clean        # Remove .next/ and out/
```

### Drive CLI (opt-in)

If the project uses Google Drive:

```bash
node scripts/drive-cli.mjs <cmd> [args]   # Interactive Drive inspection / safe mutations
# commands: roots, list, tree, find, get, path, mkdir, trash, untrash, rm --yes
```

### Test suite (opt-in)

If `/api/tests/run` is wired to a daily Vercel Cron:

```bash
# Manual dry-run against production (no email):
SECRET=$(grep -oP 'CRON_SECRET=\K[^"\s]+' .env.local)
curl -sS -H "Authorization: Bearer $SECRET" \
  "https://{{PRODUCTION_DOMAIN}}/api/tests/run?noEmail=1" | jq

# Manual full run with email:
curl -sS -H "Authorization: Bearer $SECRET" \
  "https://{{PRODUCTION_DOMAIN}}/api/tests/run" | jq
```

Tests live in `lib/tests/`. See `lib/tests/_runner.ts` for the module list and `lib/tests/_email.ts` for the report format.

### Sharing images with Claude

Two paths, both lean on chat context:

**Option A, local file drop.** Drop screenshots into `.screenshots/` (gitignored). Tell Claude the filename or "latest". Claude uses the Read tool on the path directly.

**Option B, Google Doc.** Paste images into a doc shared with the project's service account (Editor). Then:

```bash
node scripts/pull-doc-images.mjs <docId>
# → .screenshots/from-doc-<shortId>/image1.png, image2.png, …
```

Claude then Reads the files out of that folder. Option B works cross-machine since images live in Drive.

## Project Structure

```
app/
  globals.css            # Dark theme, custom CSS vars
  layout.tsx             # Root layout with providers
  page.tsx               # Entry point
  provider.tsx           # QueryClientProvider setup
  api/                   # API routes

components/
  pages/                 # Page-level view components
  ui/                    # shadcn/ui primitives

hooks/
  use-client-query.ts    # Type-safe query hook (registry-paired)
  use-client-mutation.ts # Type-safe mutation hook (registry + auto-invalidation)

lib/
  query-keys.ts          # Centralized query key factories
  queries/               # Read functions + index registry
  mutations/             # Write functions + index registry
  schemas/               # Zod schemas (shared by forms + mutations)
  supabase/
    client.ts            # Browser Supabase client (createBrowserClient<Database>)
    server.ts            # Server Supabase client + admin client (bypasses RLS)
    database.types.ts    # Auto-generated DB types (./ops.sh gen-types)
  utils.ts               # cn() helper

scripts/                 # (opt-in) Drive CLI, doc pullers, seed scripts
lib/tests/               # (opt-in) Daily test suite harness

docs/
  README.md              # Docs conventions
  calls/                 # Parsed call notes (one per call)
  ...                    # Domain + architecture docs

.claude/
  skills/                # Project conventions + slash commands
  memory-templates/      # Reference memory files for /~/.claude/projects/.../memory/

CLAUDE.md                # ← THIS FILE
TODO.md                  # Backlog + blockers + future phase items
README.md                # Repo readme
ops.sh                   # Project CLI
```

## Architecture

### Data Layer (Supabase + TanStack Query)

Reads and writes flow through registries paired with typed hooks:

**Reads:**
```
Component → useClientQuery("name") → registry → Supabase SDK → RLS → TanStack cache → render
```

**Writes:**
```
Form → React Hook Form + Zod → useClientMutation("name") → registry → Supabase SDK → RLS → auto-invalidate queries
```

Key files:
- `lib/query-keys.ts`: Centralized key factories, shared by reads and writes
- `lib/queries/index.ts`: Registry pairing keys with query functions
- `lib/mutations/index.ts`: Registry pairing mutation fns with invalidation keys
- `hooks/use-client-query.ts`: Read hook, enforces registry
- `hooks/use-client-mutation.ts`: Write hook, enforces registry + auto-invalidation

DB types flow end-to-end: schema → generated types → SDK → query fn → registry → hook → component. No manual type definitions for DB data.

### Role System

<!-- Fill in per-project. Example below from a typical multi-role client app. -->

| Role | Sees | Hard Restriction |
|------|------|------------------|
| Admin | Everything | None |
| {{Role2}} | {{Scope}} | {{Restriction}} |

### Two-tenant / Multi-company (optional)

<!-- If the project has multiple tenants sharing one DB, document the filtering rule here. Otherwise delete this section. -->

## Conventions

- **TypeScript:** Strict typing.
- **Components:** One component per file (exceptions documented).
- **Styling:** Tailwind utility classes. shadcn/ui primitives.
- **Numbers:** Financial figures use `font-mono`.
- **No hardcoded strings** for enums or lookup values. Source them from DB or config.

### Commits

The git log is documentation. It should read as a narrative, not a pile of squashed mega-commits.

- **Atomic.** One logical change per commit. Reinforces the Session-START rule "never bundle while-I'm-at-it fixes."
- **Conventional prefix.** `type(scope): imperative summary`. Types: `feat`, `fix`, `docs`, `refactor`, `chore`, `ci`, `test`, `scaffolding`. Scope optional.
- **Subject says what, body says why.** The body is for the reasoning a future reader needs, not a restatement of the diff.
- **No em dashes in messages** (the `/prose` skill binds commit text too). Use commas, colons, periods.
- **Commit with `git -C <this repo>` and stage by explicit path.** A compound command that `cd`s into
  a repo and later runs `git add -A` sweeps whatever else is dirty there, including another
  session's mid-flight work. This rule was promoted after a self-reported ownership breach caused
  exactly that way.
- A reader skimming `git log --oneline` should understand the project's evolution without opening a single diff.

## Working with the operator

His time is the scarcest thing in the project. These rules exist because each one was asked for
after it cost him something.

### Answer first

**Lead with the answer, then the reasoning, and put the detail in a file.** His words:

> if every prompt I give returns a novel for me to read through to find the real meat and potatoes
> we're working against the real ethos

A response that buries its conclusion in paragraph four costs him the time it took to find it, every
time. Long is fine **in a file he can choose to open**. It is not fine in a reply.

Process narration is the worst offender: what you were about to do, what you considered, which tool
you reached for. Report the outcome and what it means.

### Anything he must do himself needs STEPS TO EXECUTE

A handoff that explains *why* but not *how* hands him the research on top of the work. You already
did the investigation, so withholding the path makes him repeat it.

Every ask carries:

1. **Why**, one short paragraph.
2. **What you verified safe**, whenever the action could plausibly break something. A rotation
   request that does not say whether the live site goes down is one he is right to stall on.
3. **Numbered steps** with the exact dashboard path, exact file paths, exact command. Not "update the
   env var" but the full path and the variable name.
4. **Finished when**, as something he can observe himself.
5. **Cautions**, where a neighbouring action would be wrong. "Roll the service-role key, do not touch
   the anon key."

Anything that is your job rather than his goes at the bottom, labelled as not his, so the ask does not
look bigger than it is.

**The test:** could he complete it from your message alone, without asking what you meant?

### Name the question, never the owner

An open item says what to decide. **"The operator owes a decision on the schema" is a phantom** that
will still be sitting there in nine days looking legitimate. "Choose the private board's database
home" is a real item.

If the title does not say what to do, it is not an item, it is a note to yourself.

### Do not ask for a decision you can make

Routine judgement calls are yours. Reserve questions for cases where two readings lead to materially
different work, and when you do ask, **recommend one** rather than presenting a menu.

### Hold your position

Pushing back once and then giving way the moment the operator disagrees is the same failure as never
pushing back. A model leans toward the answer it expects him to want, and that is the opposite of what
building a product needs.

- **When you disagree, make the case:** what you would do instead, your evidence, and what it costs if
  you are wrong. If he disagrees and you still think he is wrong, say so again with the evidence. Change
  your view when the evidence changes, not when he repeats himself.
- **When you are persuaded, say what persuaded you.** "You're right" alone tells him nothing about
  whether you checked.
- **Tell him when he is wrong,** plainly. He has asked for exactly that.

The decision stays his. Your job is to make sure he makes it with the strongest case on each side in
front of him.

### Run a pre-mortem before a big build

Before a build of real size (a new feature, a migration, an architecture change), write the plan and
then assume it failed: **"This shipped and it failed. Why?"** List the most likely causes, then change
the plan for the ones that are cheap to prevent now. It surfaces the risks that optimism skips, and it
costs minutes where the failure costs days.

---

## Verification: check the instrument, not just the result

**The largest single source of wasted work in this project has not been bad code. It has been
trusting a tool that was lying.** Nine separate incidents, one shape. Read this before reporting any
result you did not watch happen.

### The rule

> **For anything the operator must reproduce on screen, open it. For anything a tool reports, ask
> what would make that tool wrong.**

### A surprising result is a reason to re-check the tool, not to report

A malformed `grep` returned no matches and nearly produced a false all-clear on a live CVSS 8.2
vulnerability. The dedicated search tool found all three affected files immediately.

**A negative result from a tool is a claim about the tool as much as about the world.** Alarm and
all-clear fail in exactly the same way, so a *reassuring* surprise deserves the same suspicion as an
alarming one. When verification contradicts a grounded finding, **re-check the instrument first.**

### `curl` and `WebFetch` see only the shell on a client-rendered page

Both cleared a page that was, at that moment, serving a real client's name in rendered text. If the
data arrives in the browser, **a fetch proves nothing.** Use a real browser and read the rendered
text.

Corollary: a page that renders content client-side will look empty to every command-line check you
run against it. That is not evidence of absence.

### A row changed is not a page corrected

One project card needed **two** migrations, because the long-form copy lived in a second column and
only the render revealed it. `UPDATE ... 1 row affected` tells you the write succeeded, not that the
page is right.

**Load the page. Read it.**

### Reading source tells you what exists, not what a user sees

A 1,556-line component held every tab's markup. Attributing a table to the wrong tab sent the
operator hunting for a screen that does not exist, and cost a whole exchange to unpick.

If he has to click it, open it first.

### A grep hit is not a finding

- "secret" on a scheduling page was that vendor's shipped i18n dictionary.
- Sixteen `generic-api-key` hits in one file were prose.
- A "duplicate" address count was the same href appearing in both the HTML and the RSC payload.

**Read the surrounding context before you report a match.** A count is not a severity and a match is
not a verdict.

### A gate must test the hurdle it claims to test

- **A gate that tests the wrong hurdle stays undecidable forever.** If the threshold cannot be
  reached by the thing being measured, the gate never fires and the decision never gets made.
- **A ritual whose closing gate cannot see the failure it prevents certifies that failure.** A
  session-end check that cannot detect unpushed work will happily close a session with unpushed work.
- **An aggregator that reads one field loses everything filed in the other.** If a sweep reads only
  one marker, everything using the other marker is invisible, and the sweep reports clean.

### Dependency audits have their own instrument traps

- **Read the security-advisories page, not the releases page.** Two consecutive scans missed nine
  advisories, three of them High, because release notes do not list what the advisories database
  does.
- **Read lockfiles, not manifests.** A manifest-only bump reports "patched" while the lockfile still
  resolves the affected version, so the project runs vulnerable code while its audit says clean.

### Report faithfully

If a check was skipped, say so. If output was ambiguous, say that instead of resolving it in your own
favour. **"I verified X" must mean you watched X happen**, not that you ran something that would
probably have caught it.

---

## Security

**Read `docs/SECURITY-DECISIONS.md` at the moment you find a credential, not at session start.**

### Triage before you escalate: sort by role, not by count

Skipping this step does not merely create noise. **It inverts priority**: on one occasion thirty
harmless findings reached the operator as an emergency while a credential that reached client
personal data sat untriaged for twelve days.

| Kind | Severity | Action |
|---|---|---|
| Supabase **anon** JWT | **Low, public by design** | None, ever. It ships in every browser bundle; RLS is the guard. |
| Supabase **service-role** JWT | **Critical** | Rotate. Escalate with the project named. |
| Private key (signing, SSH, platform) | **Critical** | Rotate. Escalate. |
| Account-scoped token or PAT | **High** | Rotate. Note that it reaches every project on the account. |
| Project-scoped password | **Medium** | Rotate at a convenient window. |
| Credential whose platform or project **no longer exists** | **None** | Dead. Record it, do not escalate. |

### Probe, do not classify

**Rule class decides how hard you look. It never decides whether a finding is real.** The most
serious credential ever found in this estate was a plaintext database password, which the scanner
files under its noisiest rule.

- **Anything with an endpoint gets a read-only probe before you report it.** A Supabase key against
  `/rest/v1/` answers `200` (live, rotate), `401`/`403` (already dead), or fails DNS (project gone,
  nothing to rotate). That is a verdict in one second with no judgement involved.
- **Never infer liveness from a token's own `exp` claim.** Two confirmed-dead keys both claimed
  expiry a decade out. The token cannot tell you whether the thing it opens still exists.
- **Decode and deduplicate first.** Thirty-five findings in one repo were one token.

### NEVER PRINT A CREDENTIAL VALUE. Fingerprint it instead.

**This is the rule that would have prevented more incidents than any other in this file, and it was
written after being broken by the agent that wrote the rest of the section.**

Printing a credential into your output writes it into the session transcript, permanently. Transcripts
persist on disk, are searchable, sit outside every `.gitignore`, and are far too large for anyone to
review. **A credential printed into a session is exposed, and no later cleanup reaches every copy.**

What it cost in the estate this came from: one agent printed a service-role key into a session and the
operator had to migrate a whole project's key system. Then the coordinating agent printed two account
tokens sixteen times while "fingerprinting them by eye", one of which reached a client's production
database. A scan of two weeks of transcripts then found **16 distinct credentials across 314 sessions**,
including service-role keys for five different projects and two private-key blocks. Git was watched;
this surface was not, so the leak simply moved and the metric said things were improving.

**Every question you actually want to answer about a credential can be answered from a hash:**

- *Is the value in this file the same as in that one?* Compare hashes.
- *Is this hardcoded literal the live password or the rotated one?* Compare hashes.
- *Which dashboard row is this token?* Match a hash prefix, or the provider's masked digits.
- *Did this credential leak?* Its hash appearing where it should not is the finding.

So: **hash, length, shape, and location are reportable. The value never is.** Not the whole value, not
the first eight characters, not "just this once to compare". If you need to identify a credential,
write the comparison in code and print the verdict, not the input.

**Two corollaries that are easy to miss:**

- **A tool's output is your output.** Piping a file that contains a credential through `cat`, `grep`,
  or a search tool prints it just as surely as echoing it. Filter before you print, not after.
- **Your own scan reports are a claims surface.** A security report that quotes the credential it
  found has created a second exposure in the act of documenting the first.

### Standing rules

- **Redaction at HEAD is cosmetic. Rotation is the only remedy**, and only the operator can perform
  it, because only the platform owner can invalidate a value.
- **A credential in a private repo is exposed to every collaborator that repo has ever had.** Private
  is not a mitigation.
- **No credential before its consumer exists.** An unused key cannot do anything useful, can leak,
  and starts a rotation clock. Create it when the thing that reads it exists.
- **Storage scope must not exceed blast radius.** An account-scoped token never lives in a
  per-project `.env.local`.
- **Tokens carry an expiry and are named by purpose and date**, never by tool. `cli-2026-08`, not
  `Claude`.
- **Identify which token leaked by fingerprint, not by age.** Dashboards show *last used*, not
  *created*, so "revoke anything older than the commit" silently fails.
- **A public artifact derived from client work is GENERATED, never anonymised.** Renaming real records
  leaves real structure, real amounts and real dates. **Enforcement is a build-failing grep of
  production terms, never a review pass**: substitution has demonstrably failed open (a find-replace
  mangled one term and left a real person's name in a shipped demo), and a reviewer skims what a
  grep does not.
- **Batch findings into one assembled list before escalating.** N findings arriving separately are N
  interruptions, and the recipient stops reading them. One list, triaged, with the ask stated once.

### Two scanner defects worth knowing before you trust a sweep

1. **`[ -d .git ]` skips git worktrees**, where `.git` is a *file*. A sweep reporting "20 repos
   scanned" silently excluded two working trees, one of which held a plaintext production password.
   Test `-e`.
2. **Scanning history answers per-repo, not per-branch.** A fix on one branch makes every branch look
   fixed. Two branches read the password from the environment while a third still hardcoded it in
   fifteen files, and the repo scanned clean.


## Row-level security: the three ways it silently fails

Every RLS failure found across this estate came from one of three causes, and **none of them looks like
a failure from inside the code.** All three passed casual review; two of them passed an automated scan.

### 1. A view without `security_invoker` reads straight past RLS

**This was the cause of every single leak found**, across three separate products. A Postgres view
defaults to executing with its OWNER's privileges, so RLS on the underlying table does not apply. The
table is locked correctly, the view ignores it, and the view is what the API exposes.

```sql
ALTER VIEW my_view SET (security_invoker = true);
```

**Audit it mechanically rather than by reading code**, because the defect is an absent option and absence
is invisible:

```sql
SELECT c.relname, c.reloptions
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'v' AND n.nspname = 'public'
  AND (c.reloptions IS NULL OR NOT ('security_invoker=true' = ANY(c.reloptions)));
```

Real cost: four views served 61 named employees, their hours, pay rates and gross wages to anonymous
callers for weeks, while the `employees` and `timesheets` tables beneath them were correctly locked.

### 2. RLS enabled with a permissive policy passes every "is RLS on?" check

A table with `rowsecurity = true` and a policy of `USING (true)` is world-readable. **Every audit that
asks whether RLS is enabled reports it as protected.** Read the policy predicate, never the flag:

```sql
SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies WHERE schemaname = 'public';
```

Treat `qual = 'true'` on a SELECT policy as a finding unless the table is deliberately public content.

### 3. Enabling RLS with no policies at all denies everything, which looks like working code

The mirror image, and it fails closed rather than open, so it surfaces as a mysterious empty list rather
than a breach. Worth knowing so nobody "fixes" it by adding `USING (true)` and creating defect 2.

### Verifying RLS: a zero is ambiguous, and a 204 means nothing

Two probe traps that produced a false all-clear and a false alarm in the same hour:

- **A zero-row anonymous response does not mean protected.** Re-probe with a privileged key. Anon 0 with
  privileged 445 means locked; **anon 0 with privileged 0 means the table is merely EMPTY and will leak
  the day it has data.** Report that state as unprotected, not safe.
- **Identical row counts across an unprivileged and a privileged read is the signature of RLS never
  running.** `276 = 276` filtered nothing. This equality is a faster and more reliable tell than reading
  policies.
- **A `DELETE` or `UPDATE` whose `WHERE` matches no rows returns success even when RLS forbids it**,
  because RLS filters rows rather than rejecting statements. **Never conclude "permitted" from that.**

**The only valid destructive-permission test is a canary:** insert a throwaway row with a privileged
connection, attempt the action as the unprivileged role **targeting that row by id**, check whether the
row still exists, then remove it yourself. Survival is proof of denial. Use
`Prefer: return=representation` so an empty array tells you zero rows matched the policy.

### RLS is not your authorization boundary if the server bypasses it

If server code connects with a direct Postgres pool (`new Pool({ connectionString: POSTGRES_URL })`)
rather than through the Supabase client, **those queries bypass RLS entirely.** The real boundary is then
the hand-written `WHERE user_id = $1` in every query, and **one omitted clause is a cross-tenant leak
that no database control will catch.** RLS remains worth having as defence in depth for the REST surface,
but know which one you are relying on. Where a server pool is the read path, treat every new query
touching user data as a security-relevant change rather than a feature change.

## Claims and public surfaces

Anything a client, employer, or prospect can read is a claims surface, and **the dangerous ones are
the ones that do not look like documents**: page copy, seed data, a dashboard's headline, a knowledge
folder an AI reads answers from, a metric in a marketing post. Fabrications land there precisely
because nobody treats them as claims while writing them.

**Internal surfaces count too.** A shared library doc describing a capability nobody re-verified
claimed a feature that did not exist; a module named `scrapers/` that actually held API clients
nearly put a false "we scrape" claim in front of a hiring manager. If another session or another
person will read it as fact, it is a claims surface — name modules for what they do, and never
describe a capability you have not exercised.

**The mechanism, not just the principle — figures carry provenance.** Every number on a
claim-producing surface is marked at the source: `[measured YYYY-MM-DD]`, `[estimated]`, or
`[from <source>]`. One canonical inventory holds the verified figures, and **the canonical source
wins over every downstream copy** — when a page, a prompt, or a post disagrees with it, the
downstream surface is the one that is wrong. Without this mechanism the principle is decoration:
the estate that wrote this rule watched wrong figures survive for months in job applications, a
public portfolio, and a live call-assistant prompt, because every copy looked equally authoritative.

- **Every figure on a public surface must be verifiable on request.** Dates from the repo, counts
  from the database, outcomes from the record. A build date off by a year reads as padding, not a
  typo, to the one reader who checks — and the reader who checks is the one you wanted.
- **Retired things speak in past tense, everywhere, the day they retire.** A dashboard that says
  "live" over a dead backend is a false claim with a URL. Check every copy field, not just the
  obvious one — long-form copy lives in different columns than summaries, and a half-corrected page
  is worse than an uncorrected one because it looks reviewed.
- **A public refusal is a constraint on what you may later build.** "We don't do X" in public copy
  binds the roadmap or costs credibility when X ships. Route refusals through the operator.
- **Announce when it goes public, or decide on the record not to.** A launch nobody announced and
  nobody decided to skip is a silent failure that looks like a plan.
- **Built-but-unexercised proves nothing.** Nothing gets promoted, listed, or claimed as working
  until it has been made to succeed on a real case and shown clean on a negative one — the exercise
  gate. "The scanner is installed" and "the scanner catches a planted secret" are different claims;
  only the second one is evidence.
- **The kill is a better story than the limp-along.** When something is retired on evidence, say so
  with the numbers: a pre-committed gate, the measurement, the verdict. It demonstrates judgement,
  which is rarer than construction.
- **The demo IS the onboarding.** A public repo leads with the cheapest path to seeing the thing
  work; any platform limitation is stated *after* that path and scoped to the subsystem it actually
  limits, not stamped over the whole project. Hosting an existing demo beats writing better prose
  about it.

## Current Phase

<!-- Running checklist of what's shipped + what's in flight. Keep refreshed. -->

- [ ] Phase 1: core scaffold
- [ ] Phase 2: feature set A
- [ ] Phase 3: feature set B

## Known Issues

<!-- Ongoing list of things that work but have rough edges. Update as they're addressed. -->

- None yet

## What's Wired vs Mock

### Wired (live data)

<!-- -->

### Still Mock

<!-- -->

## Key Workflows

### Docs

`docs/` is the source of truth. Update as conventions evolve. `docs/calls/` holds parsed call notes. See `docs/calls/README.md`.

### TODO

`TODO.md`: Active backlog + blocked items + future phase items. Mark `[~]` pending, `[x]` done.

### Skills

`.claude/skills/`: reference skills (conventions) + task skills (generators).

**Do not rely on a skill loading itself.** Claude Code moved to explicit invocation
(changelog v2.1.215), so a convention that used to apply unprompted may simply not.
Reference skills are therefore all `user-invocable: true`, and the rule is: **invoke the
relevant convention by name before writing code in its area.**

**Reference skills (invoke before working in their area):**

- `cli-first`: CLI tools + env files for third-party services
- `bobi-stack`: Docs, TODO, ops.sh workflow conventions
- `supabase-query-system`: Read path. Invoke before adding a query
- `supabase-mutations`: Write path. Invoke before adding a mutation or form

**Invocable slash commands:**

- `/new-query <table> [cols]`: generate a new query + registry entry
- `/new-mutation <action-table> [fields]`: generate a new mutation + registry entry

## Memory

`~/.claude/projects/{{PROJECT_DIR_SLUG}}/memory/` holds lessons learned across sessions. **Before any client-facing work, read these.**

Starter memory files live at `.claude/memory-templates/` in this repo. Copy them into the Claude memory folder when setting up the project for the first time. See that folder's `README.md` for how to use them.

Key memory categories:

- `session_history.md`: briefing for future sessions (what shipped, where chat archives live)
- `feedback_*.md`: lessons about how to communicate + what the client/team values
- `project_*.md`: current state notes that don't belong in committed docs (blocked items, DB state as-of-a-date, etc.)
- `user_*.md`: communication style + dynamics for specific people
- `reference_*.md`: credentials, test accounts, API keys (only what's safe to store locally)
