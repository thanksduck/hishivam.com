import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Empty } from "./card";
import { TableSkeleton } from "./skeleton";

export type Column<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  /** e.g. "hidden md:table-cell" to drop a column on phones. */
  className?: string;
};

/**
 * The one table for every listing (projects, roles, skills, builds, sessions). Lists here are small
 * and live in memory on the server, so filtering happens on the page (search params) and this only
 * renders: rows, skeleton while loading, empty state.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  empty = "Nothing here yet.",
  rowClassName,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  isLoading?: boolean;
  empty?: ReactNode;
  rowClassName?: (row: T) => string | undefined;
}) {
  if (isLoading || !rows) return <TableSkeleton rows={5} />;
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[36rem] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.id}
                scope="col"
                className={cn(
                  "border-b border-line px-3 py-2.5 text-left font-mono text-[10px] font-semibold tracking-widest text-muted uppercase first:pl-4 sm:first:pl-3",
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={rowKey(row)}
              className={cn(
                "group transition-colors hover:bg-surface-2/60",
                rowClassName?.(row),
              )}
            >
              {columns.map((c) => (
                <td
                  key={c.id}
                  className={cn(
                    "border-b border-line/60 px-3 py-3 align-middle first:pl-4 sm:first:pl-3",
                    c.className,
                  )}
                >
                  {c.cell(row, i)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
