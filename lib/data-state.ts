/**
 * The five states every data surface renders, decided in one place.
 *
 * A list with no rows can mean three different things, and each one needs a
 * different screen:
 *   - "nothing-yet":  the table really is empty. Offer to create the first one.
 *   - "filtered-out": rows exist, but the active filters hide all of them. Offer to clear the filters.
 *   - "failed":       the query errored. Say what failed and offer Retry. Never show a create button here.
 *
 * "failed" can only be told apart from "nothing-yet" if query functions THROW
 * on a Supabase error (the client returns errors instead of throwing). The
 * test in __tests__/data-state.test.ts enforces that for every file in
 * lib/queries/.
 *
 * What no client code can catch: row-level security hiding rows from a weaker
 * login returns fewer rows, not an error. "signed-out" covers the case where
 * there is no session at all; the rest belongs to the pre-launch check that
 * reads another user's row on purpose and expects nothing back.
 */

export type DataState = "loading" | "failed" | "signed-out" | "nothing-yet" | "filtered-out" | "ready";

export type DataStateInput = {
  /** TanStack Query's isPending: no data has arrived yet. */
  isPending: boolean;
  /** TanStack Query's isError. */
  isError: boolean;
  /** Rows to show, after filtering. Undefined while pending or failed. */
  rowCount: number | undefined;
  /** True when the user has narrowed the list with a search or filter. */
  filtersActive?: boolean;
  /** False when the surface needs a session and there is none. Omit for public data. */
  signedIn?: boolean;
};

export function getDataState({ isPending, isError, rowCount, filtersActive = false, signedIn }: DataStateInput): DataState {
  if (signedIn === false) return "signed-out";
  if (isError) return "failed";
  if (isPending || rowCount === undefined) return "loading";
  if (rowCount === 0) return filtersActive ? "filtered-out" : "nothing-yet";
  return "ready";
}
