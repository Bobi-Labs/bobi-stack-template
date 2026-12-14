import { CircleCheck, Info } from "lucide-react";

/** A calm line above a form: a link that expired, a sign-out that worked, demo mode. Errors use FormServerError. */
export function AuthNotice({ tone = "info", children }: { tone?: "info" | "success"; children: React.ReactNode }) {
  const Icon = tone === "success" ? CircleCheck : Info;
  return (
    <div role="status" className="flex items-start gap-2 rounded-md border bg-muted/50 px-3 py-2 text-sm">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <p>{children}</p>
    </div>
  );
}
