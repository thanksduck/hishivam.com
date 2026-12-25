import { LIMITS } from "@hishivam/api/types/limits";
import { useEffect, useRef } from "react";
import { zStr } from "@/_definitions";
import { useAppForm } from "@/components/forms/app-form";
import { Button } from "@/components/ui/button";
import { type FileItem, useRenameFile } from "@/hooks/use-files";

const zName = zStr(LIMITS.files.name, "A name");

/** Mounted while open. */
export function RenameDialog({
  file,
  onClose,
}: {
  file: FileItem;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const rename = useRenameFile();
  const form = useAppForm({
    defaultValues: { name: file.name },
    onSubmit: async ({ value }) => {
      try {
        await rename.mutateAsync({ file, name: value.name.trim() });
        onClose();
      } catch {}
    },
  });
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={`Rename ${file.name}`}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-6 text-fg shadow-2xl"
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField
          name="name"
          validators={{ onChange: zName, onSubmit: zName }}
        >
          {(x) => (
            <x.TextField
              label="File name"
              hint="Keep the ending (.pdf, .jpg) so other apps can open it."
              autoComplete="off"
            />
          )}
        </form.AppField>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <form.AppForm>
            <form.SubmitButton pendingLabel="Renaming…">
              Rename
            </form.SubmitButton>
          </form.AppForm>
        </div>
      </form>
    </dialog>
  );
}
