import { useNavigate } from "@tanstack/react-router";
import {
  skillFields as f,
  firstIssue,
  type SkillGroupValues,
  zSkillGroup,
} from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Card } from "@/components/ui/card";
import { type SkillGroupRow, useContentWrite } from "@/hooks/use-content";
import { api } from "@/lib/api";

/** A group on the stack section (and its tag sphere): create (row undefined) or edit. */
export function SkillForm({ row }: { row?: SkillGroupRow }) {
  const navigate = useNavigate();
  const create = useContentWrite((v: SkillGroupValues) =>
    api.admin.skills.post(v),
  );
  const update = useContentWrite((v: SkillGroupValues) =>
    api.admin.skills({ id: row!.id }).put(v),
  );
  const form = useAppForm({
    defaultValues: row
      ? { title: row.title, cmd: row.cmd, items: row.items }
      : { title: "", cmd: "", items: [] as string[] },
    validators: {
      onSubmit: ({ value }) => firstIssue(zSkillGroup.safeParse(value)),
    },
    onSubmit: async ({ value }) => {
      try {
        const body = zSkillGroup.parse(value);
        if (row) await update.mutateAsync(body);
        else {
          const { data } = await create.mutateAsync(body);
          await navigate({
            to: "/skills/$id",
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
          <form.AppField name="title" validators={{ onChange: f.title }}>
            {(x) => (
              <x.TextField
                label="Title"
                required
                placeholder="APIs & backends"
              />
            )}
          </form.AppField>
          <form.AppField name="cmd" validators={{ onChange: f.cmd }}>
            {(x) => (
              <x.TextField
                label="Command"
                required
                placeholder="api"
                transform={(v) => v.toLowerCase()}
                hint="The fake shell command the group is listed under."
              />
            )}
          </form.AppField>
          <form.AppField name="items" validators={{ onChange: f.items }}>
            {(x) => (
              <x.TagsField
                label="Skills"
                required
                className="sm:col-span-2"
                hint="Also fill the 3D tag sphere."
              />
            )}
          </form.AppField>
        </div>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <form.AppForm>
          <form.FormError />
          <form.DirtyNote />
          <form.SubmitButton pendingLabel="Saving…" requireDirty={!!row}>
            {row ? "Save group" : "Add group"}
          </form.SubmitButton>
        </form.AppForm>
      </div>
    </form>
  );
}
