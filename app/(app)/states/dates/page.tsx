"use client";

import { DatesForm } from "@/components/pages/dates-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** The date pickers and the storage rule they follow. Delete this route when your app has real screens. */
export default function DatesPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Dates</h1>
        <p className="text-muted-foreground">
          A calendar date and a moment are stored differently. Mixing them up shifts days for anyone far from
          Greenwich. See <code className="font-mono text-sm">lib/dates.ts</code>.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Three kinds of date field</CardTitle>
          <CardDescription>Pick, then check what each would store.</CardDescription>
        </CardHeader>
        <CardContent>
          <DatesForm />
        </CardContent>
      </Card>
    </div>
  );
}
