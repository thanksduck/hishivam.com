import { useQuery } from "@tanstack/react-query";
import { Empty } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, call } from "@/lib/api";
import { qk } from "@/lib/query-keys";

/** The Markdown as HTML. Code colours and the site's own type come with the build. */
export function PostPreview({ body }: { body: string }) {
  const { data, error } = useQuery({
    queryKey: qk.postPreview(body),
    queryFn: () => call(api.admin.posts.preview.post({ body })),
    enabled: !!body.trim(),
    gcTime: 0,
  });
  if (!body.trim()) return <Empty>Nothing written yet.</Empty>;
  if (error) return <Empty>{error.message}</Empty>;
  if (data === undefined) return <Skeleton className="h-64 w-full" />;
  return (
    <div
      className="preview"
      // The signed-in author's own Markdown; the CSP blocks inline scripts
      dangerouslySetInnerHTML={{ __html: data }}
    />
  );
}
