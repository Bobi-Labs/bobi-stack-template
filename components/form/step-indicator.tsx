import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/** Where the user is in a multi-step form. Steps ahead are not links: each one is reached through Next. */
export function StepIndicator({ titles, index }: { titles: string[]; index: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" aria-label="Progress">
      {titles.map((title, i) => {
        const done = i < index;
        const current = i === index;
        return (
          <li key={title} className="flex items-center gap-2" aria-current={current ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border font-mono text-xs",
                done && "border-primary bg-primary text-primary-foreground",
                current && "border-primary text-primary",
                !done && !current && "text-muted-foreground",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : i + 1}
            </span>
            <span className={cn(current ? "font-medium" : "text-muted-foreground")}>
              {title}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
