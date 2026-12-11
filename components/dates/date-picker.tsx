"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDay, fromDateOnly, toDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";

type DatePickerProps = {
  /** The stored value, `YYYY-MM-DD`. The picker never hands you a Date, so nothing can store midnight UTC. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Earliest and latest pickable days, as `YYYY-MM-DD`. */
  min?: string;
  max?: string;
  /** Month and year dropdowns, for dates far from today such as a birthday. */
  dropdowns?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
  onBlur?: () => void;
};

/** One calendar date in a popover. Works with react-hook-form's Controller: pass field.value and field.onChange. */
export function DatePicker({
  value,
  onChange,
  id,
  placeholder = "Pick a date",
  disabled,
  invalid,
  min,
  max,
  dropdowns,
  ref,
  onBlur,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = fromDateOnly(value) ?? undefined;
  const minDate = fromDateOnly(min) ?? undefined;
  const maxDate = fromDateOnly(max) ?? undefined;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onBlur?.();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          ref={ref}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid}
          className={cn("w-full justify-start font-normal sm:w-60", !selected && "text-muted-foreground")}
        >
          <CalendarIcon aria-hidden />
          {selected ? formatDay(selected) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" collisionPadding={8}>
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(day) => {
            onChange(day ? toDateOnly(day) : undefined);
            setOpen(false);
          }}
          disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
          captionLayout={dropdowns ? "dropdown" : "label"}
          startMonth={minDate}
          endMonth={maxDate}
          autoFocus
          // 44px day cells on touch screens, the minimum comfortable tap target.
          className="pointer-coarse:[--cell-size:--spacing(11)]"
        />
      </PopoverContent>
    </Popover>
  );
}
