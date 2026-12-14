import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/sign-up-form";
import { safeNext } from "@/lib/auth/safe-next";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignUpForm next={safeNext(next)} />;
}
