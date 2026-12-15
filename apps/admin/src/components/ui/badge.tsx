import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  ok: "border-accent/40 bg-accent/10 text-accent",
  info: "border-cyan/40 bg-cyan/10 text-cyan",
  warn: "border-warn/40 bg-warn/10 text-warn",
  danger: "border-danger/40 bg-danger/10 text-danger",
  muted: "border-line bg-surface-2 text-muted",
} as const;
export type Tone = keyof typeof tones;

export function Badge({
  tone = "muted",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
