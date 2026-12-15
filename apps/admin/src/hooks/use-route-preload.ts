import { type AnyRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import type { MenuItem } from "@/config/menu";

// Safari lacks requestIdleCallback.
const idle = (cb: () => void) =>
  typeof window.requestIdleCallback === "function"
    ? window.requestIdleCallback(cb, { timeout: 2000 })
    : setTimeout(cb, 300);

/** Warms every menu route's code chunk when idle; returns a preload for hover / press / focus. */
export function useRoutePreload(menu: MenuItem[]) {
  const router = useRouter();
  const paths = menu.map((m) => m.path).join("|");

  useEffect(() => {
    const byPath = router.routesByPath as unknown as Record<
      string,
      AnyRoute | undefined
    >;
    const queue = paths
      .split("|")
      .map((p) => byPath[p] ?? byPath[`${p}/`])
      .filter((r): r is AnyRoute => !!r);
    let cancelled = false;
    const next = () => {
      const route = queue.shift();
      if (cancelled || !route) return;
      Promise.resolve(router.loadRouteChunk(route))
        .catch(() => {})
        .finally(() => idle(next));
    };
    idle(next);
    return () => {
      cancelled = true;
    };
  }, [router, paths]);

  return (item: MenuItem) => {
    router.preloadRoute({ to: item.path }).catch(() => {});
  };
}
