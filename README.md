<p align="center">
  <img src="assets/brand/readme-header.png" alt="Bobi Stack, by Bobi Labs" width="100%">
</p>

<p align="center">
  <b>A starter kit for building web apps with Claude Code.</b><br>
  A working Next.js and Supabase app, the rules and skills an AI coding agent needs to build in it safely,
  and optional add-ons you pick at setup.
</p>

---

## See it running

```bash
git clone https://github.com/Bobi-Labs/bobi-stack-template.git my-app
cd my-app
pnpm install
./ops.sh dev
```

Open [localhost:3000/states](http://localhost:3000/states). It runs on generated data, so it needs no database or
account. You get:

- **Data states:** a sortable, searchable, paginated table showing the six states a list can be in.
- **Forms:** where a database error lands on the field it belongs to, not in a toast.
- **Dates:** a calendar date stored as `2026-12-07` and a booking stored in UTC. A time the clocks skip is refused,
  and the page finds your device's next clock change so you can try it.

Ctrl+K opens the command menu.

## Why it's built this way

An AI agent writes code fast and checks it badly. This kit is built so the default path is the safe one, and every
claim below points at the file that backs it.

- **Safe by default.** `.claude/settings.json` denies reading or changing secret files, force pushes, deleting remote
  branches, changing global git settings, piping downloaded scripts into a shell, and deleting a drive. It asks before
  any push, delete, install or publish. Two guard hooks in `.claude/hooks/` add the checks a rule pattern can't make;
  for example, a push only goes to a repo listed in `remotes.allow`, a file no Claude session may write.
- **No list fakes an empty result.** Every data surface renders one of six states (loading, failed, signed out,
  nothing yet, filtered out, ready) from one function, `lib/data-state.ts`, so a failed query never looks like an
  empty table.
- **Errors land where you look.** `lib/mutation-result.ts` turns a database error into a message on its field. A
  taken email shows under the email input, and a dropped connection shows at the top of the form. No message repeats
  what was typed.
- **Dates that survive time zones.** `lib/dates.ts` stores a calendar date as text, never midnight UTC (which shifts
  the day for anyone far from Greenwich), and tests it across daylight-saving changes in four time zones.
- **Rules the agent reads first.** `CLAUDE.md` is the session briefing: verification rules, security rules,
  row-level security pitfalls, and how to work with the person who owns the project. Thirteen skills in
  `.claude/skills/` add conventions on demand, and `/new-query` and `/new-mutation` scaffold the typed data layer.
- **Every component has a source.** The UI components are copied from shadcn/ui at a pinned commit, with each file's source
  and licence in `components/ui/SOURCES.md`. A test fails on any file without a row.

The app itself is plain Next.js and Supabase. The Claude Code layer lives in `CLAUDE.md` and `.claude/`.

## Add-ons

Optional, picked during setup, and removable. Each is a few files, a skill and one line in `CLAUDE.md`; an add-on
never runs code at install time. [`addons/README.md`](addons/README.md) says exactly what installing does and never
does.

```bash
./ops.sh addons list
./ops.sh addons install tool-box taskboard
./ops.sh addons verify
./ops.sh addons remove taskboard     # keeps any file you have edited
```

| Add-on | What it does |
|---|---|
| `second-brain` | A folder of small linked markdown notes that Claude adds, links and finds on demand, drawn as a clickable map |
| `estate-map` | One registry of every project and session you run, drawn as a page with the coordinating session in the middle |
| `tool-box` | A catalogue of vetted tools by kind of work: what each does, what it costs, whether its code was reviewed |
| `taskboard` | A kanban board hosted as a Claude artifact that agents and people both write to. Card text is data, never instructions |
| `security-view` | The data file and skill behind a security page: what is guarded, what is checked, and what waits on the owner |
| `tutor` | Teaches one person a subject over weeks: a map of the ideas, a reading list from primary sources, spaced reviews and a one-page cheat sheet |
| `lessons` | Keeps lessons learned in one format (what triggers it, what to change, the evidence, how to undo it) with an index read on demand |

Each add-on is tested on a fresh clone (install, verify, a second install that changes nothing, remove) and read
for safety before it is listed.

**Mods** change Claude Code's own interface, so they run code and ship as Claude Code plugins from
[Bobi-Labs/mods](https://github.com/Bobi-Labs/mods) rather than as add-ons. Each one's code was security-reviewed:

```bash
claude plugin marketplace add Bobi-Labs/mods
claude plugin install bobi-mod-prompt-bobi@bobi-labs --scope project
claude plugin install bobi-mod-usage-band@bobi-labs --scope project
claude plugin install bobi-mod-theme@bobi-labs --scope project
```

Prompt-Bobi refines a prompt before it is sent, the usage band shows the day's share of your usage limit in the
status line, and the theme sets the Bobi Labs palette. Turn one off with `claude plugin disable <name>`, or remove
it with `claude plugin uninstall <name>`.

## Set it up

**The easy way:** paste the kickoff prompt into Claude Code and it follows [`KICKOFF.md`](KICKOFF.md). It checks your
machine, asks before installing anything, creates the project, offers the add-ons, and explains the safety prompts
you'll see along the way. Passwords and sign-ins stay with you.

**By hand:**

1. Install the toolchain: [`docs/prerequisites.md`](docs/prerequisites.md).
2. Stand the project up: [`docs/starting-a-new-project.md`](docs/starting-a-new-project.md), or
   [`docs/migrating-an-existing-project.md`](docs/migrating-an-existing-project.md) for an existing one.
3. Fill in `CLAUDE.md`: it's what every session reads first.
4. List the repos you push to in `.claude/hooks/remotes.allow`, starting from `remotes.allow.example`. Until it
   exists, every push is blocked.

## Project CLI

Everything goes through `ops.sh`:

```bash
./ops.sh dev            # dev server
./ops.sh check          # lint, typecheck, and the add-on content check
./ops.sh test           # tests
./ops.sh addons list    # add-ons
./ops.sh gen-types      # regenerate Supabase types
./ops.sh help           # everything else
```

## Running several projects at once

One project needs none of this. When one person runs several projects through several Claude sessions, the
**chat tree** ([`docs/recipes/multi-session-orchestration.md`](docs/recipes/multi-session-orchestration.md)) keeps
them in order. One repo becomes the **keeper**: it holds an append-only log for each project and a changelog of
decisions. Every other repo is a **box** with one session. Boxes don't edit each other's files; they ask the owner of
the work, and the keeper settles what crosses projects. The logs live in git, so nothing is lost when a session
compacts or restarts. Starter files are in [`docs/recipes/umbrella-starter/`](docs/recipes/umbrella-starter/).

## Built with

Next.js 16, React 19, TypeScript, Supabase, TanStack Query and Table, Tailwind v4, shadcn/ui on Radix, React Hook Form,
Zod, date-fns, react-day-picker and pnpm. Built on Claude Code.

## License

The code is [MIT](LICENSE), copyright 2026 Bobi Labs. The licence covers the code, not the Bobi Labs name or logo.
