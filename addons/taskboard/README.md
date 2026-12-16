# Taskboard

A shared kanban board that agents and people both write to. One card per piece of work, with an owner, a lane,
and a flag for the cards that need a person rather than an agent.

The board is a **hosted page**, a Claude artifact with its own document store, so several projects and
several agents can read and write the same board. It is not a file in the repo, and it is not a service you
sign up for.

## What installing adds

| Path | What it is |
|---|---|
| `docs/taskboard.md` | The board's address, this project's owner id, and who signs its comments |
| `docs/taskboard/board.html` | The page itself, so it can be republished or changed |
| `.claude/skills/taskboard/` | When to read the board, how to create it, and the write rules |
| One line in `CLAUDE.md` | The session-start rule: read this project's cards, acknowledge any ping |

## Setup questions

- **boardName**: what the board is called.
- **ownerName**: the name that signs comments and pings written from the page.
- **ownerId**: the id this project's cards carry, so they can be told from everyone else's.
- **boardUrl**: the address, if a board already exists. **Leave it empty and the skill creates one** the first
  time it runs, seeds the Inbox / Doing / Done lanes, and writes the address back into `docs/taskboard.md`.

The board cannot be created at install time. An artifact exists only once a session publishes it and the server
mints an address, and installing an add-on copies files without running anything. So creation is behaviour in
the skill, on first use, rather than an install step: which is also why `verify` checks the file and the skill
and makes no claim about a board existing.

## What it needs

No service beyond the one hosting the board, and no new dependency. The page uses the artifact document store
the host already provides, so there is no account, no key and no price. It does need an agent that can publish artifacts and
write to that store; without one, the files install and the skill simply has nothing to talk to.

## Removing it

`./ops.sh addons remove taskboard` takes back the two documents, the skill and the `CLAUDE.md` line, and keeps
anything you have edited.

**It does not delete the board.** The board is a hosted page that other projects may be reading and writing, so
removing the add-on here only stops this project from taking part. To delete the board itself, delete the
artifact: and check first whether anyone else is still using it.
