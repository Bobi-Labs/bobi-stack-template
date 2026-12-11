import * as React from "react";
import { AlertCircle, FilterX, LogIn, Plus, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DataState as DataStateKind } from "@/lib/data-state";
import { cn } from "@/lib/utils";

type DataStateProps = {
  /** From getDataState() in lib/data-state.ts. */
  state: DataStateKind;
  /** Plural noun for what the surface lists, e.g. "invoices". Used in every message. */
  resource: string;
  /** Rendered when state is "ready". */
  children: React.ReactNode;
  /** Shown while loading. Shape it like the real content; defaults to three bars. */
  skeleton?: React.ReactNode;
  /** The error from the query, shown under the failure message. */
  error?: unknown;
  onRetry?: () => void;
  onCreate?: () => void;
  onClearFilters?: () => void;
  onSignIn?: () => void;
  className?: string;
};

/**
 * Renders the one screen that matches the state. The three "no rows" screens never look alike:
 * nothing yet offers create, filtered out offers to clear the filters, and failed offers Retry
 * and never a create button.
 */
export function DataState({
  state,
  resource,
  children,
  skeleton,
  error,
  onRetry,
  onCreate,
  onClearFilters,
  onSignIn,
  className,
}: DataStateProps) {
  if (state === "ready") return <>{children}</>;

  if (state === "loading") {
    return (
      <div aria-busy="true" aria-label={`Loading ${resource}`} className={cn("space-y-3", className)}>
        {skeleton ?? [0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
      </div>
    );
  }

  const panels = {
    failed: {
      icon: AlertCircle,
      title: `Couldn't load ${resource}`,
      body: errorMessage(error) ?? "Something went wrong on the way. Nothing was changed.",
      action: onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw /> Try again
        </Button>
      ),
    },
    "signed-out": {
      icon: LogIn,
      title: `Sign in to see your ${resource}`,
      body: "This list is only shown to signed-in users.",
      action: onSignIn && (
        <Button onClick={onSignIn}>
          <LogIn /> Sign in
        </Button>
      ),
    },
    "nothing-yet": {
      icon: Plus,
      title: `No ${resource} yet`,
      body: `When you add ${resource}, they'll show up here.`,
      action: onCreate && (
        <Button onClick={onCreate}>
          <Plus /> Add the first one
        </Button>
      ),
    },
    "filtered-out": {
      icon: FilterX,
      title: `No ${resource} match these filters`,
      body: `There are ${resource}, but the current search or filters hide all of them.`,
      action: onClearFilters && (
        <Button variant="outline" onClick={onClearFilters}>
          <FilterX /> Clear filters
        </Button>
      ),
    },
  } as const;

  const { icon: Icon, title, body, action } = panels[state];

  return (
    <div
      role={state === "failed" ? "alert" : "status"}
      data-state={state}
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-12 text-center",
        state === "failed" && "border-destructive/50",
        className,
      )}
    >
      <Icon className={cn("size-8 text-muted-foreground", state === "failed" && "text-destructive")} aria-hidden />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      {action}
    </div>
  );
}

function errorMessage(error: unknown): string | undefined {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return undefined;
}
