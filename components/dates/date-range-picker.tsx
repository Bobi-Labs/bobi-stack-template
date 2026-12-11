"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import type { DateRange as DayRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatRange, fromDateOnly, toDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** A stored range: both ends are `YYYY-MM-DD`, and `to` is included. */
export type DateRangeValue = { from?: string; to?: string };

type DateRangePickerProps = {
  value: DateRangeValue | undefined;
  onChange: (value: DateRangeValue | undefined) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  min?: string;
  max?: string;
  ref?: React.Ref<HTMLButtonElement>;
  onBlur?: () => void;
};

/**
 * A first and last day in one popover: two months side by side on a wide screen, one on a phone. The popover
 * stays open until both ends are picked. If the user closes it after one click, the value has no `to`, and
 * `dateRangeSchema` says to pick the last day too.
 */
export function DateRangePicker({
  value,
  onChange,
  id,
  placeholder = "Pick dates",
  disabled,
  invalid,
  min,
  max,
  ref,
  onBlur,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  // The first day clicked since the popover opened, waiting for its partner.
  const [anchor, setAnchor] = React.useState<string | undefined>();
  const isMobile = useIsMobile();
  const from = fromDateOnly(value?.from) ?? undefined;
  const to = fromDateOnly(value?.to) ?? undefined;
  const minDate = fromDateOnly(min) ?? undefined;
  const maxDate = fromDateOnly(max) ?? undefined;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setAnchor(undefined);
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
          className={cn("w-full justify-start font-normal sm:w-72", !from && "text-muted-foreground")}
        >
          <CalendarIcon aria-hidden />
          {from ? (to ? formatRange(from, to) : `${formatRange(from)} to ...`) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" collisionPadding={8}>
        <Calendar
          mode="range"
          selected={{ from, to }}
          defaultMonth={from}
          numberOfMonths={isMobile ? 1 : 2}
          onSelect={(_range: DayRange | undefined, clicked: Date) => {
            // Two clicks make a range, in either order, and every opening starts a fresh one. The library's
            // own rule instead moves the nearest end of the old range, which surprises people.
            const day = toDateOnly(clicked);
            if (!anchor) {
              setAnchor(day);
              onChange({ from: day, to: undefined });
              return;
            }
            const [first, last] = [anchor, day].sort();
            onChange({ from: first, to: last });
            setAnchor(undefined);
            setOpen(false);
          }}
          disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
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
