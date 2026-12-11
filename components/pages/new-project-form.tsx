"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormServerError } from "@/components/form/form-server-error";
import { StepIndicator } from "@/components/form/step-indicator";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { createProject, TAKEN_PROJECT } from "@/app/(app)/states/demo-mutations";
import { useFormSteps, type FormStep } from "@/hooks/use-form-steps";
import { applyServerError } from "@/lib/forms/apply-server-error";
import { cn } from "@/lib/utils";

const OWNERS = ["Ada", "Grace", "Linus", "Margaret"];

const schema = z.object({
  name: z.string().trim().min(1, "Give the project a name.").max(60, "Keep it under 60 characters."),
  description: z.string().max(280, "Keep it under 280 characters."),
  owner: z.string().min(1, "Choose who owns it."),
  estimate: z
    .number({ error: "Enter a number of days." })
    .int("Whole days only.")
    .min(1, "At least one day.")
    .max(365, "Under a year, or split it up."),
});

type Values = z.infer<typeof schema>;

const DEFAULTS = { name: "", description: "", owner: "", estimate: undefined as unknown as number };

const STEPS: FormStep<Values>[] = [
  { title: "Basics", fields: ["name", "description"] },
  { title: "Plan", fields: ["owner", "estimate"] },
  { title: "Review", fields: [] },
];

/**
 * A multi-step form. Each step checks its own fields before Next; the server's answer can still land
 * on a field two steps back, and the form takes the user there.
 */
export function NewProjectForm() {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const steps = useFormSteps(form, STEPS);
  const [ownerOpen, setOwnerOpen] = React.useState(false);

  // A real form calls useClientMutation("createProject").
  const mutation = useMutation({ mutationFn: createProject });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await mutation.mutateAsync(values);
    if (!result.success) {
      // Focus waits for the step to render, so don't let setError try first.
      const field = applyServerError(form, result.error, { focus: false });
      if (field) steps.showField(field);
      return;
    }
    toast.success(`${result.data.name} created.`);
    form.reset(DEFAULTS);
    steps.restart();
  }, steps.onInvalid);

  const pending = form.formState.isSubmitting;
  const errors = form.formState.errors;
  const values = form.watch();

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        // Enter on an early step means Next, never a half-filled submit.
        if (!steps.isLast) {
          e.preventDefault();
          void steps.next();
          return;
        }
        void onSubmit(e);
      }}
    >
      <StepIndicator titles={STEPS.map((s) => s.title)} index={steps.index} />

      {steps.index === 0 && (
        <FieldGroup>
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="project-name">Name</FieldLabel>
            <Input id="project-name" aria-invalid={!!errors.name} {...form.register("name")} />
            <FieldDescription>
              Name it <span className="font-mono">{TAKEN_PROJECT}</span> to see the server send you back here.
            </FieldDescription>
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.description}>
            <FieldLabel htmlFor="project-description">Description</FieldLabel>
            <Textarea id="project-description" rows={3} aria-invalid={!!errors.description} {...form.register("description")} />
            <FieldDescription>Optional.</FieldDescription>
            <FieldError errors={[errors.description]} />
          </Field>
        </FieldGroup>
      )}

      {steps.index === 1 && (
        <FieldGroup>
          <Controller
            control={form.control}
            name="owner"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="project-owner">Owner</FieldLabel>
                <Popover open={ownerOpen} onOpenChange={setOwnerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      id="project-owner"
                      ref={field.ref}
                      type="button"
                      variant="outline"
                      aria-invalid={fieldState.invalid}
                      className="w-full justify-between font-normal sm:w-60"
                    >
                      {field.value || <span className="text-muted-foreground">Choose an owner</span>}
                      <ChevronsUpDown aria-hidden className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-60 p-1" align="start">
                    <ul aria-label="Owners">
                      {OWNERS.map((owner) => (
                        <li key={owner}>
                          <Button
                            type="button"
                            variant="ghost"
                            aria-pressed={field.value === owner}
                            className="w-full justify-between font-normal"
                            onClick={() => {
                              field.onChange(owner);
                              field.onBlur();
                              setOwnerOpen(false);
                            }}
                          >
                            {owner}
                            <Check aria-hidden className={cn(field.value === owner ? "opacity-100" : "opacity-0")} />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </PopoverContent>
                </Popover>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <Field data-invalid={!!errors.estimate}>
            <FieldLabel htmlFor="project-estimate">Estimate in days</FieldLabel>
            <Input
              id="project-estimate"
              type="number"
              inputMode="numeric"
              className="font-mono sm:w-32"
              aria-invalid={!!errors.estimate}
              {...form.register("estimate", { valueAsNumber: true })}
            />
            <FieldError errors={[errors.estimate]} />
          </Field>
        </FieldGroup>
      )}

      {steps.index === 2 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Name</dt>
          <dd>{values.name}</dd>
          <dt className="text-muted-foreground">Description</dt>
          <dd>{values.description || <span className="text-muted-foreground">None</span>}</dd>
          <dt className="text-muted-foreground">Owner</dt>
          <dd>{values.owner}</dd>
          <dt className="text-muted-foreground">Estimate</dt>
          <dd className="font-mono">{values.estimate} days</dd>
        </dl>
      )}

      <FormServerError form={form} />

      <div className="flex justify-between gap-2">
        <Button type="button" variant="outline" onClick={steps.back} disabled={steps.index === 0 || pending}>
          Back
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 aria-hidden className="animate-spin" />}
          {steps.isLast ? (pending ? "Creating" : "Create project") : "Next"}
        </Button>
      </div>
    </form>
  );
}
