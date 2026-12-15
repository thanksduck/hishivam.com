import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { moved, ReorderButtons } from "@/components/content/reorder";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { type Column, DataTable } from "@/components/ui/data-table";
import {
  contentQuery,
  type ExperienceRow,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/experience/")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: ExperiencePage,
});

function ExperiencePage() {
  const { data } = useContent();
  const rows = data?.experience;
  const reorder = useContentWrite((ids: number[]) =>
    api.admin.experience.order.put({ ids }),
  );
  const columns: Column<ExperienceRow>[] = [
    {
      id: "order",
      header: <span className="sr-only">Order</span>,
      className: "w-24",
      cell: (r, i) => (
        <ReorderButtons
          label={r.company}
          index={i}
          count={rows?.length ?? 0}
          disabled={reorder.isPending}
          onMove={(to) =>
            rows && reorder.mutate(moved(rows, i, to).map((x) => x.id))
          }
        />
      ),
    },
    {
      id: "role",
      header: "Role",
      cell: (r) => (
        <Link
          to="/experience/$id"
          params={{ id: String(r.id) }}
          className="block hover:text-accent"
        >
          <span className="flex items-center gap-2 font-semibold">
            {r.company} {r.current && <Badge tone="ok">now</Badge>}
          </span>
          <span className="block text-xs text-muted">{r.role}</span>
        </Link>
      ),
    },
    {
      id: "period",
      header: "Period",
      cell: (r) => <span className="font-mono text-xs">{r.period}</span>,
    },
    {
      id: "place",
      header: "Place",
      className: "hidden md:table-cell",
      cell: (r) => <span className="text-muted">{r.place}</span>,
    },
  ];
  return (
    <Page>
      <PageHeader
        title="Experience"
        hint="The git-log timeline on the home page, top to bottom in this order."
        actions={
          <Link to="/experience/new" className={buttonClass("primary")}>
            <Plus /> Add role
          </Link>
        }
      />
      <Card>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          empty="No roles yet."
        />
      </Card>
    </Page>
  );
}
