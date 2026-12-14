import { NextResponse, type NextRequest } from "next/server";

import { supabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/** Signs out and goes to the sign-in page. POST only, so a link or an image on another site cannot sign you out. */
export async function POST(request: NextRequest) {
  if (supabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(`${request.nextUrl.origin}/sign-in?signed-out=1`, { status: 303 });
}
