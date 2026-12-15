import { coverKinds } from "@hishivam/api/types/content";
import { LIMITS } from "@hishivam/api/types/limits";
import { useNavigate } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import {
  projectFields as f,
  firstIssue,
  type ProjectValues,
  zLink,
  zProjectValues,
} from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import {
  type ProjectRow,
  useContentWrite,
  useMedia,
} from "@/hooks/use-content";
import { api } from "@/lib/api";

const empty: ProjectValues = {
  slug: "",
  title: "",
  kicker: "",
  summary: "",
  description: [""],
  highlights: [],
  stack: [],
  role: "",
  year: String(new Date().getFullYear()),
  accent: "var(--accent)",
  image: "",
  cover: "",
  path: "",
  links: [],
  phoneImage: "",
  phoneAlt: "",
  phoneCaption: "",
  appCategory: "",
  featured: false,
};

export function toValues(p: ProjectRow): ProjectValues {
  return {
    slug: p.slug,
    title: p.title,
    kicker: p.kicker,
    summary: p.summary,
    description: p.description,
    highlights: p.highlights,
    stack: p.stack,
    role: p.role,
    year: p.year ?? "",
    accent: p.accent,
    image: p.image ?? "",
    cover: p.cover ?? "",
    path: p.path ?? "",
    links: p.links,
    phoneImage: p.phone?.image ?? "",
    phoneAlt: p.phone?.alt ?? "",
    phoneCaption: p.phone?.caption ?? "",
    appCategory: p.appCategory ?? "",
    featured: p.featured,
  };
}

const orNull = (s: string) => (s.trim() ? s.trim() : null);

/** Form values → the API body (without the slug, which only creation takes). */
function toPayload(v: ProjectValues) {
  const p = zProjectValues.parse(v);
  return {
    title: p.title,
    kicker: p.kicker,
    summary: p.summary,
    description: p.description,
    highlights: p.highlights,
    stack: p.stack,
    role: p.role,
    year: orNull(p.year),
    accent: p.accent,
    image: orNull(p.image),
    cover: p.cover || null,
    path: orNull(p.path),
    links: p.links,
    phone: p.phoneImage
      ? { image: p.phoneImage, alt: p.phoneAlt, caption: p.phoneCaption }
      : null,
    appCategory: orNull(p.appCategory),
    featured: p.featured,
  };
}
type Payload = ReturnType<typeof toPayload>;

/** Rules spanning fields, on top of each field's own. */
function crossCheck(v: ProjectValues) {
  const issue = firstIssue(zProjectValues.safeParse(v));
  if (issue) return issue;
  if (!v.image && !v.cover)
    return "Pick a screenshot or an animated cover: the card needs one.";
  if (v.phoneImage && (!v.phoneAlt.trim() || !v.phoneCaption.trim()))
    return "The phone screenshot needs alt text and a caption.";
  return undefined;
}

export function ProjectForm({ project }: { project?: ProjectRow }) {
  const navigate = useNavigate();
  const media = useMedia();
  const create = useContentWrite((v: Payload & { slug: string }) =>
    api.admin.projects.post(v),
  );
  const update = useContentWrite((v: Payload) =>
    api.admin.projects({ slug: project!.slug }).put(v),
  );

  const form = useAppForm({
    defaultValues: project ? toValues(project) : empty,
    validators: { onSubmit: ({ value }) => crossCheck(value) },
    onSubmit: async ({ value }) => {
      try {
        if (project) await update.mutateAsync(toPayload(value));
        else {
          const slug = value.slug.trim();
          await create.mutateAsync({ slug, ...toPayload(value) });
          await navigate({ to: "/projects/$slug", params: { slug } });
        }
      } catch {}
    },
  });

  const files = media.data ?? [];
  const imageOptions = (current: string) => [
    { value: "", label: "None" },
    ...[...new Set([...files, ...(current ? [current] : [])])].map((x) => ({
      value: x,
      label: x,
    })),
  ];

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
          {project ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                URL
              </p>
              <p className="flex h-10 items-center rounded-xl border border-line bg-surface-2/60 px-3.5 font-mono text-sm">
                /projects/{project.slug}/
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
                  placeholder="my-app"
                  autoComplete="off"
                  transform={(v) => v.toLowerCase().replace(/[^a-z0-9-]/g, "-")}
                  hint="The page lives at /projects/<slug>/ and can't be renamed later."
                />
              )}
            </form.AppField>
          )}
          <form.AppField name="title" validators={{ onChange: f.title }}>
            {(x) => <x.TextField label="Title" required />}
          </form.AppField>
          <form.AppField name="kicker" validators={{ onChange: f.kicker }}>
            {(x) => (
              <x.TextField
                label="Kicker"
                required
                hint="The small line above the title."
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
          <form.AppField name="summary" validators={{ onChange: f.summary }}>
            {(x) => (
              <x.TextareaField
                label="Summary"
                required
                hint="Card text and the page's meta description."
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
          <form.AppField name="role" validators={{ onChange: f.role }}>
            {(x) => (
              <x.TextField
                label="Your role"
                required
                hint='Starting with "Founder" makes you the app&apos;s author in JSON-LD.'
              />
            )}
          </form.AppField>
          <form.AppField name="year" validators={{ onChange: f.year }}>
            {(x) => <x.TextField label="Year" placeholder="2026" />}
          </form.AppField>
          <form.AppField name="featured">
            {(x) => (
              <x.CheckboxField
                label="Featured"
                hint="A big sticky card on the home page instead of the “More work” grid."
                className="sm:col-span-2"
              />
            )}
          </form.AppField>
        </div>
      </Card>

      <Card>
        <CardTitle title="Case study" />
        <div className="grid gap-4">
          <form.AppField
            name="description"
            validators={{ onChange: f.description }}
          >
            {(x) => (
              <x.ListField
                label="Description"
                required
                multiline
                addLabel="Add paragraph"
              />
            )}
          </form.AppField>
          <form.AppField
            name="highlights"
            validators={{ onChange: f.highlights }}
          >
            {(x) => <x.ListField label="Highlights" addLabel="Add highlight" />}
          </form.AppField>
          <form.AppField name="stack" validators={{ onChange: f.stack }}>
            {(x) => (
              <x.TagsField label="Stack" hint="Technologies, in order." />
            )}
          </form.AppField>
        </div>
      </Card>

      <Card>
        <CardTitle
          title="Look"
          hint="A screenshot from the site's assets, or an animated SVG cover."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="image" validators={{ onChange: f.image }}>
            {(x) => (
              <x.SelectField
                label="Screenshot"
                options={imageOptions(project?.image ?? "")}
                hint={
                  media.isLoading
                    ? "Loading files…"
                    : "Files in apps/site/src/assets/projects."
                }
              />
            )}
          </form.AppField>
          <form.AppField name="cover">
            {(x) => (
              <x.SelectField
                label="Animated cover"
                options={[
                  { value: "", label: "None" },
                  ...coverKinds.map((k) => ({ value: k, label: k })),
                ]}
                hint="Used when there's no screenshot."
              />
            )}
          </form.AppField>
          <form.AppField name="accent" validators={{ onChange: f.accent }}>
            {(x) => (
              <x.TextField
                label="Accent colour"
                required
                hint="CSS colour or var(--accent)."
              />
            )}
          </form.AppField>
          <form.AppField name="path" validators={{ onChange: f.path }}>
            {(x) => (
              <x.TextField
                label="Cover window URL"
                placeholder="spentowl.com"
                hint="Shown in the cover's fake address bar."
              />
            )}
          </form.AppField>
        </div>
      </Card>

      <Card>
        <CardTitle
          title="Links"
          hint={`Buttons on the case study (up to ${LIMITS.project.links}).`}
        />
        <form.Field name="links" mode="array">
          {(links) => (
            <div className="space-y-3">
              {links.state.value.map((_, i) => (
                <div
                  key={i}
                  className="flex flex-col gap-3 rounded-xl border border-line bg-bg/40 p-3 sm:flex-row sm:items-start"
                >
                  <form.AppField
                    name={`links[${i}].label`}
                    validators={{ onChange: zLink.shape.label }}
                  >
                    {(x) => (
                      <x.TextField label="Label" required className="sm:w-48" />
                    )}
                  </form.AppField>
                  <form.AppField
                    name={`links[${i}].href`}
                    validators={{ onChange: zLink.shape.href }}
                  >
                    {(x) => (
                      <x.TextField
                        label="URL"
                        required
                        type="url"
                        className="flex-1"
                      />
                    )}
                  </form.AppField>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="sm:mt-6"
                    aria-label={`Remove link ${i + 1}`}
                    onClick={() => links.removeValue(i)}
                  >
                    <X />
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                disabled={links.state.value.length >= LIMITS.project.links}
                onClick={() => links.pushValue({ label: "", href: "" })}
              >
                <Plus /> Add link
              </Button>
            </div>
          )}
        </form.Field>
      </Card>

      <Card>
        <CardTitle
          title="App listing"
          hint="Optional: a phone screenshot beside the case study, and schema.org applicationCategory for apps in a store."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField
            name="phoneImage"
            validators={{ onChange: f.phoneImage }}
          >
            {(x) => (
              <x.SelectField
                label="Phone screenshot"
                options={imageOptions(project?.phone?.image ?? "")}
              />
            )}
          </form.AppField>
          <form.AppField
            name="appCategory"
            validators={{ onChange: f.appCategory }}
          >
            {(x) => (
              <x.TextField
                label="App category"
                placeholder="FinanceApplication"
              />
            )}
          </form.AppField>
          <form.AppField name="phoneAlt" validators={{ onChange: f.phoneAlt }}>
            {(x) => <x.TextField label="Phone alt text" />}
          </form.AppField>
          <form.AppField
            name="phoneCaption"
            validators={{ onChange: f.phoneCaption }}
          >
            {(x) => <x.TextField label="Phone caption" />}
          </form.AppField>
        </div>
      </Card>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-line bg-surface/95 p-3 backdrop-blur lg:bottom-4">
        <form.AppForm>
          <form.FormError />
          <form.DirtyNote />
          <form.SubmitButton pendingLabel="Saving…" requireDirty={!!project}>
            {project ? "Save project" : "Create draft"}
          </form.SubmitButton>
        </form.AppForm>
      </div>
    </form>
  );
}
