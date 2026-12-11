# Security: triage, probing and credential handling

Moved from CLAUDE.md. Read the moment you find a credential, key, token or password, together with `docs/SECURITY-DECISIONS.md`. The hard lines also stay in CLAUDE.md.

**Read `docs/SECURITY-DECISIONS.md` at the moment you find a credential, not at session start.**

### Triage before you escalate: sort by role, not by count

Skipping this step does not merely create noise. **It inverts priority**: thirty harmless findings
arrive as an emergency while the one credential that reaches personal data sits untriaged.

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
serious credential a scan is likely to find is a plaintext database password, which scanners file
under their noisiest rule.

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

What it costs: one service-role key printed into a session can mean migrating a whole project's key
system. "Fingerprinting by eye" prints the value just as surely. A scan of agent transcripts typically
turns up far more credentials than a scan of git, because git is watched and this surface is not, so
the leak simply moves while the metric says things are improving.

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

- **Redaction at HEAD is cosmetic. Rotation is the only remedy**, and only the account owner can
  perform it, because only the platform owner can invalidate a value.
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
