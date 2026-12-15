import { sql } from "drizzle-orm";
import { check, snakeCase } from "drizzle-orm/sqlite-core";
import type { Education, Facts } from "$/types/content";
import { timestamps } from "../_columns";

/** The one person the site is about: always the single row with id 1. */
export const profileTable = snakeCase.table(
  "profile",
  (s) => ({
    id: s.integer().primaryKey().default(1),
    name: s.text().notNull(),
    firstName: s.text().notNull(),
    lastName: s.text().notNull(),
    title: s.text().notNull(),
    /** The brand ("Hi Shivam"): <title>, og:site_name, WebSite JSON-LD. */
    siteName: s.text().notNull(),
    /** Other names people search for; WebSite/Person alternateName. */
    aliases: s.text({ mode: "json" }).$type<string[]>().notNull(),
    /** The hero typer, in order. */
    roles: s.text({ mode: "json" }).$type<string[]>().notNull(),
    location: s.text().notNull(),
    tagline: s.text().notNull(),
    summary: s.text().notNull(),
    email: s.text().notNull(),
    /** Country code + number, digits only (wa.me links). */
    whatsapp: s.text().notNull(),
    twitter: s
      .text({ mode: "json" })
      .$type<{ handle: string; href: string }>()
      .notNull(),
    about: s.text({ mode: "json" }).$type<string[]>().notNull(),
    approach: s.text({ mode: "json" }).$type<string[]>().notNull(),
    facts: s.text({ mode: "json" }).$type<Facts>().notNull(),
    education: s.text({ mode: "json" }).$type<Education>().notNull(),
    ...timestamps(),
  }),
  (t) => [check("profile_single_row", sql`${t.id} = 1`)],
);

export type InsertProfile = typeof profileTable.$inferInsert;
export type SelectProfile = typeof profileTable.$inferSelect;
