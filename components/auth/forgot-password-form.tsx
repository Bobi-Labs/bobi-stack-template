"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormServerError } from "@/components/form/form-server-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toAuthError } from "@/lib/auth/auth-errors";
import { applyServerError } from "@/lib/forms/apply-server-error";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";
import { NOT_CONFIGURED_MESSAGE, supabaseConfigured } from "@/lib/supabase/config";

/**
 * Asks for a reset link. The answer is the same whether or not the email has an account, so this form can't be used
 * to find out who has one. Only rate limits and connection failures show as errors.
 */
export function ForgotPasswordForm() {
  const [sent, setSent] = React.useState(false);
  const form = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    if (!supabaseConfigured()) {
      applyServerError(form, { message: NOT_CONFIGURED_MESSAGE });
      return;
    }
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    });
    if (error && (error.code?.startsWith("over_") || !error.status)) {
      applyServerError(form, toAuthError(error));
      return;
    }
    setSent(true);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Reset your password</h1>
        </CardTitle>
        <CardDescription>
          {sent
            ? "If that email has an account, a reset link is on its way. It works once, for a short time."
            : "We'll email you a link to choose a new one."}
        </CardDescription>
      </CardHeader>
      {!sent && (
        <form onSubmit={onSubmit} noValidate>
          <CardContent className="space-y-6">
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
              <FieldError errors={[errors.email]} />
            </Field>
            <FormServerError form={form} />
          </CardContent>
          <CardFooter className="mt-6">
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
              {form.formState.isSubmitting ? "Sending" : "Send the link"}
            </Button>
          </CardFooter>
        </form>
      )}
      <CardFooter className={sent ? "" : "pt-0"}>
        <Link href="/sign-in" className="text-sm text-muted-foreground underline underline-offset-4">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
