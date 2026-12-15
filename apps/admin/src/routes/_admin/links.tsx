import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { type LinkValues, zLink } from "@/_definitions";
import { moved, ReorderButtons } from "@/components/content/reorder";
import { useAppForm } from "@/components/forms/app-form";
import { Page } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  contentQuery,
  type LinkRow,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_admin/links")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: LinksPage,
});

function LinksPage() {
  const { data } = useContent();
  const reorder = useContentWrite((ids: number[]) =>
    api.admin.links.order.put({ ids }),
  );
  const links = data?.links;
  return (
    <Page narrow>
      <PageHeader
        title="Profile links"
        hint="Your profiles elsewhere: the footer, the contact section and JSON-LD sameAs. Use the direct profile URL, never a short link."
      />
      <Card>
        <CardTitle title="Links" hint="Shown in this order." />
        {!links ? (
          <TableSkeleton rows={4} />
        ) : links.length ? (
          <ul className="space-y-3">
            {links.map((l, i) => (
              <li
                key={`${l.id}-${String(l.updatedAt)}`}
                className="flex items-start gap-2"
              >
                <ReorderButtons
                  label={l.label}
                  index={i}
                  count={links.length}
                  disabled={reorder.isPending}
                  onMove={(to) =>
                    reorder.mutate(moved(links, i, to).map((x) => x.id))
                  }
                />
                <LinkRowForm link={l} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No links yet.</Empty>
        )}
      </Card>
      <Card className="mt-6">
        <CardTitle title="Add a link" />
        <NewLinkForm />
      </Card>
    </Page>
  );
}

function LinkFields({ form }: { form: ReturnType<typeof useLinkForm> }) {
  return (
    <>
      <form.AppField name="label" validators={{ onChange: zLink.shape.label }}>
        {(x) => (
          <x.TextField
            label="Label"
            required
            placeholder="GitHub"
            className="sm:w-40"
          />
        )}
      </form.AppField>
      <form.AppField name="href" validators={{ onChange: zLink.shape.href }}>
        {(x) => (
          <x.TextField
            label="URL"
            required
            type="url"
            placeholder="https://github.com/…"
            className="flex-1"
          />
        )}
      </form.AppField>
    </>
  );
}

function useLinkForm(
  initial: LinkValues,
  submit: (v: LinkValues) => Promise<unknown>,
) {
  return useAppForm({
    defaultValues: initial,
    onSubmit: async ({ value }) => {
      await submit(zLink.parse(value)).catch(() => {});
    },
  });
}

function LinkRowForm({ link }: { link: LinkRow }) {
  const save = useContentWrite((v: LinkValues) =>
    api.admin.links({ id: link.id }).put(v),
  );
  const remove = useContentWrite(() =>
    api.admin.links({ id: link.id }).delete(),
  );
  const [confirm, setConfirm] = useState(false);
  const form = useLinkForm({ label: link.label, href: link.href }, (v) =>
    save.mutateAsync(v),
  );
  return (
    <form
      noValidate
      className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl border border-line bg-bg/40 p-3 sm:flex-row sm:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <LinkFields form={form} />
      <div className="flex items-center gap-1 sm:mt-6">
        <form.AppForm>
          <form.SubmitButton>Save</form.SubmitButton>
        </form.AppForm>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Remove ${link.label}`}
          onClick={() => setConfirm(true)}
        >
          <Trash2 />
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        title={`Remove ${link.label}?`}
        confirmLabel="Remove"
        pending={remove.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={() =>
          remove.mutate(undefined, { onSuccess: () => setConfirm(false) })
        }
      >
        It disappears from the footer, the contact section and the JSON-LD.
      </ConfirmDialog>
    </form>
  );
}

function NewLinkForm() {
  const add = useContentWrite((v: LinkValues) => api.admin.links.post(v));
  const form = useAppForm({
    defaultValues: { label: "", href: "" } as LinkValues,
    onSubmit: async ({ value, formApi }) => {
      try {
        await add.mutateAsync(zLink.parse(value));
        formApi.reset();
      } catch {}
    },
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <LinkFields form={form} />
      <div className="sm:mt-6">
        <form.AppForm>
          <form.SubmitButton pendingLabel="Adding…">
            <Plus /> Add
          </form.SubmitButton>
        </form.AppForm>
      </div>
    </form>
  );
}
