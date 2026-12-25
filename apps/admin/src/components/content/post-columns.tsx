import { SITE_URL } from "@hishivam/config/app";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import type { Column } from "@/components/ui/data-table";
import type { PostRow } from "@/hooks/use-content";
import { ago, dateTime } from "@/lib/format";

/** The status as a reader sees it: a published post with a date to come is scheduled. */
export const postState = (p: PostRow) =>
  p.status === "published" && p.publishAt && new Date(p.publishAt) > new Date()
    ? "scheduled"
    : p.status;
export type PostState = ReturnType<typeof postState>;

export const postTone: Record<PostState, Tone> = {
  published: "ok",
  scheduled: "info",
  draft: "warn",
  archived: "muted",
};

export const postColumns: Column<PostRow>[] = [
  {
    id: "title",
    header: "Post",
    cell: (p) => (
      <Link
        to="/posts/$slug"
        params={{ slug: p.slug }}
        className="group/link block min-w-0"
      >
        <span className="font-semibold group-hover/link:text-accent">
          {p.title}
        </span>
        <span className="block truncate font-mono text-xs text-muted">
          /blog/{p.slug}/
        </span>
      </Link>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (p) => {
      const state = postState(p);
      return (
        <>
          <Badge tone={postTone[state]}>{state}</Badge>
          {state === "scheduled" && p.publishAt && (
            <span className="mt-1 block text-xs text-muted">
              {dateTime(p.publishAt)}
            </span>
          )}
        </>
      );
    },
  },
  {
    id: "updated",
    header: "Edited",
    className: "hidden md:table-cell",
    cell: (p) => (
      <span title={dateTime(p.updatedAt)} className="text-muted">
        {ago(p.updatedAt)}
      </span>
    ),
  },
  {
    id: "open",
    header: <span className="sr-only">Open</span>,
    className: "text-right",
    cell: (p) =>
      postState(p) === "published" ? (
        <a
          href={`${SITE_URL}/blog/${p.slug}/`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${p.title} on the site`}
          className="inline-grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
        >
          <ExternalLink className="size-4" />
        </a>
      ) : null,
  },
];
