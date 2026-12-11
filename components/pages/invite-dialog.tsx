"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CircleHelp, Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormServerError } from "@/components/form/form-server-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { inviteMember, OFFLINE_EMAIL, TAKEN_EMAIL } from "@/app/(app)/states/demo-mutations";
import { applyServerError } from "@/lib/forms/apply-server-error";

const schema = z.object({
  name: z.string().trim().min(1, "Enter their name."),
  // Trim first: an address pasted from an email signature often carries a space either side.
  email: z.string().trim().pipe(z.email("Enter an email address, like name@example.com.")),
  role: z.enum(["member", "admin"], { error: "Choose a role." }),
});

type Values = z.infer<typeof schema>;

const DEFAULTS: Values = { name: "", email: "", role: "member" };

/** A single-step form in a dialog: client checks first, then the server's answer lands on its field. */
export function InviteDialog() {
  const [open, setOpen] = React.useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  // A real form calls useClientMutation("inviteMember"), which also refreshes the member list.
  const mutation = useMutation({ mutationFn: inviteMember });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await mutation.mutateAsync(values);
    if (!result.success) {
      applyServerError(form, result.error);
      return;
    }
    toast.success(`Invite sent to ${result.data.email}.`);
    setOpen(false);
    form.reset(DEFAULTS);
  });

  const pending = form.formState.isSubmitting;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Closing mid-save would hide the result; let the save finish first.
        if (pending) return;
        setOpen(next);
        if (!next) form.reset(DEFAULTS);
      }}
    >
      <DialogTrigger asChild>
        <Button>Invite a teammate</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <DialogHeader>
            <DialogTitle>Invite a teammate</DialogTitle>
            <DialogDescription>
              Try <span className="font-mono">{TAKEN_EMAIL}</span> to see a server error land on its field, or{" "}
              <span className="font-mono">{OFFLINE_EMAIL}</span> to see one that belongs to the whole form.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.name}>
              <FieldLabel htmlFor="invite-name">Name</FieldLabel>
              <Input
                id="invite-name"
                autoComplete="name"
                aria-invalid={!!form.formState.errors.name}
                {...form.register("name")}
              />
              <FieldError errors={[form.formState.errors.name]} />
            </Field>

            <Field data-invalid={!!form.formState.errors.email}>
              <FieldLabel htmlFor="invite-email">Email</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                autoComplete="email"
                aria-invalid={!!form.formState.errors.email}
                {...form.register("email")}
              />
              <FieldError errors={[form.formState.errors.email]} />
            </Field>

            <Controller
              control={form.control}
              name="role"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <div className="flex items-center gap-1">
                    <FieldLabel htmlFor="invite-role">Role</FieldLabel>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" className="size-6" aria-label="About roles">
                          <CircleHelp aria-hidden className="size-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Admins can invite and remove people. Members can&apos;t.</TooltipContent>
                    </Tooltip>
                  </div>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="invite-role" ref={field.ref} onBlur={field.onBlur} aria-invalid={fieldState.invalid}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <FieldDescription>You can change this later.</FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>

          <FormServerError form={form} />

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 aria-hidden className="animate-spin" />}
              {pending ? "Sending" : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
