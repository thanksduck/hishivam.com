import { CalendarClock } from "lucide-react";
import { zFutureDateTime } from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Card, CardTitle } from "@/components/ui/card";
import { type PostRow, useContentWrite } from "@/hooks/use-content";
import { api } from "@/lib/api";
import { dateTime, localInput } from "@/lib/format";
import { postState } from "./post-columns";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Pick when a draft goes live, or move a scheduled post. Not shown for a live one. */
export function PostSchedule({ post }: { post: PostRow }) {
  const scheduled = postState(post) === "scheduled" && post.publishAt;
  const schedule = useContentWrite(
    (publishAt: string) =>
      api.admin
        .posts({ slug: post.slug })
        .status.patch({ status: "published", publishAt }),
    () => false,
  );
  const form = useAppForm({
    defaultValues: { publishAt: scheduled ? localInput(scheduled) : "" },
    onSubmit: async ({ value }) => {
      try {
        await schedule.mutateAsync(new Date(value.publishAt).toISOString());
      } catch {}
    },
  });

  return (
    <Card className="mb-6">
      <CardTitle
        title={
          <span className="flex items-center gap-2">
            <CalendarClock className="size-5 text-cyan" /> Schedule
          </span>
        }
        hint={
          scheduled
            ? `Goes live on its own ${dateTime(scheduled)}.`
            : "Goes live on its own at the time you pick. Save your edits first."
        }
      />
      <form
        noValidate
        className="flex flex-col gap-3 sm:flex-row sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField
          name="publishAt"
          validators={{ onChange: zFutureDateTime, onSubmit: zFutureDateTime }}
        >
          {(x) => (
            <x.TextField
              label="Publish at"
              type="datetime-local"
              hint={`Your time zone: ${zone}`}
              className="sm:w-72"
            />
          )}
        </form.AppField>
        <div className="sm:mt-[1.4rem]">
          <form.AppForm>
            <form.SubmitButton pendingLabel="Scheduling…">
              {scheduled ? "Move" : "Schedule"}
            </form.SubmitButton>
          </form.AppForm>
        </div>
      </form>
    </Card>
  );
}
