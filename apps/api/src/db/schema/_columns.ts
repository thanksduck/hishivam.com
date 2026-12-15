import { sql } from "drizzle-orm";
import { integer } from "drizzle-orm/sqlite-core";

/** Unix-ms timestamps set by SQLite, so rows written outside the app get them too. */
export const timestamps = () => ({
  createdAt: integer({ mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
  updatedAt: integer({ mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`)
    .$onUpdate(() => new Date()),
});

/** Display order within a list: lower first. */
export const sortColumn = () => integer().notNull().default(0);
