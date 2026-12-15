import { CircleAlert, CircleCheck, X } from "lucide-react";
import { dismiss, useToasts } from "@/lib/toast";
import { cn } from "@/lib/utils";

export function Toaster() {
  const toasts = useToasts();
  return (
    <section
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 top-3 z-[200] flex flex-col items-center gap-2 px-3"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex w-full max-w-sm animate-[toast-in_0.18s_ease-out] items-start gap-2.5 rounded-xl border bg-surface px-3.5 py-3 text-sm shadow-2xl",
            t.kind === "error" ? "border-danger/50" : "border-accent/40",
          )}
        >
          {t.kind === "error" ? (
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" />
          ) : (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-accent" />
          )}
          <p className="min-w-0 flex-1">{t.text}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss"
            className="cursor-pointer text-muted hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </section>
  );
}
