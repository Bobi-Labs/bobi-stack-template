# Opt-in tools

Moved from CLAUDE.md. Read when the project uses Google Drive, the daily test suite, or when the owner shares images.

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
