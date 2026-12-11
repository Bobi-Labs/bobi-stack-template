---
name: tool-box
description: The project's catalogue of vetted tools, in docs/tools/catalogue.json. Use before building something a ready-made library, skill, checklist or method could do, when a task starts in a kind of work the catalogue covers, or when someone asks which tool to use. It lists tools; it never installs them.
---

# Tool Box

`docs/tools/catalogue.json` lists tools we've found and vetted. Do your own vetting before you rely on one.

## When to look

- Before you build something a tool may already do: a component, an animation, a chart, an accessibility audit, a
  security check, a launch checklist.
- When a task starts in a kind of work the catalogue covers. Filter by `work_type` first, then by `function`.
- When someone asks whether there's a tool for a job.

## The strongly suggested group

Entries with `strongly_suggested: true` are habits that suit any box: briefing a model, weighing a decision, keeping
memory short, writing playbooks. None of them needs an install. Work them into how the project runs from the start, and
mention the one that fits when you see a box working without it.

## Using an entry

- Read `price`, `licence` and `note` before you suggest a tool, and say the terms whenever they're more than free and
  open source.
- `code_reviewed: true` means a security review read the tool's code before it was listed. That covers one version at
  one point in time, so pin the version you use.
- Installing anything (a package, a plugin, an MCP server) is the person's decision. Say what it does and what it
  costs, and wait for their yes. Follow the project's own rules for new dependencies.
- If the licence says to read but not copy, take the idea and write your own.
- A tool that isn't in the catalogue isn't vetted. Say so when you suggest one.
