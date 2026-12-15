import { SITE_URL } from "@hishivam/config/app";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Archive, ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { BackLink } from "@/components/content/back-link";
import { statusTone } from "@/components/content/project-columns";
import { ProjectForm } from "@/components/content/project-form";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Empty, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { PageSkeleton } from "@/components/ui/skeleton";
import {
  contentQuery,
  type ProjectRow,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/projects/$slug")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: EditProjectPage,
});

type Status = ProjectRow["status"];

function EditProjectPage() {
  const { slug } = Route.useParams();
  const { data } = useContent();
  if (!data) return <PageSkeleton />;
  const project = data.projects.find((p) => p.slug === slug);
  if (!project)
    return (
      <Page narrow>
        <PageHeader
          back={<BackLink to="/projects" label="Projects" />}
          title="Not found"
        />
        <Empty>No project at /projects/{slug}/.</Empty>
      </Page>
    );
  return <EditProject key={String(project.updatedAt)} project={project} />;
}

function EditProject({ project }: { project: ProjectRow }) {
  const navigate = useNavigate();
  const setStatus = useContentWrite((status: Status) =>
    api.admin.projects({ slug: project.slug }).status.patch({ status }),
  );
  const remove = useContentWrite(() =>
    api.admin.projects({ slug: project.slug }).delete(),
  );
  const [ask, setAsk] = useState<null | "archive" | "unpublish" | "delete">(
    null,
  );
  const live = project.status === "published";

  const act = (s: Status) =>
    setStatus.mutate(s, { onSuccess: () => setAsk(null) });

  return (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/projects" label="Projects" />}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {project.title}{" "}
            <Badge tone={statusTone[project.status]}>{project.status}</Badge>
          </span>
        }
        hint={
          live
            ? "Live on the site. Saving rebuilds it."
            : "Not on the site. Publish to make the page and its card public."
        }
        actions={
          <>
            {live && (
              <a
                href={`${SITE_URL}/projects/${project.slug}/`}
                target="_blank"
                rel="noreferrer"
                className={buttonClass("ghost")}
              >
                <ExternalLink /> View
              </a>
            )}
            {live ? (
              <Button onClick={() => setAsk("unpublish")}>
                <EyeOff /> Unpublish
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => act("published")}
                pending={
                  setStatus.isPending && setStatus.variables === "published"
                }
              >
                <Eye /> Publish
              </Button>
            )}
            {project.status !== "archived" && (
              <Button variant="ghost" onClick={() => setAsk("archive")}>
                <Archive /> Archive
              </Button>
            )}
            {!live && (
              <Button variant="danger" onClick={() => setAsk("delete")}>
                <Trash2 /> Delete
              </Button>
            )}
          </>
        }
      />
      <ProjectForm project={project} />

      <ConfirmDialog
        open={ask === "unpublish" || ask === "archive"}
        title={
          ask === "archive"
            ? `Archive ${project.title}?`
            : `Unpublish ${project.title}?`
        }
        confirmLabel={ask === "archive" ? "Archive" : "Unpublish"}
        pending={setStatus.isPending}
        onClose={() => setAsk(null)}
        onConfirm={() => act(ask === "archive" ? "archived" : "draft")}
      >
        {live
          ? `/projects/${project.slug}/ goes away with the next build (a 404 for search engines). Its content stays here.`
          : "It moves out of the drafts list. You can publish it again any time."}
      </ConfirmDialog>
      <ConfirmDialog
        open={ask === "delete"}
        title={`Delete ${project.title}?`}
        confirmLabel="Delete for good"
        pending={remove.isPending}
        onClose={() => setAsk(null)}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: () => void navigate({ to: "/projects" }),
          })
        }
      >
        The project and its text are removed from the database. This can't be
        undone (except from a backup).
      </ConfirmDialog>
    </Page>
  );
}
