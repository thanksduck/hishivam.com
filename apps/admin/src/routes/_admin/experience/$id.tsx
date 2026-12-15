import { createFileRoute } from "@tanstack/react-router";
import { BackLink } from "@/components/content/back-link";
import { DeleteRow } from "@/components/content/delete-row";
import { ExperienceForm } from "@/components/content/experience-form";
import { Page } from "@/components/layout/app-shell";
import { Empty, PageHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { contentQuery, useContent } from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/experience/$id")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: EditRole,
});

function EditRole() {
  const { id } = Route.useParams();
  const { data } = useContent();
  if (!data) return <PageSkeleton />;
  const row = data.experience.find((r) => String(r.id) === id);
  return (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/experience" label="Experience" />}
        title={row ? `${row.company}` : "Not found"}
        hint={row?.role}
        actions={
          row && (
            <DeleteRow
              what={row.company}
              back="/experience"
              remove={() => api.admin.experience({ id: row.id }).delete()}
            />
          )
        }
      />
      {row ? (
        <ExperienceForm key={String(row.updatedAt)} row={row} />
      ) : (
        <Empty>That role no longer exists.</Empty>
      )}
    </Page>
  );
}
