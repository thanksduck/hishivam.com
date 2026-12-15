import { useSyncExternalStore } from "react";

/** A tiny toast store (no library: the admin's CSP has no 'unsafe-inline' for injected <style> tags). */
export type Toast = { id: number; kind: "ok" | "error"; text: string };

let toasts: Toast[] = [];
let next = 1;
const subs = new Set<() => void>();
const emit = () => {
  for (const s of subs) s();
};

function push(kind: Toast["kind"], text: string) {
  const id = next++;
  toasts = [...toasts.slice(-3), { id, kind, text }];
  emit();
  setTimeout(() => dismiss(id), kind === "error" ? 7000 : 3500);
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  ok: (text: string) => push("ok", text),
  error: (e: unknown) =>
    push("error", e instanceof Error ? e.message : String(e)),
};

export const useToasts = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => toasts,
  );
