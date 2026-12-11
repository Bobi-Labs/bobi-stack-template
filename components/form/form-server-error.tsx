"use client";

import { CircleAlert } from "lucide-react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

/**
 * The error that belongs to no single field: a dropped connection, a permission refusal. Put it above
 * the submit button. It announces itself, so a screen reader hears why nothing happened.
 */
export function FormServerError<T extends FieldValues>({ form }: { form: UseFormReturn<T> }) {
  const message = form.formState.errors.root?.server?.message;
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
