import { SITE_URL } from "@hishivam/config/app";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ExternalLink,
  FilePlus2,
  Hammer,
  RefreshCw,
} from "lucide-react";
import { BuildStatus } from "@/components/builds/build-status";
import { Page } from "@/components/layout/app-shell";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBuilds, useRebuild } from "@/hooks/use-builds";
import { contentQuery, useContent } from "@/hooks/use-content";
import { ago, ms, releaseDate } from "@/lib/format";

export const Route = createFileRoute("/_admin/")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: Overview,
});

function Stat({
  label,
  value,
  to,
  sub,
}: {
  label: string;
  value: number | undefined;
  to: "/projects" | "/experience" | "/skills" | "/links";
  sub?: string;
}) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-line bg-surface/80 p-4 transition-colors hover:border-muted/50"
    >
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </p>
      {value === undefined ? (
        <Skeleton className="mt-2 h-8 w-12" />
      ) : (
        <p className="mt-1 font-display text-3xl font-bold">{value}</p>
      )}
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </Link>
  );
}

function Overview() {
  const { data: c } = useContent();
  const { data: b } = useBuilds();
  const rebuild = useRebuild();
  const count = (s: string) => c?.projects.filter((p) => p.status === s).length;
  const last = b?.builds[0];

  return (
    <Page>
      <PageHeader
        title={c ? `Hi ${c.profile.firstName}` : "Overview"}
        hint="Edits save to the API and rebuild hishivam.com in a few seconds."
        actions={
          <>
            <a
              href={SITE_URL}
              target="_blank"
              rel="noreferrer"
              className={buttonClass("outline")}
            >
              <ExternalLink /> View site
            </a>
            <Link to="/projects/new" className={buttonClass("primary")}>
              <FilePlus2 /> New project
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          label="Published"
          value={count("published")}
          to="/projects"
          sub={
            c
              ? `${count("draft")} drafts · ${count("archived")} archived`
              : undefined
          }
        />
        <Stat label="Roles" value={c?.experience.length} to="/experience" />
        <Stat label="Skill groups" value={c?.skillGroups.length} to="/skills" />
        <Stat label="Profile links" value={c?.links.length} to="/links" />
      </div>

      <Card className="mt-6">
        <CardTitle
          title="Site build"
          hint={
            b?.live ? (
              <>
                Live release <span className="font-mono">{b.live}</span> ·{" "}
                {releaseDate(b.live)}
              </>
            ) : (
              "No live release yet."
            )
          }
          action={
            <div className="flex gap-2">
              <Link to="/builds" className={buttonClass("ghost")}>
                <Hammer /> All builds
              </Link>
              <Button
                onClick={() => rebuild.mutate()}
                pending={rebuild.isPending}
                disabled={b?.running}
              >
                <RefreshCw /> Rebuild now
              </Button>
            </div>
          }
        />
        {!b ? (
          <Skeleton className="h-12 w-full" />
        ) : last ? (
          <Link
            to="/builds"
            search={{ build: last.id }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-bg/50 px-4 py-3 hover:border-muted/50"
          >
            <span className="flex min-w-0 items-center gap-3">
              <BuildStatus
                status={last.status}
                rollback={last.id.startsWith("rollback-")}
              />
              <span className="truncate text-sm">{last.reason}</span>
            </span>
            <span className="flex items-center gap-3 text-xs text-muted">
              {ago(last.startedAt)} · {ms(last.ms)}{" "}
              <ArrowRight className="size-3.5" />
            </span>
          </Link>
        ) : (
          <p className="text-sm text-muted">No builds recorded yet.</p>
        )}
        {(b?.running || b?.queued) && (
          <p className="mt-3 text-xs text-cyan" aria-live="polite">
            {b.running
              ? "Building now…"
              : "A build is queued (edits are batched for 2 s)."}
          </p>
        )}
      </Card>
    </Page>
  );
}
