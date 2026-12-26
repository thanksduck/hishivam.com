import { snakeCase } from "drizzle-orm/sqlite-core";
import { timestamps } from "../_columns";

/** Messages from the site and AI agents: sent to Telegram by hishivam-bot, kept for the admin until deleted. */
export const messagesTable = snakeCase.table("messages", (s) => ({
  id: s.text().primaryKey(),
  name: s.text().notNull(),
  /** How to reply. Both optional. */
  email: s.text(),
  phone: s.text(),
  /** The AI agent writing for that person, if it said so. */
  agent: s.text(),
  text: s.text().notNull(),
  /** When Telegram had it. Null: still to be sent. */
  deliveredAt: s.integer({ mode: "timestamp_ms" }),
  /** Marked as read in the admin. */
  readAt: s.integer({ mode: "timestamp_ms" }),
  ...timestamps(),
}));

export type InsertMessage = typeof messagesTable.$inferInsert;
export type SelectMessage = typeof messagesTable.$inferSelect;
