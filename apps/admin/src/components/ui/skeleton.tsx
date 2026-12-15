import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** A shimmering placeholder block: size it with className. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("shimmer rounded-lg", className)} />;
}

/** Placeholder rows for a table or list while its data loads. */
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <output className="block space-y-2.5" aria-label="Loading">
      <Skeleton className="h-10 w-full rounded-xl" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-1">
          <Skeleton className="size-8 shrink-0" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="hidden h-4 w-1/5 sm:block" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </output>
  );
}

/** Generic page placeholder, lined up with real pages (same container and paddings). */
export function PageSkeleton() {
  return (
    <output
      className="mx-auto block max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8"
      aria-label="Loading page"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-[70vw]" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-line p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-line p-4 sm:p-6">
        <TableSkeleton />
      </div>
    </output>
  );
}

/** Thin bar at the top while a route is pending or any query/mutation runs. */
export function GlobalProgressBar() {
  const routing = useRouterState({ select: (s) => s.status === "pending" });
  const fetching = useIsFetching() > 0;
  const mutating = useIsMutating() > 0;
  const active = routing || fetching || mutating;
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden transition-opacity duration-300",
        active ? "opacity-100" : "opacity-0 delay-150",
      )}
    >
      <div className="h-full w-1/3 animate-[progress-slide_1s_ease-in-out_infinite] bg-linear-to-r from-transparent via-accent to-transparent" />
    </div>
  );
}
