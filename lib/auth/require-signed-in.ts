import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { supabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type Session = { mode: "signed-in"; user: User } | { mode: "demo" };

/**
 * For a server layout or page that only signed-in people may see. Sends anyone else to sign-in and brings them back
 * afterwards.
 *
 * Without Supabase keys, development runs in demo mode so the example screens open. A production build without the
 * keys throws instead: a missing setting must never leave protected screens open to everyone.
 */
export async function requireSignedIn(returnTo: string): Promise<Session> {
  if (!supabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
    }
    return { mode: "demo" };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return { mode: "signed-in", user: data.user };
}
