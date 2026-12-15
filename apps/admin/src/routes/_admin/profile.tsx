import { createFileRoute } from "@tanstack/react-router";
import {
  profileFields as f,
  firstIssue,
  type ProfileValues,
  zProfile,
} from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Page } from "@/components/layout/app-shell";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import {
  type Content,
  contentQuery,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/profile")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: ProfilePage,
});

function ProfilePage() {
  const { data } = useContent();
  if (!data) return <PageSkeleton />;
  // remount after a save so the form starts clean from the saved values
  return (
    <ProfileForm key={String(data.profile.updatedAt)} profile={data.profile} />
  );
}

function toValues(p: Content["profile"]): ProfileValues {
  const { createdAt, updatedAt, ...rest } = p;
  return rest;
}

function ProfileForm({ profile }: { profile: Content["profile"] }) {
  const save = useContentWrite((v: ProfileValues) => api.admin.profile.put(v));
  const form = useAppForm({
    defaultValues: toValues(profile),
    validators: {
      onSubmit: ({ value }) => firstIssue(zProfile.safeParse(value)),
    },
    onSubmit: async ({ value }) => {
      await save.mutateAsync(zProfile.parse(value)).catch(() => {});
    },
  });

  return (
    <Page narrow>
      <form
        noValidate
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <PageHeader
          title="Profile"
          hint="Who the site is about: the hero, about, contact and the Person JSON-LD search engines read."
        />

        <Card>
          <CardTitle
            title="Name and brand"
            hint="The name is the entity search engines learn: keep it consistent everywhere."
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <form.AppField name="name" validators={{ onChange: f.name }}>
              {(x) => (
                <x.TextField label="Full name" required autoComplete="off" />
              )}
            </form.AppField>
            <form.AppField
              name="firstName"
              validators={{ onChange: f.firstName }}
            >
              {(x) => <x.TextField label="First name" required />}
            </form.AppField>
            <form.AppField
              name="lastName"
              validators={{ onChange: f.lastName }}
            >
              {(x) => <x.TextField label="Last name" required />}
            </form.AppField>
            <form.AppField name="title" validators={{ onChange: f.title }}>
              {(x) => (
                <x.TextField
                  label="Title"
                  required
                  className="sm:col-span-2"
                  hint="Job title in the Person JSON-LD and <title>."
                />
              )}
            </form.AppField>
            <form.AppField
              name="siteName"
              validators={{ onChange: f.siteName }}
            >
              {(x) => (
                <x.TextField
                  label="Site name"
                  required
                  hint="The brand: og:site_name."
                />
              )}
            </form.AppField>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <form.AppField name="aliases" validators={{ onChange: f.aliases }}>
              {(x) => (
                <x.TagsField
                  label="Aliases"
                  hint="Other names people search for (alternateName)."
                />
              )}
            </form.AppField>
            <form.AppField name="roles" validators={{ onChange: f.roles }}>
              {(x) => (
                <x.ListField
                  label="Hero roles"
                  required
                  hint="Typed one after another in the hero, in this order."
                  addLabel="Add role"
                />
              )}
            </form.AppField>
          </div>
        </Card>

        <Card>
          <CardTitle title="Hero and about" />
          <div className="grid gap-4">
            <form.AppField name="tagline" validators={{ onChange: f.tagline }}>
              {(x) => <x.TextField label="Tagline" required />}
            </form.AppField>
            <form.AppField name="summary" validators={{ onChange: f.summary }}>
              {(x) => (
                <x.TextareaField
                  label="Summary"
                  required
                  hint="Meta description and the first lines crawlers read."
                />
              )}
            </form.AppField>
            <form.AppField name="about" validators={{ onChange: f.about }}>
              {(x) => (
                <x.ListField
                  label="About paragraphs"
                  required
                  multiline
                  addLabel="Add paragraph"
                />
              )}
            </form.AppField>
            <form.AppField
              name="approach"
              validators={{ onChange: f.approach }}
            >
              {(x) => (
                <x.ListField
                  label="How I work"
                  multiline
                  addLabel="Add point"
                />
              )}
            </form.AppField>
          </div>
        </Card>

        <Card>
          <CardTitle title="Contact" />
          <div className="grid gap-4 sm:grid-cols-2">
            <form.AppField name="email" validators={{ onChange: f.email }}>
              {(x) => <x.TextField label="Email" type="email" required />}
            </form.AppField>
            <form.AppField
              name="whatsapp"
              validators={{ onChange: f.whatsapp }}
            >
              {(x) => (
                <x.TextField
                  label="WhatsApp"
                  required
                  inputMode="numeric"
                  transform={(v) => v.replace(/\D/g, "")}
                  hint="Country code + number, digits only."
                />
              )}
            </form.AppField>
            <form.AppField
              name="twitter.handle"
              validators={{ onChange: f.twitterHandle }}
            >
              {(x) => <x.TextField label="X / Twitter handle" required />}
            </form.AppField>
            <form.AppField
              name="twitter.href"
              validators={{ onChange: f.twitterHref }}
            >
              {(x) => (
                <x.TextField label="X / Twitter URL" required type="url" />
              )}
            </form.AppField>
            <form.AppField
              name="location"
              validators={{ onChange: f.location }}
            >
              {(x) => <x.TextField label="Location" required />}
            </form.AppField>
          </div>
        </Card>

        <Card>
          <CardTitle
            title="Facts and education"
            hint="The facts card in the about section."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <form.AppField
              name="facts.location"
              validators={{ onChange: f.fact }}
            >
              {(x) => <x.TextField label="Fact: location" required />}
            </form.AppField>
            <form.AppField
              name="facts.education"
              validators={{ onChange: f.fact }}
            >
              {(x) => <x.TextField label="Fact: education" required />}
            </form.AppField>
            <form.AppField
              name="facts.specialization"
              validators={{ onChange: f.fact }}
            >
              {(x) => <x.TextField label="Fact: specialization" required />}
            </form.AppField>
            <form.AppField
              name="facts.website"
              validators={{ onChange: f.fact }}
            >
              {(x) => <x.TextField label="Fact: website" required />}
            </form.AppField>
            <form.AppField
              name="education.degree"
              validators={{ onChange: f.degree }}
            >
              {(x) => <x.TextField label="Degree" required />}
            </form.AppField>
            <form.AppField
              name="education.school"
              validators={{ onChange: f.school }}
            >
              {(x) => <x.TextField label="School" required />}
            </form.AppField>
            <form.AppField name="facts.openToWork">
              {(x) => (
                <x.CheckboxField
                  label="Open to work"
                  hint="Shows the availability badge."
                  className="sm:col-span-2"
                />
              )}
            </form.AppField>
          </div>
        </Card>

        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-line bg-surface/95 p-3 backdrop-blur lg:bottom-4">
          <form.AppForm>
            <form.FormError />
            <form.DirtyNote />
            <form.SubmitButton pendingLabel="Saving…">
              Save profile
            </form.SubmitButton>
          </form.AppForm>
        </div>
      </form>
    </Page>
  );
}
