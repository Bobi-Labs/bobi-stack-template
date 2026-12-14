import { NextResponse, type NextRequest } from "next/server";

import { safeNext } from "@/lib/auth/safe-next";
import { supabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Where email links land: confirming a new account, and resetting a password. Swaps the one-time code for a session,
 * then sends the person on. A bad or expired link goes back to sign-in with a reason, never to a blank page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (!supabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}/sign-in?error=link`);
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/sign-in?error=link`);
  return NextResponse.redirect(`${origin}${next}`);
}
