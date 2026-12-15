import { createFileRoute } from "@tanstack/react-router";
import { BackLink } from "@/components/content/back-link";
import { ProjectForm } from "@/components/content/project-form";
import { Page } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/card";

export const Route = createFileRoute("/_admin/projects/new")({
  component: () => (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/projects" label="Projects" />}
        title="New project"
        hint="It starts as a draft: nothing goes public until you publish it."
      />
      <ProjectForm />
    </Page>
  ),
});
