import { SITE_URL } from "@hishivam/config/app";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Star } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import type { Column } from "@/components/ui/data-table";
import type { ProjectRow } from "@/hooks/use-content";
import { ago, dateTime } from "@/lib/format";

export const statusTone: Record<string, Tone> = {
  published: "ok",
  draft: "warn",
  archived: "muted",
};

export const projectColumns: Column<ProjectRow>[] = [
  {
    id: "title",
    header: "Project",
    cell: (p) => (
      <Link
        to="/projects/$slug"
        params={{ slug: p.slug }}
        className="group/link block min-w-0"
      >
        <span className="flex items-center gap-2 font-semibold group-hover/link:text-accent">
          {p.title}
          {p.featured && (
            <Star
              className="size-3.5 fill-current text-warn"
              aria-label="Featured"
            />
          )}
        </span>
        <span className="block truncate font-mono text-xs text-muted">
          /projects/{p.slug}/
        </span>
      </Link>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (p) => <Badge tone={statusTone[p.status]}>{p.status}</Badge>,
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
      p.status === "published" ? (
        <a
          href={`${SITE_URL}/projects/${p.slug}/`}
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
