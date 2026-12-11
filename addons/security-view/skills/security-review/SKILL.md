---
name: security-review
description: Keep docs/security/findings.json true. Use after a security scan, tool vetting, dependency alert, rule change or owner decision, and when asked to refresh the Security page.
---

# Keep the Security page true

The Security page only displays `docs/security/findings.json`. Update the file in the same turn as the work, then say in one line what changed. Never ask first.

Fields (all strings unless noted):
- `updated`, `owner`: today's date; the name on the page.
- `guarded[]`: `id`, `group`, `item`, `state` (`on`, `attention`, `off`). Say `off` when it is off; never leave a stale `on`.
- `checks[]`: `id`, `name`, `cadence` (`weekly`, `monthly`, `before first use`, `on alert`), `last_run` (the date it really ran), `result` (`clean`, `attention`, `failed`), `note`.
- `findings[]`: `id`, `title`, `severity` (`high`, `medium`, `low`), `status` (`open`, `fixed`, `accepted`), `where`, `found`, `next`, `owner_decision` (boolean: true when only the owner can decide).

Rules: plain words for a non-technical reader. No credential values, no real file paths, no names of third parties, nothing that would help an attacker. A result is `clean` only for what was actually checked; put the limits in `note`. Keep `fixed` findings for 30 days, then remove them.
