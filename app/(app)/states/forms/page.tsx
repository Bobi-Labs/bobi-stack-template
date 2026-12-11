"use client";

import { InviteDialog } from "@/components/pages/invite-dialog";
import { NewProjectForm } from "@/components/pages/new-project-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Both form patterns, on stand-in mutations. Delete this route when your app has real forms. */
export default function FormsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Forms</h1>
        <p className="text-muted-foreground">
          The browser checks each field first. Then the server&apos;s answer lands where the user will look: on its
          field when it names one, at the top of the form when it doesn&apos;t. See{" "}
          <code className="font-mono text-sm">lib/mutation-result.ts</code>.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Team</CardTitle>
          <CardDescription>One step, in a dialog.</CardDescription>
        </CardHeader>
        <CardContent>
          <InviteDialog />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>New project</CardTitle>
          <CardDescription>Three steps, one form.</CardDescription>
        </CardHeader>
        <CardContent>
          <NewProjectForm />
        </CardContent>
      </Card>
    </div>
  );
}
