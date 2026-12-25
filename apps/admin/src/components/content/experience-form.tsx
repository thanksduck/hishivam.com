import { useNavigate } from "@tanstack/react-router";
import {
  type ExperienceValues,
  experienceFields as f,
  firstIssue,
  zExperience,
} from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Card } from "@/components/ui/card";
import { type ExperienceRow, useContentWrite } from "@/hooks/use-content";
import { api } from "@/lib/api";

const empty: ExperienceValues = {
  company: "",
  role: "",
  place: "",
  period: "",
  current: false,
  points: [""],
  tags: [],
};

/** One role on the timeline: create (row undefined) or edit. */
export function ExperienceForm({ row }: { row?: ExperienceRow }) {
  const navigate = useNavigate();
  const create = useContentWrite((v: ExperienceValues) =>
    api.admin.experience.post(v),
  );
  const update = useContentWrite((v: ExperienceValues) =>
    api.admin.experience({ id: row!.id }).put(v),
  );
  const form = useAppForm({
    defaultValues: row
      ? {
          company: row.company,
          role: row.role,
          place: row.place,
          period: row.period,
          current: row.current,
          points: row.points,
          tags: row.tags,
        }
      : empty,
    validators: {
      onSubmit: ({ value }) => firstIssue(zExperience.safeParse(value)),
    },
    onSubmit: async ({ value }) => {
      try {
        const body = zExperience.parse(value);
        if (row) await update.mutateAsync(body);
        else {
          const { data } = await create.mutateAsync(body);
          await navigate({
            to: "/experience/$id",
            params: { id: String(data.id) },
          });
        }
      } catch {}
    },
  });
  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="company" validators={{ onChange: f.company }}>
            {(x) => <x.TextField label="Company" required />}
          </form.AppField>
          <form.AppField name="role" validators={{ onChange: f.role }}>
            {(x) => <x.TextField label="Role" required />}
          </form.AppField>
          <form.AppField name="place" validators={{ onChange: f.place }}>
            {(x) => (
              <x.TextField
                label="Place"
                required
                placeholder="Chandigarh · Remote"
              />
            )}
          </form.AppField>
          <form.AppField name="period" validators={{ onChange: f.period }}>
            {(x) => (
              <x.TextField
                label="Period"
                required
                placeholder="2025 — Present"
                hint="Shown as written."
              />
            )}
          </form.AppField>
          <form.AppField name="current">
            {(x) => (
              <x.CheckboxField
                label="Current role"
                hint="Marked as ongoing on the timeline."
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
          <form.AppField name="points" validators={{ onChange: f.points }}>
            {(x) => (
              <x.ListField
                label="What you did"
                multiline
                addLabel="Add point"
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
          <form.AppField name="tags" validators={{ onChange: f.tags }}>
            {(x) => <x.TagsField label="Tags" className="sm:col-span-2" />}
          </form.AppField>
        </div>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <form.AppForm>
          <form.FormError />
          <form.DirtyNote />
          <form.SubmitButton pendingLabel="Saving…" requireDirty={!!row}>
            {row ? "Save role" : "Add role"}
          </form.SubmitButton>
        </form.AppForm>
      </div>
    </form>
  );
}
