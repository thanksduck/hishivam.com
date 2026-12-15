import { index, snakeCase } from "drizzle-orm/sqlite-core";
import {
  type CoverKind,
  contentStatuses,
  coverKinds,
  type Link,
  type PhoneShot,
} from "$/types/content";
import { sortColumn, timestamps } from "../_columns";

/** A project and its case-study page at /projects/<slug>/. Renaming a slug needs a 301 in nginx. */
export const projectsTable = snakeCase.table(
  "projects",
  (s) => ({
    slug: s.text().primaryKey(),
    title: s.text().notNull(),
    kicker: s.text().notNull(),
    summary: s.text().notNull(),
    description: s.text({ mode: "json" }).$type<string[]>().notNull(),
    highlights: s.text({ mode: "json" }).$type<string[]>().notNull(),
    stack: s.text({ mode: "json" }).$type<string[]>().notNull(),
    /** What Shivam did. "Founder…" makes him the app's JSON-LD author, anything else a contributor. */
    role: s.text().notNull(),
    year: s.text(),
    /** Card / cover accent colour (CSS colour or var()). */
    accent: s.text().notNull(),
    /** A screenshot file in the site's assets, or an animated SVG cover. */
    image: s.text(),
    cover: s.text({ enum: coverKinds }).$type<CoverKind>(),
    /** Fake URL shown in the cover's window bar. */
    path: s.text(),
    links: s.text({ mode: "json" }).$type<Link[]>().notNull(),
    phone: s.text({ mode: "json" }).$type<PhoneShot>(),
    /** schema.org applicationCategory, for apps with a store listing. */
    appCategory: s.text(),
    /** Featured projects get the big sticky stacking cards. */
    featured: s.integer({ mode: "boolean" }).notNull().default(false),
    status: s.text({ enum: contentStatuses }).notNull().default("draft"),
    sort: sortColumn(),
    ...timestamps(),
  }),
  (t) => [index("projects_status_sort_idx").on(t.status, t.sort)],
);

export type InsertProject = typeof projectsTable.$inferInsert;
export type SelectProject = typeof projectsTable.$inferSelect;
