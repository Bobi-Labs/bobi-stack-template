# Verification: check the instrument, not just the result

Moved from CLAUDE.md. Read before you report any result you did not watch happen, and before you trust a negative from grep, curl, WebFetch, a scanner or an audit.

**The largest single source of wasted work in this project has not been bad code. It has been
trusting a tool that was lying.** Nine separate incidents, one shape. Read this before reporting any
result you did not watch happen.

### The rule

> **For anything the owner must reproduce on screen, open it. For anything a tool reports, ask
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

One component can hold every tab's markup. Attributing a table to the wrong tab sends the owner
hunting for a screen that does not exist.

If they have to click it, open it first.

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
