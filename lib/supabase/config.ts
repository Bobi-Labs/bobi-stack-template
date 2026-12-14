/**
 * Whether sign-in can work: true once both public Supabase keys are set.
 *
 * Without them the app runs in demo mode, which only development allows: the example screens open, the sign-in
 * screens render, and submitting one says what to set up. A production build without the keys refuses to serve
 * protected screens rather than leaving them open (see `requireSignedIn`).
 */
export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export const NOT_CONFIGURED_MESSAGE =
  "Sign-in isn't set up yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart.";
