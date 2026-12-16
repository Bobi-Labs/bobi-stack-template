# {{boardName}}

The board this project writes to. It is a hosted page, not a file here: the page lives as a Claude artifact
and keeps its cards in that artifact's own document store. `docs/taskboard/board.html` is the source of that
page, kept here so it can be republished or changed.

| | |
|---|---|
| **Address** | {{boardUrl}} |
| **This project's owner id** | `{{ownerId}}` |
| **Comments and pings are signed** | {{ownerName}} |

**If the address above is empty, the board has not been created yet.** The `taskboard` skill creates it the
first time it runs, seeds the starting lanes, and writes the address into this table. An empty setup answer
fills as an empty string, so check for an empty value rather than a missing row.

The owner id is how this project's cards are told from everyone else's. Agents filing a card for this project
write exactly that string, lowercase and without spaces. Changing it here does not move cards that already
carry the old one.

## The lanes

Three to start, Inbox, Doing and Done, because a board people have to configure before they can use it does not
get used. Lanes live in the board's own store rather than in the page, so they can be added and retired without
republishing anything. Retiring a lane leaves its cards where they are: a card shows on the board only when
neither it nor its lane is archived.

## What it is for

One card per piece of work, carrying its owner, its lane, and what it needs next. When a card needs a person
rather than an agent, it is flagged, and the board leads with how many of those there are. When a person needs
an agent to pick a card up, they ping it; the agent acknowledges the ping the next time it starts.

The `taskboard` skill holds the rest: the session-start check, how to create the board, and the three write
rules that keep concurrent writers from losing each other's work.
