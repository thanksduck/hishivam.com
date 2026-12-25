import { createFileRoute } from "@tanstack/react-router";
import { BackLink } from "@/components/content/back-link";
import { PostForm } from "@/components/content/post-form";
import { Page } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/card";
import { contentQuery } from "@/hooks/use-content";

export const Route = createFileRoute("/_admin/posts/new")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: () => (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/posts" label="Posts" />}
        title="New post"
        hint="It starts as a draft: nothing goes public until you publish or schedule it."
      />
      <PostForm />
    </Page>
  ),
});
