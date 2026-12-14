# Add-ons

Optional packages a project picks at setup. The core works without any of them; each one adds a capability and can be
taken out again.

```bash
./ops.sh addons list                       # what's here, and what's installed
./ops.sh addons install <id> [<id>...]     # --set key=value answers a setup question; --dry-run writes nothing
./ops.sh addons verify                     # exits 1 if any installed add-on is incomplete
./ops.sh addons remove <id>                # keeps any file you have edited
```

## What installing does, and what it never does

An add-on is data, not a program. Installing one:

- copies the files it lists, filling `{{placeholders}}` from its setup questions;
- copies its skills to `.claude/skills/` and its commands to `.claude/commands/`;
- adds one line to the Add-ons section of `CLAUDE.md`, pointing at its skill;
- adds any permission rules it declares to `.claude/settings.json`;
- records every file it wrote, with a hash, in `.bobi/addons.lock.json`.

It never fetches anything, never runs code from the add-on, never writes settings, hooks, `CLAUDE.md`, env files or
`package.json` directly, and never overwrites a file you have edited. A rule that **widens** what the agent may do
(`allow`) needs `--allow-permissions`, so you read it first. Rules that narrow it (`ask`, `deny`) apply as declared.

Running install twice changes nothing. Removing an add-on takes back exactly what it added and keeps your edits.

## Writing one

Copy `addons/_example/` and rename the folder. The folder name is the add-on's `id`.

```
addons/<id>/
  .claude-plugin/plugin.json   name, version, description, license
  addon.json                   the manifest below
  skills/<name>/SKILL.md       behaviour, loaded when relevant
  commands/<name>.md           optional slash commands
  templates/...                files to copy into the project
  README.md                    what it is, what it changes, how to remove it
```

`addon.json`:

| Field | Required | What it is |
|---|---|---|
| `id` | yes | Same as the folder name |
| `name`, `summary` | yes | Shown in setup and in `addons list` |
| `version` | yes | `x.y.z` |
| `requires` | no | `{ "core": ">=2.0.0", "addons": ["other-id"] }`. Prerequisites install first |
| `asks` | no | `[{ "key", "question", "default" }]`: setup questions. Keys are camelCase (`teamName`). `{{key}}` is filled in text files, `files[].to`, `claudeMdLine`, `permissions` and `verify` |
| `files` | no | `[{ "from": "templates/x.md", "to": "docs/x.md" }]` |
| `claudeMdLine` | no | One line. Behaviour belongs in a skill, not in always-on text |
| `permissions` | no | `{ "allow": [], "ask": [], "deny": [] }` |
| `needs` | no | Outside services it relies on: `[{ "name", "price", "terms", "url" }]`. `price` says free, paid or free with a paid tier, and who pays; `terms` says what you may do with it. An empty list means nothing outside |
| `verify` | no | `[{ "file": "docs/x.md" }, { "skill": "name" }]`: must exist after install |

Rules:

- **Content-free.** No real names, projects, paths, figures or keys. `./ops.sh check` fails on them. A word list
  can't catch prose about a person, though: a comment that describes how one real owner works passes every grep.
  So before an add-on is first published, someone reads every file it ships, comments included, and rewrites any
  passage about a real person or setup into terms that fit anyone.
- **No hooks and no runnable files in skills or commands.** Anything that runs code (a hook, a status line, a
  panel) is a Claude Code plugin instead: it installs with `claude plugin install`, after a security review of its
  code. Scripts the add-on's skill tells the agent to run go under `templates/`, with a narrow `allow` rule for
  exactly that command.
- **No symlinks, and plain file names:** letters, digits, `.`, `_`, `-`, spaces inside a name, and `/`.
- **No new dependencies** without a security review.
- **Exercised before it's listed:** on a fresh clone, run `./ops.sh addons install <id>`, `./ops.sh addons verify`,
  the install again (every line `unchanged`), `./ops.sh addons remove <id>` and `./ops.sh check-addons`, and keep the
  output. These need only Node. `./ops.sh check` also runs lint and typecheck, so run `pnpm install` first, or it
  fails for reasons that have nothing to do with your add-on.

Folders starting with `_` are references and never show in `addons list`.
