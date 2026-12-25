import { SITE_URL } from "@hishivam/config/app";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Archive, ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { BackLink } from "@/components/content/back-link";
import { postState, postTone } from "@/components/content/post-columns";
import { PostForm } from "@/components/content/post-form";
import { PostSchedule } from "@/components/content/post-schedule";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Empty, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { PageSkeleton } from "@/components/ui/skeleton";
import {
  contentQuery,
  type PostRow,
  useContent,
  useContentWrite,
} from "@/hooks/use-content";
import { api } from "@/lib/api";
import { dateTime } from "@/lib/format";

export const Route = createFileRoute("/_admin/posts/$slug")({
  loader: ({ context }) => context.queryClient.prefetchQuery(contentQuery),
  component: EditPostPage,
});

function EditPostPage() {
  const { slug } = Route.useParams();
  const { data } = useContent();
  if (!data) return <PageSkeleton />;
  const post = data.posts.find((p) => p.slug === slug);
  if (!post)
    return (
      <Page narrow>
        <PageHeader
          back={<BackLink to="/posts" label="Posts" />}
          title="Not found"
        />
        <Empty>No post at /blog/{slug}/.</Empty>
      </Page>
    );
  return <EditPost key={String(post.updatedAt)} post={post} />;
}

type Ask = "publish" | "unpublish" | "archive" | "delete";

function EditPost({ post }: { post: PostRow }) {
  const navigate = useNavigate();
  const [ask, setAsk] = useState<null | Ask>(null);
  const state = postState(post);
  const live = state === "published";
  const setStatus = useContentWrite(
    (body: { status: PostRow["status"]; publishAt?: string }) =>
      api.admin.posts({ slug: post.slug }).status.patch(body),
    (body) => live || body.status === "published",
  );
  const remove = useContentWrite(
    () => api.admin.posts({ slug: post.slug }).delete(),
    () => false,
  );
  const close = () => setAsk(null);
  const url = `/blog/${post.slug}/`;

  const dialogs = {
    publish: {
      title: `Publish ${post.title}?`,
      confirmLabel: "Publish now",
      text: `${url} goes public with the next build, and search engines are told about it. Save your edits first.`,
      status: "published",
    },
    unpublish: {
      title: `Unpublish ${post.title}?`,
      confirmLabel: live ? "Unpublish" : "Cancel the schedule",
      text: live
        ? `${url} goes away with the next build (a 404 for search engines). The text stays here.`
        : "It goes back to the drafts and won't go live on its own.",
      status: "draft",
    },
    archive: {
      title: `Archive ${post.title}?`,
      confirmLabel: "Archive",
      text: live
        ? `${url} goes away with the next build (a 404 for search engines). The text stays here.`
        : "It moves out of the drafts list. You can publish it again any time.",
      status: "archived",
    },
  } as const;
  const dialog = ask && ask !== "delete" ? dialogs[ask] : null;

  return (
    <Page narrow>
      <PageHeader
        back={<BackLink to="/posts" label="Posts" />}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {post.title} <Badge tone={postTone[state]}>{state}</Badge>
          </span>
        }
        hint={
          live && post.publishAt
            ? `Live since ${dateTime(post.publishAt)}. Saving rebuilds the site.`
            : "Not on the site yet."
        }
        actions={
          <>
            {live && (
              <a
                href={`${SITE_URL}${url}`}
                target="_blank"
                rel="noreferrer"
                className={buttonClass("ghost")}
              >
                <ExternalLink /> View
              </a>
            )}
            {!live && (
              <Button variant="primary" onClick={() => setAsk("publish")}>
                <Eye /> Publish now
              </Button>
            )}
            {post.status === "published" && (
              <Button onClick={() => setAsk("unpublish")}>
                <EyeOff /> {live ? "Unpublish" : "Unschedule"}
              </Button>
            )}
            {post.status !== "archived" && (
              <Button variant="ghost" onClick={() => setAsk("archive")}>
                <Archive /> Archive
              </Button>
            )}
            {post.status !== "published" && (
              <Button variant="danger" onClick={() => setAsk("delete")}>
                <Trash2 /> Delete
              </Button>
            )}
          </>
        }
      />
      {!live && <PostSchedule post={post} />}
      <PostForm post={post} />

      <ConfirmDialog
        open={!!dialog}
        title={dialog?.title ?? ""}
        confirmLabel={dialog?.confirmLabel ?? ""}
        variant={ask === "publish" ? "primary" : "danger"}
        pending={setStatus.isPending}
        onClose={close}
        onConfirm={() =>
          dialog &&
          setStatus.mutate({ status: dialog.status }, { onSuccess: close })
        }
      >
        {dialog?.text}
      </ConfirmDialog>
      <ConfirmDialog
        open={ask === "delete"}
        title={`Delete ${post.title}?`}
        confirmLabel="Delete for good"
        pending={remove.isPending}
        onClose={close}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: () => void navigate({ to: "/posts" }),
          })
        }
      >
        The post and its text are removed from the database. This can't be
        undone (except from a backup).
      </ConfirmDialog>
    </Page>
  );
}
