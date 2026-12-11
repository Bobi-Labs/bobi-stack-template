import { describe, it, expect } from "vitest";

import { toMutationError } from "@/lib/mutation-result";

// Shapes copied from real PostgREST responses, with made-up values.
const uniqueEmail = {
  code: "23505",
  message: 'duplicate key value violates unique constraint "members_email_key"',
  details: "Key (email)=(someone@example.com) already exists.",
};

describe("toMutationError", () => {
  it("lands a unique violation on its field by constraint name", () => {
    expect(toMutationError(uniqueEmail, { members_email_key: "email" })).toEqual({
      code: "23505",
      field: "email",
      message: "Already in use. Try a different one.",
    });
  });

  it("falls back to the column in details when the constraint is unmapped", () => {
    expect(toMutationError(uniqueEmail, { email: "workEmail" }).field).toBe("workEmail");
  });

  it("never echoes the submitted value or raw database text", () => {
    const { message } = toMutationError(uniqueEmail, { email: "email" });
    expect(message).not.toContain("someone@example.com");
    expect(message).not.toContain("constraint");
  });

  it("sends a composite key to the top of the form", () => {
    const err = { ...uniqueEmail, message: "duplicate key", details: "Key (org_id, slug)=(1, a) already exists." };
    expect(toMutationError(err, { slug: "slug" }).field).toBeUndefined();
  });

  it("maps a not-null violation by column", () => {
    const err = { code: "23502", message: 'null value in column "name" of relation "projects" violates not-null constraint' };
    expect(toMutationError(err, { name: "name" })).toMatchObject({ field: "name", message: "Required." });
  });

  it("leaves a column the form doesn't know at the top", () => {
    expect(toMutationError(uniqueEmail).field).toBeUndefined();
  });

  it("says permission, not a generic failure, when RLS refuses a write", () => {
    const err = { code: "42501", message: 'new row violates row-level security policy for table "members"' };
    expect(toMutationError(err).message).toBe("You don't have permission to do that.");
  });

  it("still fails loudly on an error with no code, such as a dropped connection", () => {
    const { message, field } = toMutationError({ message: "TypeError: Failed to fetch" });
    expect(message).toMatch(/Couldn't save/);
    expect(field).toBeUndefined();
  });
});
