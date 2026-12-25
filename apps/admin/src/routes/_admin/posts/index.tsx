import { createFileRoute, Link } from "@tanstack/react-router";
import { FilePlus2 } from "lucide-react";
import { z } from "zod";
import {
  type PostState,
  postColumns,
  postState,
} from "@/components/content/post-columns";
import { Page } from "@/components/layout/app-shell";
import { buttonClass } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { contentQuery, useContent } from "@/hooks/use-content";
import { cn } from "@/lib/utils";

const states = [
  "published",
  "scheduled",
  "draft",
  "archived",
] as const satisfies PostState[];

export const Route = createFileRoute("/_admin/posts/")({
  validateSearch: z.object({
    status: z.enum(states).optional().catch(undefined),
  }),
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: PostsPage,
});

const tabs = [
  { value: undefined, label: "All" },
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
  { value: "draft", label: "Drafts" },
  { value: "archived", label: "Archived" },
] as const;

function PostsPage() {
  const { status } = Route.useSearch();
  const { data } = useContent();
  const all = data?.posts;
  const rows = all?.filter((p) => !status || postState(p) === status);

  return (
    <Page>
      <PageHeader
        title="Posts"
        hint="Each published post is a page at /blog/<slug>/, newest first on the site."
        actions={
          <Link to="/posts/new" className={buttonClass("primary")}>
            <FilePlus2 /> New post
          </Link>
        }
      />
      <Card>
        <nav
          aria-label="Filter by status"
          className="mb-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-bg/50 p-1"
        >
          {tabs.map((t) => (
            <Link
              key={t.label}
              from={Route.fullPath}
              search={{ status: t.value }}
              aria-current={status === t.value ? "true" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors",
                status === t.value
                  ? "bg-surface-2 text-fg"
                  : "text-muted hover:text-fg",
              )}
            >
              {t.label}{" "}
              {all && (
                <span className="ml-0.5 font-mono text-muted">
                  {
                    all.filter((p) => !t.value || postState(p) === t.value)
                      .length
                  }
                </span>
              )}
            </Link>
          ))}
        </nav>
        <DataTable
          columns={postColumns}
          rows={rows}
          rowKey={(p) => p.slug}
          empty={status ? `No ${status} posts.` : "No posts yet."}
        />
      </Card>
    </Page>
  );
}
