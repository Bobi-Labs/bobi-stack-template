import { useQuery } from "@tanstack/react-query";
import { queries, type QueryName } from "@/lib/queries";

type QueryFn<K extends QueryName> = (typeof queries)[K]["fn"];
type QueryResult<K extends QueryName> = Awaited<ReturnType<QueryFn<K>>>;

/** How long one attempt may take before it counts as failed. A read slower than this is broken, not slow. */
export const QUERY_TIMEOUT_MS = 10_000;

export class QueryTimeoutError extends Error {
  constructor(ms: number) {
    super(`The query took longer than ${ms / 1000} seconds.`);
    this.name = "QueryTimeoutError";
  }
}

/**
 * Rejects if `promise` hasn't settled within `ms`, so a hung request ends in the failed state instead of leaving the
 * skeleton up forever. The request itself is not cancelled; its late answer is ignored.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number = QUERY_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new QueryTimeoutError(ms)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Type-safe query hook. Pick a registered query name and the hook
 * calls the paired key factory + query function automatically.
 * Return type is inferred from the query function's return type.
 *
 * useClientQuery("items")          // data is typed from DB schema
 * useClientQuery("items", id)      // params are type-checked
 *
 * Each attempt times out after QUERY_TIMEOUT_MS and is retried once, so a query that never answers reaches the
 * failed state in about 21 seconds rather than never.
 */
export default function useClientQuery<K extends QueryName>(
  name: K,
  ...args: Parameters<(typeof queries)[K]["key"]>
) {
  const { key, fn } = queries[name];

  return useQuery<QueryResult<K>>({
    queryKey: [...(key as (...a: unknown[]) => readonly unknown[])(...args)],
    queryFn: () => withTimeout((fn as (...a: unknown[]) => Promise<QueryResult<K>>)(...args)),
    retry: 1,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000,   // 10 minutes
  });
}
