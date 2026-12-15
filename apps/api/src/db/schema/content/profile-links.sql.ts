import { snakeCase } from "drizzle-orm/sqlite-core";
import { sortColumn, timestamps } from "../_columns";

/** Profiles elsewhere (GitHub, LinkedIn…): the footer, contact links and JSON-LD `sameAs`.
 * Store the direct profile URL, never a short link. */
export const profileLinksTable = snakeCase.table("profile_links", (s) => ({
  id: s.integer().primaryKey({ autoIncrement: true }),
  label: s.text().notNull(),
  href: s.text().notNull().unique(),
  sort: sortColumn(),
  ...timestamps(),
}));

export type InsertProfileLink = typeof profileLinksTable.$inferInsert;
export type SelectProfileLink = typeof profileLinksTable.$inferSelect;
