import { createFormHook } from "@tanstack/react-form";
import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { firstError } from "@/_definitions";
import { Button } from "@/components/ui/button";
import {
  CheckboxField,
  ListField,
  SelectField,
  TagsField,
  TextareaField,
  TextField,
} from "./fields";
import { fieldContext, formContext, useFormContext } from "./form-context";

/** Submit that tracks the form's own submitting state; disabled until something changed. */
function SubmitButton({
  children,
  pendingLabel,
  requireDirty = true,
}: {
  children: ReactNode;
  pendingLabel?: ReactNode;
  requireDirty?: boolean;
}) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(s) => [s.isSubmitting, s.isDirty] as const}>
      {([isSubmitting, isDirty]) => (
        <Button
          type="submit"
          variant="primary"
          pending={isSubmitting}
          disabled={requireDirty && !isDirty}
        >
          {isSubmitting ? (pendingLabel ?? children) : children}
        </Button>
      )}
    </form.Subscribe>
  );
}

/** The form-level `validators.onSubmit` message (payload rules spanning fields). */
function FormError() {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(s) => firstError(s.errors)}>
      {(msg) =>
        msg ? (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
          >
            <CircleAlert className="size-4 shrink-0" /> {msg}
          </p>
        ) : null
      }
    </form.Subscribe>
  );
}

/** "Unsaved changes" hint next to the submit button. */
function DirtyNote() {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(s) => s.isDirty && !s.isSubmitting}>
      {(dirty) =>
        dirty ? (
          <span className="text-xs text-warn">Unsaved changes</span>
        ) : null
      }
    </form.Subscribe>
  );
}

/**
 * Every admin form: `useAppForm` is `useForm` with these field components bound. Each field component
 * subscribes to its own field only, so typing never re-renders the rest of the page.
 */
export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    TextareaField,
    SelectField,
    CheckboxField,
    ListField,
    TagsField,
  },
  formComponents: { SubmitButton, FormError, DirtyNote },
});
