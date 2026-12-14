"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormServerError } from "@/components/form/form-server-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toAuthError } from "@/lib/auth/auth-errors";
import { applyServerError } from "@/lib/forms/apply-server-error";
import { resetPasswordSchema, type ResetPasswordValues } from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";
import { NOT_CONFIGURED_MESSAGE, supabaseConfigured } from "@/lib/supabase/config";

/** The new password, set from the session the reset link opened. Without that session the link has expired. */
export function ResetPasswordForm() {
  const router = useRouter();
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    if (!supabaseConfigured()) {
      applyServerError(form, { message: NOT_CONFIGURED_MESSAGE });
      return;
    }
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      // No session means the link expired or was opened on another device.
      const code = error.name === "AuthSessionMissingError" ? "session_not_found" : error.code;
      applyServerError(form, toAuthError({ ...error, code }));
      return;
    }
    router.replace("/states");
    router.refresh();
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Choose a new password</h1>
        </CardTitle>
        <CardDescription>You&apos;ll stay signed in on this device.</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent className="space-y-6">
          <FieldGroup>
            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="password">New password</FieldLabel>
              <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
              <FieldError errors={[errors.password]} />
            </Field>
            <Field data-invalid={!!errors.confirm}>
              <FieldLabel htmlFor="confirm">New password again</FieldLabel>
              <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
              <FieldError errors={[errors.confirm]} />
            </Field>
          </FieldGroup>
          <FormServerError form={form} />
        </CardContent>
        <CardFooter className="mt-6 flex-col gap-3">
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
            {form.formState.isSubmitting ? "Saving" : "Save the new password"}
          </Button>
          <Link href="/forgot-password" className="text-sm text-muted-foreground underline underline-offset-4">
            Need a new link?
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
