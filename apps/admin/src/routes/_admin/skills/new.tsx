import { createFileRoute } from "@tanstack/react-router";
import { BackLink } from "@/components/content/back-link";
import { SkillForm } from "@/components/content/skill-form";
import { Page } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/card";

export const Route = createFileRoute("/_admin/skills/new")({
  component: () => (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/skills" label="Skills" />}
        title="Add a skill group"
      />
      <SkillForm />
    </Page>
  ),
});
