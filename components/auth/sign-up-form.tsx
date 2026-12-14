"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { AuthNotice } from "@/components/auth/auth-notice";
import { FormServerError } from "@/components/form/form-server-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isExistingAccount, toAuthError } from "@/lib/auth/auth-errors";
import { applyServerError } from "@/lib/forms/apply-server-error";
import { signUpSchema, type SignUpValues } from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";
import { NOT_CONFIGURED_MESSAGE, supabaseConfigured } from "@/lib/supabase/config";

export function SignUpForm({ next }: { next: string }) {
  const router = useRouter();
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", confirm: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    if (!supabaseConfigured()) {
      applyServerError(form, { message: NOT_CONFIGURED_MESSAGE });
      return;
    }
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (isExistingAccount(error)) {
      setSentTo(email);
      return;
    }
    if (error) {
      applyServerError(form, toAuthError(error));
      return;
    }
    // With email confirmation off, the account is live at once. With it on (the default), wait for the link.
    if (data.session) {
      router.replace(next);
      router.refresh();
    } else {
      setSentTo(email);
    }
  });

  if (sentTo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>Check your email</h1>
          </CardTitle>
          <CardDescription>
            If {sentTo} can get an account, a link to confirm it is on its way. Open it on this device to finish.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/sign-in" className="text-sm underline underline-offset-4">
            Back to sign in
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Create an account</h1>
        </CardTitle>
        <CardDescription>It takes a minute.</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent className="space-y-6">
          {!supabaseConfigured() && <AuthNotice>Demo mode: this form shows what to set up when you submit it.</AuthNotice>}
          <FieldGroup>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
              <FieldError errors={[errors.email]} />
            </Field>
            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                aria-describedby="password-hint"
                {...form.register("password")}
              />
              <FieldDescription id="password-hint">At least 10 characters.</FieldDescription>
              <FieldError errors={[errors.password]} />
            </Field>
            <Field data-invalid={!!errors.confirm}>
              <FieldLabel htmlFor="confirm">Password again</FieldLabel>
              <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
              <FieldError errors={[errors.confirm]} />
            </Field>
          </FieldGroup>
          <FormServerError form={form} />
        </CardContent>
        <CardFooter className="mt-6 flex-col gap-3">
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
            {form.formState.isSubmitting ? "Creating" : "Create account"}
          </Button>
          <p className="text-sm text-muted-foreground">
            Have an account?{" "}
            <Link href="/sign-in" className="text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
