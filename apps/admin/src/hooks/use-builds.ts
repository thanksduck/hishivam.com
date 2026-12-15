import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, call, callMsg } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

/** The build panel's data; polls every 2 s while a build runs or is queued (a write queues one). */
export function useBuilds() {
  return useQuery({
    queryKey: qk.builds,
    queryFn: () => call(api.admin.builds.get()),
    refetchInterval: (q) =>
      q.state.data?.running || q.state.data?.queued ? 2000 : 30_000,
  });
}
export type BuildsData = NonNullable<ReturnType<typeof useBuilds>["data"]>;
export type BuildRow = BuildsData["builds"][number];

export function useBuildLog(id: string | undefined, running: boolean) {
  return useQuery({
    queryKey: qk.build(id ?? ""),
    queryFn: () => call(api.admin.builds({ id: id! }).get()),
    enabled: !!id,
    refetchInterval: running ? 1500 : false,
  });
}

export function useRebuild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => callMsg(api.admin.builds.post()),
    onSuccess: ({ message }) => {
      toast.ok(message);
      // the build registers a moment after the request
      setTimeout(() => void qc.invalidateQueries({ queryKey: qk.builds }), 400);
    },
    onError: (e) => toast.error(e),
  });
}

export function useRollback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (release: string) =>
      callMsg(api.admin.builds.rollback.post({ release })),
    onSuccess: ({ data }) => {
      toast.ok(`Live: ${data.reason.replace("rollback to ", "")}`);
      void qc.invalidateQueries({ queryKey: qk.builds });
    },
    onError: (e) => toast.error(e),
  });
}
