import type { Table } from "@tanstack/react-table";
import { Columns3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Show or hide columns. Lists every column that allows hiding, by its meta label or id. */
export function ViewOptions<TData>({ table, disabled }: { table: Table<TData>; disabled?: boolean }) {
  // TanStack passes the same object every render; the React Compiler must not memoize on it.
  "use no memo";
  const columns = table.getAllColumns().filter((c) => c.getCanHide());
  if (columns.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-9" disabled={disabled}>
          <Columns3 aria-hidden /> Columns
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Show columns</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={(value) => column.toggleVisibility(value === true)}
            onSelect={(e) => e.preventDefault()}
          >
            {columnLabel(column.columnDef.meta, column.id)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function columnLabel(meta: unknown, id: string): string {
  if (meta && typeof meta === "object" && "label" in meta && typeof meta.label === "string") return meta.label;
  return id;
}
