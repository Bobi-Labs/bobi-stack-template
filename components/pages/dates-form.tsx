"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlert } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { DatePicker } from "@/components/dates/date-picker";
import { DateRangePicker } from "@/components/dates/date-range-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  combineDateAndTime,
  dateOnlySchema,
  dateRangeSchema,
  formatDay,
  fromDateOnly,
  momentRangeSchema,
  toDateOnly,
} from "@/lib/dates";

const schema = z.object({
  due: dateOnlySchema.optional().refine((v) => !!v, "Pick a due date."),
  leave: dateRangeSchema,
  booking: momentRangeSchema,
});

type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

const DEFAULTS: Input = {
  due: undefined,
  leave: { from: undefined, to: undefined },
  booking: { days: undefined, startTime: "09:00", endTime: "17:00" },
};

/** The next day this device's clocks change, and the hour that is skipped or repeated. Demo help only. */
function nextClockChange(): { day: Date; kind: "skipped" | "repeated"; time: string } | null {
  const today = new Date();
  for (let i = 1; i <= 400; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const before = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 12).getTimezoneOffset();
    const after = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12).getTimezoneOffset();
    if (before === after) continue;
    for (let h = 0; h < 24; h++) {
      const time = `${String(h).padStart(2, "0")}:30`;
      const r = combineDateAndTime(day, time);
      if (!r.ok) return { day, kind: "skipped", time };
      if (r.ambiguous) return { day, kind: "repeated", time };
    }
  }
  return null;
}

const noSubscription = () => () => {};
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
let clockChange: ReturnType<typeof nextClockChange> | undefined;
// Worked out once: useSyncExternalStore needs the same object back on every read.
const cachedClockChange = () => (clockChange === undefined ? (clockChange = nextClockChange()) : clockChange);

/** Each kind of date field, and exactly what it would store. */
export function DatesForm() {
  const form = useForm<Input, unknown, Output>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const [stored, setStored] = React.useState<Output | null>(null);

  // Both depend on the viewer's device, so the server renders nothing and the browser fills them in.
  const change = React.useSyncExternalStore(noSubscription, cachedClockChange, () => null);
  const zone = React.useSyncExternalStore(noSubscription, deviceZone, () => "");

  // Warn, without blocking, when a time happens twice that night.
  const booking = useWatch({ control: form.control, name: "booking" });
  const repeated = (["startTime", "endTime"] as const).filter((key) => {
    const day = fromDateOnly(key === "startTime" ? booking?.days?.from : booking?.days?.to);
    if (!day || !booking?.[key]) return false;
    const r = combineDateAndTime(day, booking[key]);
    return r.ok && r.ambiguous;
  });

  const errors = form.formState.errors;

  return (
    <form noValidate className="space-y-8" onSubmit={form.handleSubmit((values) => setStored(values))}>
      <p className="text-sm text-muted-foreground">
        Your device is in <span className="font-mono">{zone || "..."}</span>.
        {change && (
          <>
            {" "}
            Its clocks next change on {formatDay(change.day)}: {change.time} that day{" "}
            {change.kind === "skipped" ? "never happens" : "happens twice"}. Try it in the booking below.
          </>
        )}
      </p>

      <FieldGroup>
        <Controller
          control={form.control}
          name="due"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="due">Due date</FieldLabel>
              <DatePicker
                id="due"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                invalid={fieldState.invalid}
                min={toDateOnly(new Date())}
              />
              <FieldDescription>A calendar date. Today or later.</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          control={form.control}
          name="leave"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="leave">Time off</FieldLabel>
              <DateRangePicker
                id="leave"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                invalid={fieldState.invalid}
              />
              <FieldDescription>A range of calendar dates, first and last day included.</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <FieldSet>
          <FieldLegend variant="label">Room booking</FieldLegend>
          <FieldDescription>A range with times: stored as two exact moments.</FieldDescription>
          <Controller
            control={form.control}
            name="booking.days"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="booking-days" className="sr-only">
                  Booking days
                </FieldLabel>
                <DateRangePicker
                  id="booking-days"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <div className="grid grid-cols-2 gap-4 sm:w-72">
            <Field data-invalid={!!errors.booking?.startTime}>
              <FieldLabel htmlFor="booking-start">Starts</FieldLabel>
              <Input
                id="booking-start"
                type="time"
                className="font-mono"
                aria-invalid={!!errors.booking?.startTime}
                {...form.register("booking.startTime")}
              />
            </Field>
            <Field data-invalid={!!errors.booking?.endTime}>
              <FieldLabel htmlFor="booking-end">Ends</FieldLabel>
              <Input
                id="booking-end"
                type="time"
                className="font-mono"
                aria-invalid={!!errors.booking?.endTime}
                {...form.register("booking.endTime")}
              />
            </Field>
          </div>
          <FieldError errors={[errors.booking?.startTime, errors.booking?.endTime]} />
          {repeated.length > 0 && (
            <p className="flex items-start gap-2 text-sm text-amber-600 dark:text-amber-400" role="status">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {repeated.length === 2 ? "Both times happen" : `The ${repeated[0] === "startTime" ? "start" : "end"} time happens`}{" "}
              twice that night, when the clocks go back. The first one is used.
            </p>
          )}
        </FieldSet>
      </FieldGroup>

      <Button type="submit">Check and show what would be stored</Button>

      {stored && (
        <div className="space-y-2" aria-live="polite">
          <h2 className="text-sm font-medium">Stored values</h2>
          <pre className="overflow-x-auto rounded-md border bg-muted p-3 font-mono text-xs">
            {JSON.stringify(stored, null, 2)}
          </pre>
          <p className="text-sm text-muted-foreground">
            Calendar dates go to <code className="font-mono">date</code> columns as written. The booking goes to{" "}
            <code className="font-mono">timestamptz</code> columns in UTC, and shows in each viewer&apos;s own time.
          </p>
        </div>
      )}
    </form>
  );
}
