import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, call, callMsg } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

/** Everything editable, drafts included (one small response, from the API's memory). */
export const contentQuery = queryOptions({
  queryKey: qk.content,
  queryFn: () => call(api.admin.content.get()),
});
export const useContent = () => useQuery(contentQuery);

export type Content = NonNullable<ReturnType<typeof useContent>["data"]>;
export type ProjectRow = Content["projects"][number];
export type PostRow = Content["posts"][number];
export type LinkRow = Content["links"][number];
export type ExperienceRow = Content["experience"][number];
export type SkillGroupRow = Content["skillGroups"][number];

/** Screenshot files the site has (for `image` / `phone.image`). */
export const useMedia = () =>
  useQuery({
    queryKey: qk.media,
    queryFn: () => call(api.admin.media.get()),
    staleTime: 5 * 60_000,
  });

/**
 * A content write: toast the server's message, refresh the content and the build panel (every write
 * queues a site build, unless `rebuilds` says this one changes nothing public). Errors are toasted
 * too, and rethrown so a form stays dirty.
 */
export function useContentWrite<V, R extends { data: unknown; error: unknown }>(
  fn: (v: V) => Promise<R>,
  rebuilds: (v: V) => boolean = () => true,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: V) => callMsg(fn(v)),
    onSuccess: ({ message }, v) => {
      toast.ok(
        rebuilds(v)
          ? `${message}. The site rebuilds in a few seconds.`
          : `${message}.`,
      );
      void qc.invalidateQueries({ queryKey: qk.content });
      void qc.invalidateQueries({ queryKey: qk.builds });
    },
    onError: (e) => toast.error(e),
  });
}
