import { index, snakeCase } from "drizzle-orm/sqlite-core";
import { type SessionState, sessionStates } from "$/types/auth";
import { timestamps } from "../_columns";

/**
 * One admin sign-in (Telegram confirm → opaque cookie). Only the SHA-256 of the token is stored, so a copy
 * of the database (backups in R2) can't be replayed as a cookie. Active rows are mirrored in memory
 * (sessionService); `expiresAt` / `lastSeenAt` are written back at most every few minutes.
 */
export const adminSessionsTable = snakeCase.table(
  "admin_sessions",
  (s) => ({
    id: s.integer().primaryKey({ autoIncrement: true }),
    tokenHash: s.text().notNull().unique(),
    telegramId: s.integer().notNull(),
    state: s
      .text({ enum: sessionStates })
      .$type<SessionState>()
      .notNull()
      .default("active"),
    ip: s.text(),
    userAgent: s.text(),
    /** Rolling: now + idle days on each request, never past `maxExpiresAt`. */
    expiresAt: s.integer({ mode: "timestamp_ms" }).notNull(),
    /** Hard cap from sign-in: a session never outlives this, however active. */
    maxExpiresAt: s.integer({ mode: "timestamp_ms" }).notNull(),
    lastSeenAt: s.integer({ mode: "timestamp_ms" }),
    endedAt: s.integer({ mode: "timestamp_ms" }),
    ...timestamps(),
  }),
  (t) => [index("admin_sessions_state_idx").on(t.state)],
);

export type InsertAdminSession = typeof adminSessionsTable.$inferInsert;
export type SelectAdminSession = typeof adminSessionsTable.$inferSelect;
