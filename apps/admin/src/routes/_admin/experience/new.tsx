import { createFileRoute } from "@tanstack/react-router";
import { BackLink } from "@/components/content/back-link";
import { ExperienceForm } from "@/components/content/experience-form";
import { Page } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/card";

export const Route = createFileRoute("/_admin/experience/new")({
  component: () => (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/experience" label="Experience" />}
        title="Add a role"
        hint="New roles go to the end of the timeline; move them from the list."
      />
      <ExperienceForm />
    </Page>
  ),
});
