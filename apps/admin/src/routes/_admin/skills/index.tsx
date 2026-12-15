import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { moved, ReorderButtons } from "@/components/content/reorder";
import { Page } from "@/components/layout/app-shell";
import { buttonClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { type Column, DataTable } from "@/components/ui/data-table";
import {
  contentQuery,
  type SkillGroupRow,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/skills/")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: SkillsPage,
});

function SkillsPage() {
  const { data } = useContent();
  const rows = data?.skillGroups;
  const reorder = useContentWrite((ids: number[]) =>
    api.admin.skills.order.put({ ids }),
  );
  const columns: Column<SkillGroupRow>[] = [
    {
      id: "order",
      header: <span className="sr-only">Order</span>,
      className: "w-24",
      cell: (g, i) => (
        <ReorderButtons
          label={g.title}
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
      id: "title",
      header: "Group",
      cell: (g) => (
        <Link
          to="/skills/$id"
          params={{ id: String(g.id) }}
          className="block hover:text-accent"
        >
          <span className="font-semibold">{g.title}</span>
          <span className="block font-mono text-xs text-muted">$ {g.cmd}</span>
        </Link>
      ),
    },
    {
      id: "items",
      header: "Skills",
      cell: (g) => (
        <span className="line-clamp-1 max-w-md text-muted">
          {g.items.join(" · ")}
        </span>
      ),
    },
  ];
  return (
    <Page>
      <PageHeader
        title="Skills"
        hint="The stack section and its tag sphere, in this order."
        actions={
          <Link to="/skills/new" className={buttonClass("primary")}>
            <Plus /> Add group
          </Link>
        }
      />
      <Card>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(g) => g.id}
          empty="No skill groups yet."
        />
      </Card>
    </Page>
  );
}
