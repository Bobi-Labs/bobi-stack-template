import type { MutationError } from "@/lib/mutation-result";

/** The parts of a Supabase AuthError we read. A network failure fits too. */
type AuthErrorLike = { code?: string; status?: number; message?: string } | null | undefined;

/**
 * Whether a sign-up failed only because the email already has an account. The sign-up form then shows the same
 * "check your email" screen as for a new account, so the form can't be used to test which emails are registered.
 */
export function isExistingAccount(error: AuthErrorLike): boolean {
  return error?.code === "user_already_exists" || error?.code === "email_exists";
}

/**
 * A Supabase sign-in error as a message for the form. Two rules:
 * - Never say whether an account exists. A wrong password and an unknown email read the same, or the sign-in
 *   form becomes a way to test which emails have accounts.
 * - Never show Supabase's raw text, which can carry internal detail.
 */
export function toAuthError(error: AuthErrorLike): MutationError {
  const code = error?.code;
  switch (code) {
    case "invalid_credentials":
      return { code, message: "Email or password is wrong." };
    case "email_not_confirmed":
      return { code, message: "Confirm your email first: open the link we sent you." };
    case "weak_password":
      return { code, field: "password", message: "Choose a stronger password: longer, or less common." };
    case "same_password":
      return { code, field: "password", message: "That's your current password. Choose a new one." };
    case "email_address_invalid":
      return { code, field: "email", message: "Enter an email address, like name@example.com." };
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return { code, message: "Too many tries. Wait a minute, then try again." };
    case "signup_disabled":
      return { code, message: "New accounts are closed here. Ask whoever runs this app for an invite." };
    case "session_not_found":
    case "otp_expired":
      return { code, message: "This link has expired. Ask for a new one." };
    default:
      return { code, message: "Couldn't sign you in. Check your connection and try again." };
  }
}
