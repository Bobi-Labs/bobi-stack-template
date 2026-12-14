import { describe, it, expect } from "vitest";

import { isExistingAccount, toAuthError } from "@/lib/auth/auth-errors";
import { safeNext } from "@/lib/auth/safe-next";
import { resetPasswordSchema, signInSchema, signUpSchema } from "@/lib/schemas/auth";

describe("safeNext", () => {
  it("keeps a path on this site", () => {
    expect(safeNext("/states/forms?tab=1#x")).toBe("/states/forms?tab=1#x");
  });

  it("refuses anything that would leave the site", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "evil.com", "javascript:alert(1)", ""]) {
      expect(safeNext(bad), bad).toBe("/states");
    }
  });

  it("falls back when there is no target", () => {
    expect(safeNext(null)).toBe("/states");
    expect(safeNext(undefined, "/")).toBe("/");
  });
});

describe("toAuthError", () => {
  it("never says whether an account exists", () => {
    expect(toAuthError({ code: "invalid_credentials" }).message).toBe("Email or password is wrong.");
    expect(toAuthError({ code: "invalid_credentials" }).field).toBeUndefined();
  });

  it("puts a weak password on the password field", () => {
    expect(toAuthError({ code: "weak_password" })).toMatchObject({ field: "password" });
  });

  it("never shows Supabase's own text", () => {
    const e = toAuthError({ code: "something_new", message: "internal detail: relation auth.users" });
    expect(e.message).not.toContain("internal");
    expect(e.message).toMatch(/Couldn't sign you in/);
  });

  it("treats signing up with a registered email like a new account", () => {
    expect(isExistingAccount({ code: "user_already_exists", status: 422 })).toBe(true);
    expect(isExistingAccount({ code: "email_exists" })).toBe(true);
    expect(isExistingAccount({ code: "invalid_credentials" })).toBe(false);
    expect(isExistingAccount(null)).toBe(false);
  });

  it("handles a network failure with no code", () => {
    expect(toAuthError({ message: "Failed to fetch" }).message).toMatch(/connection/);
    expect(toAuthError(null).message).toMatch(/connection/);
  });
});

describe("auth schemas", () => {
  it("trims a pasted email", () => {
    expect(signInSchema.parse({ email: "  a@b.co ", password: "x" }).email).toBe("a@b.co");
  });

  it("puts a mismatched confirmation on the confirm field", () => {
    const r = signUpSchema.safeParse({ email: "a@b.co", password: "long-enough-1", confirm: "different-1" });
    expect(!r.success && r.error.issues[0].path).toEqual(["confirm"]);
  });

  it("asks for at least 10 characters in a new password", () => {
    const r = resetPasswordSchema.safeParse({ password: "short", confirm: "short" });
    expect(!r.success && r.error.issues[0].message).toBe("Use at least 10 characters.");
  });
});
