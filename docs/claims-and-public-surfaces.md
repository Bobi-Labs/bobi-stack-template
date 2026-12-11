# Claims and public surfaces

Moved from CLAUDE.md. Read before you write or change anything a client, employer, prospect or another session will read as fact: page copy, seed data, dashboards, knowledge folders, posts, READMEs, module names.

Anything a client, employer, or prospect can read is a claims surface, and **the dangerous ones are
the ones that do not look like documents**: page copy, seed data, a dashboard's headline, a knowledge
folder an AI reads answers from, a metric in a marketing post. Fabrications land there precisely
because nobody treats them as claims while writing them.

**Internal surfaces count too.** A shared library doc describing a capability nobody re-verified
claimed a feature that did not exist; a module named `scrapers/` that actually held API clients
nearly put a false "we scrape" claim in front of a hiring manager. If another session or another
person will read it as fact, it is a claims surface: name modules for what they do, and never
describe a capability you have not exercised.

**The mechanism, not just the principle: figures carry provenance.** Every number on a
claim-producing surface is marked at the source: `[measured YYYY-MM-DD]`, `[estimated]`, or
`[from <source>]`. One canonical inventory holds the verified figures, and **the canonical source
wins over every downstream copy**: when a page, a prompt, or a post disagrees with it, the
downstream surface is the one that is wrong. Without this mechanism the principle is decoration:
wrong figures survive for months across pages, prompts and posts, because every copy looks equally
authoritative.

- **Every figure on a public surface must be verifiable on request.** Dates from the repo, counts
  from the database, outcomes from the record. A build date off by a year reads as padding, not a
  typo, to the one reader who checks, and the reader who checks is the one you wanted.
- **Retired things speak in past tense, everywhere, the day they retire.** A dashboard that says
  "live" over a dead backend is a false claim with a URL. Check every copy field, not just the
  obvious one: long-form copy lives in different columns than summaries, and a half-corrected page
  is worse than an uncorrected one because it looks reviewed.
- **A public refusal is a constraint on what you may later build.** "We don't do X" in public copy
  binds the roadmap or costs credibility when X ships. Route refusals through the owner.
- **Announce when it goes public, or decide on the record not to.** A launch nobody announced and
  nobody decided to skip is a silent failure that looks like a plan.
- **Built-but-unexercised proves nothing.** Nothing gets promoted, listed, or claimed as working
  until it has been made to succeed on a real case and shown clean on a negative one: the exercise
  gate. "The scanner is installed" and "the scanner catches a planted secret" are different claims;
  only the second one is evidence.
- **The kill is a better story than the limp-along.** When something is retired on evidence, say so
  with the numbers: a pre-committed gate, the measurement, the verdict. It demonstrates judgement,
  which is rarer than construction.
- **The demo IS the onboarding.** A public repo leads with the cheapest path to seeing the thing
  work; any platform limitation is stated *after* that path and scoped to the subsystem it actually
  limits, not stamped over the whole project. Hosting an existing demo beats writing better prose
  about it.
