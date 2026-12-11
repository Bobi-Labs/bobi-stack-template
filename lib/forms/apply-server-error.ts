import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import type { MutationError } from "@/lib/mutation-result";

/** Where errors that belong to no single field live. Render it with <FormServerError />. */
export const SERVER_ERROR = "root.server" as const;

/**
 * Puts a failed mutation's error where the user will look: on its field when it has one this form
 * knows, otherwise at the top of the form. Returns the field it landed on, so a multi-step form can
 * move to the step that holds it.
 */
export function applyServerError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: MutationError,
  options: { focus?: boolean } = {},
): Path<T> | null {
  const field = error.field as Path<T> | undefined;
  if (field && form.getValues(field) !== undefined) {
    form.setError(field, { type: "server", message: error.message }, { shouldFocus: options.focus ?? true });
    return field;
  }
  form.setError(SERVER_ERROR, { type: "server", message: error.message });
  return null;
}
