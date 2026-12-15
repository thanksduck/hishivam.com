import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ApiError, api, call } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

/** The current admin session, or null when signed out (a 401 is an answer here, not an error). */
export const meQuery = queryOptions({
  queryKey: qk.me,
  queryFn: async () => {
    try {
      return await call(api.auth.me.get());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return null;
      throw e;
    }
  },
  staleTime: 60_000,
});

export const useMe = () => useQuery(meQuery);

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const m = useMutation({
    mutationFn: () => call(api.auth.logout.post()),
    onSettled: () => {
      qc.clear();
      qc.setQueryData(qk.me, null);
      void navigate({ to: "/login" });
    },
    onSuccess: () => toast.ok("Signed out"),
  });
  return { logout: () => m.mutate(), isLoggingOut: m.isPending };
}
