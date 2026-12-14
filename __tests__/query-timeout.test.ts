/**
 * A query that never answers must end in the failed state, not leave the skeleton up forever.
 *
 * Run: ./ops.sh test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QUERY_TIMEOUT_MS, QueryTimeoutError, withTimeout } from "@/hooks/use-client-query";

describe("withTimeout", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("rejects a request that never answers once the limit passes", async () => {
    const hung = new Promise<never>(() => {});
    const result = withTimeout(hung, 1_000);
    const caught = result.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(1_000);
    const error = await caught;
    expect(error).toBeInstanceOf(QueryTimeoutError);
    expect((error as Error).message).toBe("The query took longer than 1 seconds.");
  });

  it("does not reject before the limit", async () => {
    let settled = false;
    withTimeout(new Promise<never>(() => {}), 1_000).catch(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(999);
    expect(settled).toBe(false);
  });

  it("passes through an answer that arrives in time", async () => {
    const quick = new Promise<string>((resolve) => setTimeout(() => resolve("rows"), 500));
    const result = withTimeout(quick, 1_000);
    await vi.advanceTimersByTimeAsync(500);
    await expect(result).resolves.toBe("rows");
  });

  it("passes through the query's own error unchanged", async () => {
    const failing = Promise.reject(new Error("permission denied"));
    await expect(withTimeout(failing, 1_000)).rejects.toThrow("permission denied");
  });

  it("clears its timer once the query settles", async () => {
    await withTimeout(Promise.resolve(1), 1_000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("defaults to ten seconds", () => {
    expect(QUERY_TIMEOUT_MS).toBe(10_000);
  });
});
