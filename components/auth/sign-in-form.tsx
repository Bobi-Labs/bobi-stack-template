"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { AuthNotice } from "@/components/auth/auth-notice";
import { FormServerError } from "@/components/form/form-server-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toAuthError } from "@/lib/auth/auth-errors";
import { applyServerError } from "@/lib/forms/apply-server-error";
import { signInSchema, type SignInValues } from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";
import { NOT_CONFIGURED_MESSAGE, supabaseConfigured } from "@/lib/supabase/config";

type Props = { next: string; notice?: "link" | "signed-out" | "confirmed" };

const NOTICES = {
  link: "That link has expired or was already used. Sign in, or ask for a new one.",
  "signed-out": "You're signed out.",
  confirmed: "Email confirmed. Sign in to carry on.",
} as const;

export function SignInForm({ next, notice }: Props) {
  const router = useRouter();
  const form = useForm<SignInValues>({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    if (!supabaseConfigured()) {
      applyServerError(form, { message: NOT_CONFIGURED_MESSAGE });
      return;
    }
    const { error } = await createClient().auth.signInWithPassword(values);
    if (error) {
      applyServerError(form, toAuthError(error));
      return;
    }
    router.replace(next);
    router.refresh();
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Sign in</h1>
        </CardTitle>
        <CardDescription>Welcome back.</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent className="space-y-6">
          {notice && <AuthNotice tone={notice === "link" ? "info" : "success"}>{NOTICES[notice]}</AuthNotice>}
          <FieldGroup>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
              <FieldError errors={[errors.email]} />
            </Field>
            <Field data-invalid={!!errors.password}>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link href="/forgot-password" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
                  Forgot it?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                {...form.register("password")}
              />
              <FieldError errors={[errors.password]} />
            </Field>
          </FieldGroup>
          <FormServerError form={form} />
        </CardContent>
        <CardFooter className="mt-6 flex-col gap-3">
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
            {form.formState.isSubmitting ? "Signing in" : "Sign in"}
          </Button>
          <p className="text-sm text-muted-foreground">
            New here?{" "}
            <Link href="/sign-up" className="text-foreground underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
