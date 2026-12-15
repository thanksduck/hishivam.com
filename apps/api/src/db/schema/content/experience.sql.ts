import { snakeCase } from "drizzle-orm/sqlite-core";
import { sortColumn, timestamps } from "../_columns";

/** One role on the experience timeline. */
export const experienceTable = snakeCase.table("experience", (s) => ({
  id: s.integer().primaryKey({ autoIncrement: true }),
  company: s.text().notNull(),
  role: s.text().notNull(),
  place: s.text().notNull(),
  /** As shown, e.g. "2025 — Present". */
  period: s.text().notNull(),
  current: s.integer({ mode: "boolean" }).notNull().default(false),
  points: s.text({ mode: "json" }).$type<string[]>().notNull(),
  tags: s.text({ mode: "json" }).$type<string[]>().notNull(),
  sort: sortColumn(),
  ...timestamps(),
}));

export type InsertExperience = typeof experienceTable.$inferInsert;
export type SelectExperience = typeof experienceTable.$inferSelect;
