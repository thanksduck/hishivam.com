import { createFileRoute } from "@tanstack/react-router";
import { BackLink } from "@/components/content/back-link";
import { DeleteRow } from "@/components/content/delete-row";
import { SkillForm } from "@/components/content/skill-form";
import { Page } from "@/components/layout/app-shell";
import { Empty, PageHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { contentQuery, useContent } from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/skills/$id")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: EditGroup,
});

function EditGroup() {
  const { id } = Route.useParams();
  const { data } = useContent();
  if (!data) return <PageSkeleton />;
  const row = data.skillGroups.find((g) => String(g.id) === id);
  return (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/skills" label="Skills" />}
        title={row?.title ?? "Not found"}
        actions={
          row && (
            <DeleteRow
              what={row.title}
              back="/skills"
              remove={() => api.admin.skills({ id: row.id }).delete()}
            />
          )
        }
      />
      {row ? (
        <SkillForm key={String(row.updatedAt)} row={row} />
      ) : (
        <Empty>That group no longer exists.</Empty>
      )}
    </Page>
  );
}
