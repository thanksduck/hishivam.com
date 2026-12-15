import { snakeCase } from "drizzle-orm/sqlite-core";
import { type BuildStatus, buildStatuses } from "$/types/auth";
import { timestamps } from "../_columns";

/** Site builds and rollbacks (lib/builder), so the admin's build history survives API restarts. */
export const buildsTable = snakeCase.table("builds", (s) => ({
  /** The release name (UTC stamp), also for rollbacks: `rollback-<stamp>`. */
  id: s.text().primaryKey(),
  reason: s.text().notNull(),
  status: s.text({ enum: buildStatuses }).$type<BuildStatus>().notNull(),
  startedAt: s.integer({ mode: "timestamp_ms" }).notNull(),
  ms: s.integer(),
  log: s.text({ mode: "json" }).$type<string[]>().notNull(),
  error: s.text(),
  ...timestamps(),
}));

export type InsertBuild = typeof buildsTable.$inferInsert;
export type SelectBuild = typeof buildsTable.$inferSelect;
