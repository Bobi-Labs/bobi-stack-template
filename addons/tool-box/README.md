# Tool Box

These are tools we've found and vetted. Do your own vetting.

A catalogue of 59 tools, sorted by work type and function. Each entry says in plain words what the tool does, which
kind of box uses it, what it costs, and its licence. Nine habits that suit any box are marked as strongly suggested.

## Install and remove

```bash
./ops.sh addons install tool-box
./ops.sh addons remove tool-box     # keeps the catalogue if you have edited it
```

Installing:

- copies `templates/docs/tools/catalogue.json` to `docs/tools/catalogue.json`;
- copies `skills/tool-box/` to `.claude/skills/tool-box/`;
- adds one line to the Add-ons section of `CLAUDE.md`, pointing at the skill.

It adds no permissions and relies on no outside service.

## The catalogue

| Field | What it means |
|---|---|
| `disclaimer` | Shown before anything else |
| `work_types`, `functions` | The two ways to browse, in display order |
| `box_types` | The kinds of box named in `used_by`, each with one line on what that box does |
| `id`, `name` | A stable key, and the name to show |
| `summary` | What the tool does, in plain words |
| `strongly_suggested` | `true` for the nine habits that suit any box |
| `work_type` | The kind of work it helps with |
| `function` | What it is: a skill, a code library, an app, a built-in feature, a checklist, a method or a reference |
| `used_by` | The kinds of box that would use it |
| `price` | Free, free with a paid tier, or included with Claude Code, and what costs money and who pays it |
| `licence` | The licence, in plain words when it limits use |
| `link` | The tool's own page, or `null` for a method with no home page |
| `status` | Always `vetted`: nothing else is listed |
| `code_reviewed` | `true` if a security review read its code. `false` for methods, checklists, references and built-in features, and for two established tools the review didn't cover: FFmpeg and Figma's own MCP server |
| `note` | A condition to know before you use it, or `null` |

## How entries were chosen

Every entry was ready to use when it was vetted, between late November and December 2026. Where there was code to
run, a security review read it first. Paid-only tools are left out. A tool with a paid tier or a
licence that limits use shows its terms on its entry. Prices and terms change, so check them before you rely on one.
