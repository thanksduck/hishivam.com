import { z } from "zod";

// Input-level schemas for the admin's forms. The numbers come from the API's LIMITS
// (@hishivam/api/types/limits), the same ones its TypeBox schemas use.

export const zStr = (max: number, label = "This") =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `At most ${max} characters.`);

/** Empty is fine (becomes null in the payload). */
export const zOptStr = (max: number) =>
  z.string().trim().max(max, `At most ${max} characters.`);

export const zUrl = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters.`)
    .regex(/^https?:\/\/\S+$/, "A full URL, starting with https://");

export const zPattern = (pattern: string, message: string, max?: number) => {
  const s = z.string().trim().regex(new RegExp(pattern), message);
  return max ? s.max(max, `At most ${max} characters.`) : s;
};

/** A list of short strings (tags, paragraphs, bullet points). */
export const zList = (
  { items, each }: { items: number; each: number },
  min = 0,
  label = "item",
) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, "Empty rows aren't saved: fill or remove them.")
        .max(each, `Each at most ${each} characters.`),
    )
    .min(min, min === 1 ? `Add at least one ${label}.` : `Add at least ${min}.`)
    .max(items, `At most ${items}.`);

/** First error message of a TanStack Form field, whatever produced it. */
export function firstError(errors: readonly unknown[]): string | null {
  for (const e of errors) {
    if (!e) continue;
    if (typeof e === "string") return e;
    if (Array.isArray(e)) {
      const inner = firstError(e);
      if (inner) return inner;
      continue;
    }
    const m = (e as { message?: string }).message;
    if (m) return m;
  }
  return null;
}

/** The first issue of a payload schema, as "field: message", for a form-level onSubmit validator. */
export function firstIssue(result: z.ZodSafeParseResult<unknown>) {
  if (result.success) return undefined;
  const i = result.error.issues[0];
  if (!i) return "Check the form.";
  const path = i.path.join(".");
  return path ? `${path}: ${i.message}` : i.message;
}
