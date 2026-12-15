import { contentStatuses } from "@hishivam/api/types/content";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FilePlus2, Search } from "lucide-react";
import { z } from "zod";
import { projectColumns } from "@/components/content/project-columns";
import { moved, ReorderButtons } from "@/components/content/reorder";
import { Page } from "@/components/layout/app-shell";
import { buttonClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { type Column, DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import {
  contentQuery,
  type ProjectRow,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const zProjectList = z.object({
  status: z
    .enum(["all", ...contentStatuses])
    .optional()
    .catch(undefined),
  q: z.string().max(80).optional().catch(undefined),
});

export const Route = createFileRoute("/_admin/projects/")({
  validateSearch: zProjectList,
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: ProjectsPage,
});

const tabs = [
  { value: undefined, label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "archived", label: "Archived" },
] as const;

function ProjectsPage() {
  const { status, q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data } = useContent();
  const reorder = useContentWrite((slugs: string[]) =>
    api.admin.projects.order.put({ slugs }),
  );
  const all = data?.projects;
  const needle = q?.trim().toLowerCase();
  const rows = all?.filter(
    (p) =>
      (!status || status === "all" || p.status === status) &&
      (!needle ||
        `${p.title} ${p.slug} ${p.kicker} ${p.stack.join(" ")}`
          .toLowerCase()
          .includes(needle)),
  );
  const filtered = !!needle || (!!status && status !== "all");

  const orderColumn: Column<ProjectRow> = {
    id: "order",
    header: <span className="sr-only">Order</span>,
    className: "w-24",
    cell: (p, i) => (
      <ReorderButtons
        label={p.title}
        index={i}
        count={all?.length ?? 0}
        disabled={reorder.isPending}
        onMove={(to) =>
          all && reorder.mutate(moved(all, i, to).map((x) => x.slug))
        }
      />
    ),
  };

  return (
    <Page>
      <PageHeader
        title="Projects"
        hint="Each published project is a case study at /projects/<slug>/; featured ones get the big cards on the home page. Order here is the order on the site."
        actions={
          <Link to="/projects/new" className={buttonClass("primary")}>
            <FilePlus2 /> New project
          </Link>
        }
      />
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Filter by status"
            className="flex gap-1 rounded-xl border border-line bg-bg/50 p-1"
          >
            {tabs.map((t) => {
              const n = all?.filter(
                (p) => !t.value || p.status === t.value,
              ).length;
              const active =
                (status ?? undefined) === t.value ||
                (!t.value && status === "all");
              return (
                <Link
                  key={t.label}
                  from={Route.fullPath}
                  search={(s) => ({ ...s, status: t.value })}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-surface-2 text-fg"
                      : "text-muted hover:text-fg",
                  )}
                >
                  {t.label}{" "}
                  {n !== undefined && (
                    <span className="ml-0.5 font-mono text-muted">{n}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <label className="relative w-full sm:w-64">
            <span className="sr-only">Search projects</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              placeholder="Search"
              defaultValue={q ?? ""}
              className="pl-9"
              onChange={(e) =>
                void navigate({
                  search: (s) => ({ ...s, q: e.target.value || undefined }),
                  replace: true,
                })
              }
            />
          </label>
        </div>
        <DataTable
          columns={filtered ? projectColumns : [orderColumn, ...projectColumns]}
          rows={rows}
          rowKey={(p) => p.slug}
          empty={filtered ? "No project matches." : "No projects yet."}
        />
        {filtered && (
          <p className="mt-3 text-xs text-muted">
            Clear the filter to reorder.
          </p>
        )}
      </Card>
    </Page>
  );
}
