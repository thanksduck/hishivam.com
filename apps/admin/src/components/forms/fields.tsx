import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useId,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FieldShell, type ShellProps } from "./field-shell";
import { useFieldContext, useFieldError } from "./form-context";

type InputProps = Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "onBlur" | "name" | "id"
>;

/** A text input bound to a string field. */
export function TextField({
  label,
  hint,
  required,
  className,
  transform,
  ...inputProps
}: ShellProps & InputProps & { transform?: (v: string) => string }) {
  const field = useFieldContext<string>();
  const error = useFieldError();
  return (
    <FieldShell
      label={label}
      hint={hint}
      required={required}
      className={className}
      error={error}
    >
      {(a11y) => (
        <Input
          {...inputProps}
          {...a11y}
          name={field.name}
          value={field.state.value}
          onChange={(e) =>
            field.handleChange(
              transform ? transform(e.target.value) : e.target.value,
            )
          }
          onBlur={field.handleBlur}
        />
      )}
    </FieldShell>
  );
}

export function TextareaField({
  label,
  hint,
  required,
  className,
  rows = 3,
  placeholder,
}: ShellProps & { rows?: number; placeholder?: string }) {
  const field = useFieldContext<string>();
  const error = useFieldError();
  return (
    <FieldShell
      label={label}
      hint={hint}
      required={required}
      className={className}
      error={error}
    >
      {(a11y) => (
        <Textarea
          {...a11y}
          rows={rows}
          placeholder={placeholder}
          name={field.name}
          value={field.state.value}
          onChange={(e) => field.handleChange(e.target.value)}
          onBlur={field.handleBlur}
        />
      )}
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  required,
  className,
  options,
}: ShellProps & { options: readonly { value: string; label: string }[] }) {
  const field = useFieldContext<string>();
  const error = useFieldError();
  return (
    <FieldShell
      label={label}
      hint={hint}
      required={required}
      className={className}
      error={error}
    >
      {(a11y) => (
        <Select
          {...a11y}
          name={field.name}
          value={field.state.value}
          onChange={(e) => field.handleChange(e.target.value)}
          onBlur={field.handleBlur}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </FieldShell>
  );
}

/** A boolean as a checkbox row with a description. */
export function CheckboxField({ label, hint, className }: ShellProps) {
  const field = useFieldContext<boolean>();
  const id = useId();
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-line bg-bg/40 p-3",
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        name={field.name}
        checked={field.state.value}
        onChange={(e) => field.handleChange(e.target.checked)}
        onBlur={field.handleBlur}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 size-4 cursor-pointer accent-[var(--accent)]"
      />
      <label htmlFor={id} className="cursor-pointer text-sm">
        <span className="font-semibold">{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="block text-xs text-muted">
            {hint}
          </span>
        )}
      </label>
    </div>
  );
}

const move = <T,>(xs: T[], i: number, j: number) => {
  const next = [...xs];
  const [x] = next.splice(i, 1);
  next.splice(j, 0, x as T);
  return next;
};

/** An ordered list of strings: paragraphs (multiline) or short lines, with add / remove / move. */
export function ListField({
  label,
  hint,
  required,
  className,
  multiline,
  addLabel = "Add",
  placeholder,
}: ShellProps & {
  multiline?: boolean;
  addLabel?: string;
  placeholder?: string;
}) {
  const field = useFieldContext<string[]>();
  const error = useFieldError();
  const items = field.state.value;
  const set = (next: string[]) => field.handleChange(next);
  return (
    <FieldShell
      label={label}
      hint={hint}
      required={required}
      className={className}
      error={error}
    >
      {(a11y) => (
        <div
          className="space-y-2"
          id={a11y.id}
          aria-describedby={a11y["aria-describedby"]}
        >
          {items.map((value, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="mt-3 w-5 shrink-0 text-right font-mono text-[10px] text-muted">
                {i + 1}
              </span>
              {multiline ? (
                <Textarea
                  aria-label={`${typeof label === "string" ? label : "Item"} ${i + 1}`}
                  aria-invalid={a11y["aria-invalid"] && !value.trim()}
                  rows={3}
                  value={value}
                  placeholder={placeholder}
                  onChange={(e) =>
                    set(items.map((x, j) => (j === i ? e.target.value : x)))
                  }
                  onBlur={field.handleBlur}
                />
              ) : (
                <Input
                  aria-label={`${typeof label === "string" ? label : "Item"} ${i + 1}`}
                  aria-invalid={a11y["aria-invalid"] && !value.trim()}
                  value={value}
                  placeholder={placeholder}
                  onChange={(e) =>
                    set(items.map((x, j) => (j === i ? e.target.value : x)))
                  }
                  onBlur={field.handleBlur}
                />
              )}
              <div
                className={cn("flex shrink-0 gap-0.5", multiline && "flex-col")}
              >
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Move up"
                  disabled={i === 0}
                  onClick={() => set(move(items, i, i - 1))}
                >
                  <ArrowUp />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Move down"
                  disabled={i === items.length - 1}
                  onClick={() => set(move(items, i, i + 1))}
                >
                  <ArrowDown />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Remove"
                  onClick={() => set(items.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              </div>
            </div>
          ))}
          <Button size="sm" onClick={() => set([...items, ""])}>
            <Plus /> {addLabel}
          </Button>
        </div>
      )}
    </FieldShell>
  );
}

/** Short tags as chips: Enter or comma adds, Backspace on empty removes the last. */
export function TagsField({
  label,
  hint,
  required,
  className,
  placeholder = "Type and press Enter",
}: ShellProps & { placeholder?: string }) {
  const field = useFieldContext<string[]>();
  const error = useFieldError();
  const [draft, setDraft] = useState("");
  const tags = field.state.value;
  const add = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const next = [...tags];
    for (const p of parts) if (!next.includes(p)) next.push(p);
    if (next.length !== tags.length) field.handleChange(next);
    setDraft("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && !draft && tags.length) {
      field.handleChange(tags.slice(0, -1));
    }
  };
  return (
    <FieldShell
      label={label}
      hint={hint}
      required={required}
      className={className}
      error={error}
    >
      {(a11y) => (
        <div
          className={cn(
            "flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-line bg-bg/60 px-2 py-1.5 focus-within:border-accent",
            a11y["aria-invalid"] && "border-danger",
          )}
        >
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-lg bg-surface-2 py-0.5 pr-1 pl-2 font-mono text-xs"
            >
              {t}
              <button
                type="button"
                aria-label={`Remove ${t}`}
                onClick={() => field.handleChange(tags.filter((x) => x !== t))}
                className="cursor-pointer rounded p-0.5 text-muted hover:text-fg"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <input
            {...a11y}
            value={draft}
            placeholder={tags.length ? "" : placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            onBlur={() => {
              if (draft.trim()) add(draft);
              field.handleBlur();
            }}
            className="h-7 min-w-24 flex-1 bg-transparent px-1 text-sm focus:outline-none"
          />
        </div>
      )}
    </FieldShell>
  );
}
