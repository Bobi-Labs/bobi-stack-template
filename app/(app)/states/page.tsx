"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { ColumnHeader } from "@/components/data-table/column-header";
import { DataTable } from "@/components/data-table/data-table";
import { selectColumn } from "@/components/data-table/select-column";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Every data state, on generated data, so a new project can see the convention working before it has a
 * database. Delete this route when your app has real screens.
 */

type Task = { id: string; title: string; status: "open" | "done"; owner: string; estimate: number };

const VERBS = ["Draft", "Review", "Ship", "Test", "Plan", "Fix"];
const NOUNS = ["the welcome email", "the pricing page", "the onboarding flow", "the invoice export"];
const OWNERS = ["Ada", "Grace", "Linus", "Margaret"];

// Generated, never real records: 24 rows so pagination has something to page through.
const SAMPLE: Task[] = Array.from({ length: 24 }, (_, i) => ({
  id: `task-${i + 1}`,
  title: `${VERBS[i % VERBS.length]} ${NOUNS[i % NOUNS.length]}`,
  status: i % 3 === 0 ? "done" : "open",
  owner: OWNERS[i % OWNERS.length],
  estimate: ((i * 7) % 9) + 1,
}));

const NONE: Task[] = [];

const COLUMNS: ColumnDef<Task, unknown>[] = [
  selectColumn<Task>(),
  {
    accessorKey: "title",
    header: ({ column }) => <ColumnHeader column={column} title="Task" />,
    enableHiding: false,
  },
  {
    accessorKey: "status",
    meta: { label: "Status" },
    filterFn: "equalsString",
    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
    cell: ({ getValue }) => {
      const status = getValue() as Task["status"];
      return <Badge variant={status === "done" ? "secondary" : "outline"}>{status}</Badge>;
    },
  },
  {
    accessorKey: "owner",
    meta: { label: "Owner" },
    header: ({ column }) => <ColumnHeader column={column} title="Owner" />,
  },
  {
    accessorKey: "estimate",
    meta: { label: "Estimate" },
    header: ({ column }) => <ColumnHeader column={column} title="Days" className="ml-auto" />,
    cell: ({ getValue }) => <span className="block text-right font-mono">{getValue() as number}</span>,
  },
];

const SCENARIOS = {
  ready: "Rows came back",
  loading: "Still loading",
  "nothing-yet": "Empty table",
  "filtered-out": "Filter hides all",
  failed: "Query failed",
  "signed-out": "No session",
} as const;

type Scenario = keyof typeof SCENARIOS;

export default function StatesPage() {
  const [scenario, setScenario] = React.useState<Scenario>("ready");
  const [selected, setSelected] = React.useState<Task[]>([]);

  // Simulate what useClientQuery would return for each scenario.
  const isPending = scenario === "loading";
  const isError = scenario === "failed";
  const data = isPending || isError ? undefined : scenario === "nothing-yet" ? NONE : SAMPLE;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Data states</h1>
        <p className="text-muted-foreground">
          Every list renders exactly one of these. A list with no rows can mean three different things, and each gets
          its own screen. See <code className="font-mono text-sm">lib/data-state.ts</code>.
        </p>
      </header>

      <Tabs value={scenario} onValueChange={(v) => setScenario(v as Scenario)}>
        {/* The list pins its height through a variant selector, so h-auto must use the same selector. */}
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 group-data-[orientation=horizontal]/tabs:h-auto">
          {(Object.keys(SCENARIOS) as Scenario[]).map((key) => (
            <TabsTrigger key={key} value={key} className="h-8">
              {SCENARIOS[key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>Tasks</CardTitle>
          <CardDescription>
            {selected.length > 0 ? `${selected.length} selected for a bulk action.` : "Sort, search, filter, page."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Keyed by scenario so each one starts from a clean table, as a fresh page load would. */}
          <DataTable
            key={scenario}
            columns={COLUMNS}
            data={data}
            isPending={isPending}
            isError={isError}
            error={new Error("The database didn't answer in time.")}
            signedIn={scenario !== "signed-out"}
            resource="tasks"
            searchColumn="title"
            facets={[
              {
                columnId: "status",
                label: "Status",
                options: [
                  { label: "Open", value: "open" },
                  { label: "Done", value: "done" },
                ],
              },
            ]}
            initialFilters={scenario === "filtered-out" ? [{ id: "title", value: "zzz" }] : []}
            getRowId={(t) => t.id}
            onRowSelectionChange={setSelected}
            pageSize={5}
            onRetry={() => setScenario("ready")}
            onCreate={() => setScenario("ready")}
            onSignIn={() => setScenario("ready")}
          />
        </CardContent>
      </Card>

    </div>
  );
}
