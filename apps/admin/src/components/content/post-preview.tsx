import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Empty } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, call } from "@/lib/api";
import { qk } from "@/lib/query-keys";

/** The Markdown as HTML, with the site's code colours. Its own type comes with the build. */
export function PostPreview({ body }: { body: string }) {
  const { data, error } = useQuery({
    queryKey: qk.postPreview(body),
    queryFn: () => call(api.admin.posts.preview.post({ body })),
    enabled: !!body.trim(),
    gcTime: 0,
  });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const blocks = ref.current?.querySelectorAll<HTMLElement>(
      "pre > code[class*='language-']",
    );
    if (!data || !blocks?.length) return;
    import("@/lib/highlight")
      .then(({ highlight }) => Promise.all([...blocks].map(highlight)))
      // The code is still readable without colours
      .catch((e) => console.warn("Code highlighting failed", e));
  }, [data]);
  if (!body.trim()) return <Empty>Nothing written yet.</Empty>;
  if (error) return <Empty>{error.message}</Empty>;
  if (data === undefined) return <Skeleton className="h-64 w-full" />;
  return (
    <div
      ref={ref}
      className="preview"
      // The signed-in author's own Markdown; the CSP blocks inline scripts
      dangerouslySetInnerHTML={{ __html: data }}
    />
  );
}
