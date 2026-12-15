import { type ReactNode, useId } from "react";
import { Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type ShellProps = {
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
};

/** Label + control + hint-or-error, wired with id / aria-invalid / aria-describedby. */
export function FieldShell({
  label,
  hint,
  required,
  className,
  error,
  children,
}: ShellProps & {
  error: string | null;
  children: (a11y: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-accent">*</span>}
      </Label>
      {children({
        id,
        "aria-invalid": !!error,
        "aria-describedby": error || hint ? msgId : undefined,
      })}
      {error ? (
        <p
          id={msgId}
          role="alert"
          className="text-xs font-semibold text-danger"
        >
          {error}
        </p>
      ) : (
        hint && (
          <div id={msgId} className="text-xs text-muted">
            {hint}
          </div>
        )
      )}
    </div>
  );
}
