# Where every file in components/ui came from

Every file in this folder has a row here: where it came from, the exact version or commit, and the licence as read
at the source. `__tests__/ui-sources.test.ts` fails the test run on any file without a row, so code of unknown
origin can't slip in.

**Components come in by copy only, never by the shadcn CLI** (`add`, `init`, `diff`, its MCP server, or any
community registry). `components.json` stays for editor tooling, not as an invitation to run the CLI. To add or
upgrade one: copy the file from `shadcn-ui/ui` at a pinned commit, check its `git hash-object` against that commit's
blob, change only the import lines, and add a row below. A newer commit is a new security ask.

Only permissively licensed code belongs here (MIT, Apache-2.0, ISC, BSD). Code bought under a licence that forbids
redistribution (paid component packs, "Pro" tiers) never goes into this template, because the template is public.

| File | Source | Version or commit | Licence | Changed from the original? |
|---|---|---|---|---|
| `badge.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/badge.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `breadcrumb.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/breadcrumb.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `button.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/button.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `calendar.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/calendar.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `card.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/card.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `checkbox.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/checkbox.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `command.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/command.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `dialog.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/dialog.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `dropdown-menu.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/dropdown-menu.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `field.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/field.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `input.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/input.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `label.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/label.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `popover.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/popover.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `select.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/select.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `separator.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/separator.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `sheet.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/sheet.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `sidebar.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/sidebar.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `skeleton.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/skeleton.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `sonner.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/sonner.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `table.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/table.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `tabs.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/tabs.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `textarea.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/textarea.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |
| `tooltip.tsx` | `shadcn-ui/ui` `apps/v4/registry/new-york-v4/ui/tooltip.tsx` | `0e5b2e6` (`0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, under release shadcn@4.23.1) | MIT | imports only: `cn` from `@/lib/utils`, Radix from the per-component `@radix-ui/react-*` packages, sibling paths to `@/components/ui` |

**Dependencies these files use, and their licences:** `@radix-ui/react-*` (MIT), `class-variance-authority`
(Apache-2.0), `lucide-react` (ISC), `sonner` (MIT), `next-themes` (MIT), `clsx` and `tailwind-merge` (MIT, via
`lib/utils`). Copied and hash-checked 2026-11-29 after a security review of the copy route.

**Outside this folder:** `components/data-table/` is our own code built on `@tanstack/react-table` 8.21.3 (MIT),
pinned exact. `hooks/use-mobile.ts` is copied unchanged from `apps/v4/registry/new-york-v4/hooks/use-mobile.ts` at
`0e5b2e6` (MIT), for the sidebar. `command.tsx` needs `cmdk` 1.1.1 (MIT), pinned exact. `calendar.tsx` needs `react-day-picker` 9.14.0 (MIT),
pinned exact and kept on v9 because this copy targets v9's API. It brings `@date-fns/tz`, `date-fns-jalali` and
`@tabby_ai/hijri-converter` (all MIT, no install scripts); the last two back optional calendar systems we don't import.

**Two upstream lint exceptions**, scoped by file in `eslint.config.mjs` rather than patched here:
`sidebar.tsx`'s `SidebarMenuSkeleton` picks a random width during render, so render it only on the client or
the server and browser widths will differ; `hooks/use-mobile.ts` sets state inside an effect, which costs one
extra render on load.

**The sidebar sets one cookie**, `sidebar_state` (open or collapsed, seven days, no identifier), so the layout can
render the sidebar the way the user left it. It is a preference, set only when the user toggles the sidebar. If your
privacy notice lists cookies, list it.
