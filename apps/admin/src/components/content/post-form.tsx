import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  postFields as f,
  firstIssue,
  type PostValues,
  zPostValues,
} from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { type PostRow, useContent, useContentWrite } from "@/hooks/use-content";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { postState } from "./post-columns";
import { PostPreview } from "./post-preview";

const empty: PostValues = {
  slug: "",
  title: "",
  description: "",
  body: "",
  tags: [],
  projectSlug: "",
};

const toValues = (p: PostRow): PostValues => ({
  slug: p.slug,
  title: p.title,
  description: p.description,
  body: p.body,
  tags: p.tags,
  projectSlug: p.projectSlug ?? "",
});

/** Form values → the API body (without the slug, which only creation takes). */
function toPayload(v: PostValues) {
  const { slug: _slug, projectSlug, ...rest } = zPostValues.parse(v);
  return { ...rest, projectSlug: projectSlug || null };
}
type Payload = ReturnType<typeof toPayload>;

export function PostForm({ post }: { post?: PostRow }) {
  const navigate = useNavigate();
  const { data: content } = useContent();
  const [preview, setPreview] = useState(false);
  const create = useContentWrite(
    (v: Payload & { slug: string }) => api.admin.posts.post(v),
    () => false,
  );
  const update = useContentWrite(
    (v: Payload) => api.admin.posts({ slug: post!.slug }).put(v),
    () => !!post && postState(post) === "published",
  );

  const form = useAppForm({
    defaultValues: post ? toValues(post) : empty,
    validators: {
      onSubmit: ({ value }) => firstIssue(zPostValues.safeParse(value)),
    },
    onSubmit: async ({ value }) => {
      try {
        if (post) await update.mutateAsync(toPayload(value));
        else {
          const slug = value.slug.trim();
          await create.mutateAsync({ slug, ...toPayload(value) });
          await navigate({ to: "/posts/$slug", params: { slug } });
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
        <CardTitle title="Basics" />
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="title" validators={{ onChange: f.title }}>
            {(x) => (
              <x.TextField
                label="Title"
                required
                hint="The h1 and the search result's headline. Use the words people search for."
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
          {post ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                URL
              </p>
              <p className="flex min-h-10 items-center rounded-xl border border-line bg-surface-2/60 px-3.5 py-2 font-mono text-sm break-all">
                /blog/{post.slug}/
              </p>
              <p className="text-xs text-muted">
                Fixed once created: a new URL needs a redirect.
              </p>
            </div>
          ) : (
            <form.AppField name="slug" validators={{ onChange: f.slug }}>
              {(x) => (
                <x.TextField
                  label="Slug"
                  required
                  placeholder="expo-offline-outbox"
                  autoComplete="off"
                  transform={(v) => v.toLowerCase().replace(/[^a-z0-9-]/g, "-")}
                  hint="The post lives at /blog/<slug>/ and can't be renamed later."
                />
              )}
            </form.AppField>
          )}
          <form.AppField name="projectSlug">
            {(x) => (
              <x.SelectField
                label="Project"
                options={[
                  { value: "", label: "None" },
                  ...(content?.projects ?? []).map((p) => ({
                    value: p.slug,
                    label: p.title,
                  })),
                ]}
                hint="The post links to its case study and uses its share card."
              />
            )}
          </form.AppField>
          <form.AppField
            name="description"
            validators={{ onChange: f.description }}
          >
            {(x) => (
              <x.TextareaField
                label="Description"
                required
                hint="The meta description, and the text on the blog index. Search results cut it at about 155 characters."
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
          <form.AppField name="tags" validators={{ onChange: f.tags }}>
            {(x) => <x.TagsField label="Tags" className="sm:col-span-2" />}
          </form.AppField>
        </div>
      </Card>

      <Card>
        <CardTitle
          title="Post"
          hint="Markdown. Start sections at ##: the title is the page's h1. Name the language after ``` (```ts) to colour code."
          action={
            <Button size="sm" onClick={() => setPreview((v) => !v)}>
              {preview ? "Write" : "Preview"}
            </Button>
          }
        />
        <div className={cn(preview && "hidden")}>
          <form.AppField name="body" validators={{ onChange: f.body }}>
            {(x) => (
              <x.TextareaField
                label="Markdown"
                required
                rows={28}
                className="[&_textarea]:font-mono [&_textarea]:text-[13px]"
              />
            )}
          </form.AppField>
        </div>
        {preview && (
          <form.Subscribe selector={(s) => s.values.body}>
            {(body) => <PostPreview body={body} />}
          </form.Subscribe>
        )}
      </Card>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-line bg-surface/95 p-3 backdrop-blur lg:bottom-4">
        <form.AppForm>
          <form.FormError />
          <form.DirtyNote />
          <form.SubmitButton pendingLabel="Saving…" requireDirty={!!post}>
            {post ? "Save post" : "Create draft"}
          </form.SubmitButton>
        </form.AppForm>
      </div>
    </form>
  );
}
