# Architecture and project structure

Moved from CLAUDE.md. Read before you add a route, table, query, mutation, role or tenant, or before you move files. The data layer conventions also live in the `supabase-query-system` and `supabase-mutations` skills.

## Project Structure

```
app/
  globals.css            # Dark theme, custom CSS vars
  layout.tsx             # Root layout with providers
  page.tsx               # Entry point
  provider.tsx           # QueryClientProvider setup
  api/                   # API routes

components/
  pages/                 # Page-level view components
  ui/                    # shadcn/ui primitives, copied at a pinned commit (see ui/SOURCES.md); never via the CLI

hooks/
  use-client-query.ts    # Type-safe query hook (registry-paired)
  use-client-mutation.ts # Type-safe mutation hook (registry + auto-invalidation)

lib/
  query-keys.ts          # Centralized query key factories
  queries/               # Read functions + index registry
  mutations/             # Write functions + index registry
  schemas/               # Zod schemas (shared by forms + mutations)
  supabase/
    client.ts            # Browser Supabase client (createBrowserClient<Database>)
    server.ts            # Server Supabase client + admin client (bypasses RLS)
    database.types.ts    # Auto-generated DB types (./ops.sh gen-types)
  utils.ts               # cn() helper

scripts/                 # (opt-in) Drive CLI, doc pullers, seed scripts
lib/tests/               # (opt-in) Daily test suite harness

docs/
  README.md              # Docs conventions
  calls/                 # Parsed call notes (one per call)
  ...                    # Domain + architecture docs

.claude/
  skills/                # Project conventions + slash commands
  memory-templates/      # Reference memory files for /~/.claude/projects/.../memory/

CLAUDE.md                # ← THIS FILE
TODO.md                  # Backlog + blockers + future phase items
README.md                # Repo readme
ops.sh                   # Project CLI
```

## Architecture

### Data Layer (Supabase + TanStack Query)

Reads and writes flow through registries paired with typed hooks:

**Reads:**
```
Component → useClientQuery("name") → registry → Supabase SDK → RLS → TanStack cache → render
```

**Writes:**
```
Form → React Hook Form + Zod → useClientMutation("name") → registry → Supabase SDK → RLS → auto-invalidate queries
```

Key files:
- `lib/query-keys.ts`: Centralized key factories, shared by reads and writes
- `lib/queries/index.ts`: Registry pairing keys with query functions
- `lib/mutations/index.ts`: Registry pairing mutation fns with invalidation keys
- `hooks/use-client-query.ts`: Read hook, enforces registry
- `hooks/use-client-mutation.ts`: Write hook, enforces registry + auto-invalidation

DB types flow end-to-end: schema → generated types → SDK → query fn → registry → hook → component. No manual type definitions for DB data.

### Role System

<!-- Fill in per-project. Example below from a typical multi-role client app. -->

| Role | Sees | Hard Restriction |
|------|------|------------------|
| Admin | Everything | None |
| {{Role2}} | {{Scope}} | {{Restriction}} |

### Two-tenant / Multi-company (optional)

<!-- If the project has multiple tenants sharing one DB, document the filtering rule here. Otherwise delete this section. -->
