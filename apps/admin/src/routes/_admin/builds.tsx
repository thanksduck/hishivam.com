import { createFileRoute, Link } from "@tanstack/react-router";
import { History, RefreshCw, Undo2, X } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { BuildStatus } from "@/components/builds/build-status";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { type Column, DataTable } from "@/components/ui/data-table";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import {
  type BuildRow,
  useBuildLog,
  useBuilds,
  useRebuild,
  useRollback,
} from "@/hooks/use-builds";
import { ago, dateTime, ms, releaseDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_admin/builds")({
  validateSearch: z.object({
    build: z.string().max(40).optional().catch(undefined),
  }),
  component: BuildsPage,
});

function BuildsPage() {
  const { build: selected } = Route.useSearch();
  const { data, isLoading } = useBuilds();
  const rebuild = useRebuild();
  const rollback = useRollback();
  const [target, setTarget] = useState<string | null>(null);

  const columns: Column<BuildRow>[] = [
    {
      id: "status",
      header: "Status",
      cell: (b) => (
        <BuildStatus
          status={b.status}
          rollback={b.id.startsWith("rollback-")}
        />
      ),
    },
    {
      id: "reason",
      header: "What",
      cell: (b) => (
        <Link
          to="/builds"
          search={{ build: b.id }}
          resetScroll={false}
          className="block max-w-[22rem] truncate font-medium hover:text-accent"
        >
          {b.reason}
        </Link>
      ),
    },
    {
      id: "when",
      header: "When",
      cell: (b) => (
        <span title={dateTime(b.startedAt)} className="text-muted">
          {ago(b.startedAt)}
        </span>
      ),
    },
    {
      id: "ms",
      header: "Took",
      className: "hidden sm:table-cell",
      cell: (b) => (
        <span className="font-mono text-xs text-muted">{ms(b.ms)}</span>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Builds"
        hint="Every content edit rebuilds the site on the server: astro build → precompress → a new release → live. A failed build leaves the live site as it was."
        actions={
          <Button
            variant="primary"
            onClick={() => rebuild.mutate()}
            pending={rebuild.isPending}
            disabled={data?.running}
          >
            <RefreshCw /> Rebuild now
          </Button>
        }
      />

      {(data?.running || data?.queued) && (
        <p
          className="mb-4 rounded-xl border border-cyan/40 bg-cyan/10 px-4 py-2.5 text-sm text-cyan"
          aria-live="polite"
        >
          {data.running
            ? "Building now… this page refreshes on its own."
            : "A build is queued."}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardTitle
              title="History"
              hint="The last 20 builds and rollbacks. Pick one for its log."
            />
            <DataTable
              columns={columns}
              rows={data?.builds}
              isLoading={isLoading}
              rowKey={(b) => b.id}
              rowClassName={(b) => cn(b.id === selected && "bg-surface-2")}
              empty="No builds yet."
            />
          </Card>
          {selected && (
            <BuildLog
              id={selected}
              running={
                data?.builds.find((b) => b.id === selected)?.status ===
                "running"
              }
            />
          )}
        </div>

        <Card className="h-fit">
          <CardTitle
            title="Releases"
            hint="On disk, newest first. Rolling back swaps the live one; the next edit builds a fresh release."
          />
          {!data ? (
            <TableSkeleton rows={4} />
          ) : (
            <ul className="space-y-2">
              {data.releases.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg/40 px-3 py-2.5"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-xs">
                      {r.id}
                    </span>
                    <span className="block text-xs text-muted">
                      {releaseDate(r.id)}
                    </span>
                  </span>
                  {r.live ? (
                    <Badge tone="ok">live</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setTarget(r.id)}
                      disabled={data.running}
                    >
                      <Undo2 /> Roll back
                    </Button>
                  )}
                </li>
              ))}
              {!data.releases.length && (
                <li className="text-sm text-muted">No releases on disk.</li>
              )}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={!!target}
        title="Roll the site back?"
        confirmLabel={
          <>
            <History /> Roll back
          </>
        }
        variant="primary"
        pending={rollback.isPending}
        onClose={() => setTarget(null)}
        onConfirm={() =>
          target &&
          rollback.mutate(target, { onSuccess: () => setTarget(null) })
        }
      >
        hishivam.com will serve release{" "}
        <span className="font-mono text-fg">{target}</span> (
        {target && releaseDate(target)}) right away. Content stays as it is in
        the admin: the next edit or rebuild makes a new release from it.
      </ConfirmDialog>
    </Page>
  );
}

function BuildLog({ id, running }: { id: string; running: boolean }) {
  const { data, isLoading, error } = useBuildLog(id, running);
  return (
    <Card>
      <CardTitle
        title={<span className="font-mono text-base">{id}</span>}
        hint={data?.reason}
        action={
          <Link
            to="/builds"
            search={{}}
            resetScroll={false}
            className={buttonClass("ghost", "icon")}
            aria-label="Close log"
          >
            <X />
          </Link>
        }
      />
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <p className="text-sm text-danger">{error.message}</p>
      ) : data ? (
        <>
          {data.error && (
            <p className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
              {data.error}
            </p>
          )}
          <pre className="max-h-[28rem] overflow-auto rounded-xl border border-line bg-[#05070a] p-4 font-mono text-xs leading-relaxed text-[#c9d4df]">
            {data.log.map((line, i) => (
              <span
                key={i}
                className={cn(
                  "block whitespace-pre-wrap",
                  line.startsWith("✔") && "text-[#c6ff3d]",
                  line.startsWith("✗") && "text-[#ff5c6c]",
                  line.startsWith("›") && "text-[#3de0ff]",
                )}
              >
                {line}
              </span>
            ))}
          </pre>
        </>
      ) : null}
    </Card>
  );
}
