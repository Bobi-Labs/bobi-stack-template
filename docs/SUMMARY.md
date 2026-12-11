# Summary

[Home](index.md)

---

# Getting Started

- [Starting a new project](starting-a-new-project.md): full walkthrough from clone to first deploy
- [Migrating an existing project](migrating-an-existing-project.md): audit-first adoption prompt for in-flight work
- [New project setup](new-project-setup.md): step-by-step setup walkthrough

# Conventions

- [Call notes format](calls/README.md): parsed transcripts + raw-vs-committed split
- [Contributing](../CONTRIBUTING.md): new-project ritual + template-evolution ritual
- [Changelog](../CHANGELOG.md): date-keyed template evolution + deferred-by-design decisions

# Rules on demand

Each is pointed to from a "Read before" line in CLAUDE.md.

- [Architecture and project structure](architecture.md)
- [Project status](project-status.md): phase, known issues, wired vs mock
- [Security: triage, probing and credentials](security.md)
- [Row-level security failure modes](rls-failure-modes.md)
- [Verification](verification.md): check the instrument, not just the result
- [Working with the project owner](working-with-the-owner.md)
- [Claims and public surfaces](claims-and-public-surfaces.md)
- [Opt-in tools](opt-in-tools.md): Drive CLI, daily test suite, sharing images
- [CLAUDE.md slimming map](claude-md-slimming-map.md)

# Recipes

- [Security and failure modes](recipes/security-and-failure-modes.md). **Read this one**: the five habits behind a live bypass, the 19-item checklist, and what `./ops.sh audit-security` enforces

- [Multi-session orchestration](recipes/multi-session-orchestration.md): the umbrella pattern for many repos + many Claude sessions; includes adoption steps
- [Umbrella starter files](recipes/umbrella-starter/README.template.md): copy-paste protocol README, log + changelog templates, CLAUDE.md blocks
- [Source-only workspace packages](recipes/source-only-packages.md). Sharing code across apps without a build step: consumer requirements, third-party CSS, the smoke-build rule

<!-- Add project-specific docs as the project grows:
- [Auth & Roles](auth-and-roles.md)
-->
