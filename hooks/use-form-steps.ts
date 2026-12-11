import * as React from "react";
import type { FieldErrors, FieldValues, Path, UseFormReturn } from "react-hook-form";

export type FormStep<T extends FieldValues> = { title: string; fields: Path<T>[] };

/**
 * One form, split into steps. Each step validates only its own fields before moving on, and the whole
 * schema still runs on submit. When an error lands on a field in an earlier step (a server error, or a
 * rule that spans steps), `showField` moves back to that step and focuses the field.
 */
export function useFormSteps<T extends FieldValues>(form: UseFormReturn<T>, steps: FormStep<T>[]) {
  const [index, setIndex] = React.useState(0);
  const pendingFocus = React.useRef<Path<T> | null>(null);
  const isLast = index === steps.length - 1;

  // A field on another step isn't mounted yet, so focus it after the step renders.
  React.useEffect(() => {
    if (!pendingFocus.current) return;
    form.setFocus(pendingFocus.current);
    pendingFocus.current = null;
  }, [index, form]);

  const next = async () => {
    const valid = await form.trigger(steps[index].fields, { shouldFocus: true });
    if (!valid || isLast) return valid;
    // Land focus in the new step, not on the page body, so the keyboard keeps its place.
    pendingFocus.current = steps[index + 1].fields[0] ?? null;
    setIndex(index + 1);
    return valid;
  };

  const back = () => setIndex((i) => Math.max(i - 1, 0));

  /** Back to the first step, e.g. after a successful submit and form.reset(). */
  const restart = () => setIndex(0);

  const showField = (field: Path<T>) => {
    const target = steps.findIndex((s) => s.fields.includes(field));
    if (target === -1) return;
    pendingFocus.current = field;
    // Already on that step: no re-render to wait for, so focus now.
    if (target === index) {
      form.setFocus(field);
      pendingFocus.current = null;
      return;
    }
    setIndex(target);
  };

  /** Pass as handleSubmit's second argument: jumps to the first step with an error. */
  const onInvalid = (errors: FieldErrors<T>) => {
    const first = steps.flatMap((s) => s.fields).find((f) => f in errors);
    if (first) showField(first);
  };

  return { index, step: steps[index], steps, isLast, next, back, restart, showField, onInvalid };
}
