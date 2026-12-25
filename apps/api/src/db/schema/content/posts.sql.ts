import { index, snakeCase } from "drizzle-orm/sqlite-core";
import { contentStatuses } from "$/types/content";
import { timestamps } from "../_columns";
import { projectsTable } from "./projects.sql";

/** A blog post at /blog/<slug>/. Live when `published` and `publishAt` has passed; a future
 * `publishAt` means scheduled (lib/scheduler). Renaming a slug needs a 301 in nginx. */
export const postsTable = snakeCase.table(
  "posts",
  (s) => ({
    slug: s.text().primaryKey(),
    title: s.text().notNull(),
    /** The meta description, and the text on the blog index and in the feed. */
    description: s.text().notNull(),
    /** Markdown. The page prints the title as its h1, so sections start at ##. */
    body: s.text().notNull(),
    tags: s.text({ mode: "json" }).$type<string[]>().notNull(),
    /** The project it is about: the post links to its case study and borrows its share card. */
    projectSlug: s.text().references(() => projectsTable.slug, {
      onDelete: "set null",
    }),
    status: s.text({ enum: contentStatuses }).notNull().default("draft"),
    publishAt: s.integer({ mode: "timestamp_ms" }),
    ...timestamps(),
  }),
  (t) => [index("posts_project_idx").on(t.projectSlug)],
);

export type InsertPost = typeof postsTable.$inferInsert;
export type SelectPost = typeof postsTable.$inferSelect;
