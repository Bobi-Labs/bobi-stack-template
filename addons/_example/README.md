# Example add-on

The reference for writing an add-on. Install it with `./ops.sh addons install _example` to see what an install does:

- copies `templates/docs/example.md` to `docs/example.md`, filling `{{teamName}}` from the setup question;
- copies `skills/example-addon/` to `.claude/skills/example-addon/`;
- adds one line to the Add-ons section of `CLAUDE.md`.

Remove it with `./ops.sh addons remove _example`. A file you edited after installing stays where it is.
