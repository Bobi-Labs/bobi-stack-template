/**
 * What every mutation function returns, and how a database error becomes something a form can show.
 *
 * Mutation functions never throw. They return a MutationResult, and a failure carries the form field it
 * belongs to when the database told us which column broke. A unique violation on `email` lands on the
 * email field, not in a toast the user has to connect to the field themselves.
 */

export type MutationError = {
  /** Safe to show the user. Never contains the submitted value or raw database text. */
  message: string;
  /** Postgres or PostgREST code, for logs and tests. */
  code?: string;
  /** The form field this error belongs to. Undefined means it belongs to the whole form. */
  field?: string;
};

export type MutationResult<T> = { success: true; data: T } | { success: false; error: MutationError };

/** The shape of a Supabase (PostgREST) error. Anything else, a network failure included, also fits. */
export type DbError = { code?: string; message?: string; details?: string | null };

/**
 * Maps constraint names or column names to form field names, e.g. `{ members_email_key: "email" }`.
 * A constraint name wins over a column name. Unmapped columns stay off the form and show at the top.
 */
export type FieldMap = Record<string, string>;

const MESSAGES: Record<string, string> = {
  "23505": "Already in use. Try a different one.",
  "23503": "That linked record no longer exists.",
  "23502": "Required.",
  "23514": "Not an allowed value.",
  "22001": "Too long.",
  PGRST116: "Not found. It may have been deleted.",
  "42501": "You don't have permission to do that.",
  PGRST301: "Your session expired. Sign in again.",
};

const FALLBACK = "Couldn't save. Check your connection and try again.";

export function toMutationError(error: DbError, fields: FieldMap = {}): MutationError {
  const code = error.code || undefined;
  const message = (code && MESSAGES[code]) || FALLBACK;
  const field = fieldFor(error, fields);
  return field ? { message, code, field } : { message, code };
}

/** Shorthand for a mutation's failure branch. */
export function failure(error: DbError, fields?: FieldMap): { success: false; error: MutationError } {
  return { success: false, error: toMutationError(error, fields) };
}

function fieldFor(error: DbError, fields: FieldMap): string | undefined {
  const constraint = error.message?.match(/constraint "([^"]+)"/)?.[1];
  if (constraint && fields[constraint]) return fields[constraint];

  // 23505 and 23503 name the columns in details: `Key (email)=(...) already exists.` A composite key
  // like `(org_id, slug)` belongs to no single field, so it goes to the top of the form.
  const keyColumns = error.details?.match(/^Key \(([^)]+)\)=/)?.[1];
  if (keyColumns && !keyColumns.includes(",")) return fields[keyColumns.trim()];

  // 23502: `null value in column "name" of relation "projects" violates not-null constraint`.
  const column = error.message?.match(/column "([^"]+)"/)?.[1];
  if (column) return fields[column];

  return undefined;
}
