import { createFormHookContexts } from "@tanstack/react-form";
import { firstError } from "@/_definitions";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

/** Error text once the field was touched (or the form submitted). */
export function useFieldError() {
  const field = useFieldContext<unknown>();
  const { isTouched, errors } = field.state.meta;
  const submitted = field.form.state.submissionAttempts > 0;
  return isTouched || submitted ? firstError(errors) : null;
}
