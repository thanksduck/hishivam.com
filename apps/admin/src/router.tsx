import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { PageSkeleton } from "./components/ui/skeleton";
import { setUnauthorizedHandler } from "./lib/api";
import { qk } from "./lib/query-keys";
import { routeTree } from "./routeTree.gen";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // revisits within this window render from cache with no refetch; after it, cached data shows
      // at once while it refreshes
      staleTime: 15_000,
      gcTime: 10 * 60_000,
      retry: (n, e) =>
        n < 1 &&
        !(e && "status" in e && (e.status === 401 || e.status === 404)),
    },
  },
});

export const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultPreload: "intent",
  defaultPreloadDelay: 0,
  defaultPreloadStaleTime: 0, // React Query owns data freshness
  defaultPendingComponent: PageSkeleton,
  defaultPendingMs: 80,
  defaultPendingMinMs: 200,
});

// Any 401 means the session ended (expired, or signed out from another device): back to sign-in.
setUnauthorizedHandler(() => {
  if (queryClient.getQueryData(qk.me) === null) return;
  queryClient.setQueryData(qk.me, null);
  const here = router.state.location;
  if (here.pathname !== "/login")
    void router.navigate({ to: "/login", search: { redirect: here.href } });
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
