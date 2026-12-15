import { useSyncExternalStore } from "react";

type Theme = "dark" | "light";
const KEY = "hishivam-admin-theme";
const subs = new Set<() => void>();

function read(): Theme {
  const saved = localStorage.getItem(KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

/** Called once before the first render (main.tsx): no inline script, the CSP forbids those. */
export function applyTheme(theme = read()) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#07090d" : "#f2f4ef");
}

export function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => (document.documentElement.dataset.theme as Theme) ?? "dark",
  );
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(KEY, next);
    applyTheme(next);
    for (const s of subs) s();
  };
  return { theme, toggle };
}
