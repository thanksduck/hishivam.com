import { snakeCase } from "drizzle-orm/sqlite-core";
import { sortColumn, timestamps } from "../_columns";

/** A group on the stack section (and its tag sphere). */
export const skillGroupsTable = snakeCase.table("skill_groups", (s) => ({
  id: s.integer().primaryKey({ autoIncrement: true }),
  title: s.text().notNull(),
  /** The fake shell command the group is listed under, e.g. `api`. */
  cmd: s.text().notNull().unique(),
  items: s.text({ mode: "json" }).$type<string[]>().notNull(),
  sort: sortColumn(),
  ...timestamps(),
}));

export type InsertSkillGroup = typeof skillGroupsTable.$inferInsert;
export type SelectSkillGroup = typeof skillGroupsTable.$inferSelect;
