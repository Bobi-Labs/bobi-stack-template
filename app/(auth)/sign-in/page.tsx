import type { Metadata } from "next";

import { SignInForm } from "@/components/auth/sign-in-form";
import { safeNext } from "@/lib/auth/safe-next";

export const metadata: Metadata = { title: "Sign in" };

type Search = Promise<{ next?: string; error?: string; "signed-out"?: string; confirmed?: string }>;

export default async function SignInPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const notice = params.error === "link" ? "link" : params["signed-out"] ? "signed-out" : params.confirmed ? "confirmed" : undefined;
  return <SignInForm next={safeNext(params.next)} notice={notice} />;
}
