import { snakeCase } from "drizzle-orm/sqlite-core";
import { timestamps } from "../_columns";

/** Messages on their way to Telegram: a row is deleted once hishivam-bot has delivered it. */
export const messagesTable = snakeCase.table("messages", (s) => ({
  id: s.text().primaryKey(),
  name: s.text().notNull(),
  /** How to reply: an email, a phone number, a handle. */
  contact: s.text().notNull(),
  /** The AI agent writing for that person, if it said so. */
  agent: s.text(),
  text: s.text().notNull(),
  ...timestamps(),
}));

export type InsertMessage = typeof messagesTable.$inferInsert;
export type SelectMessage = typeof messagesTable.$inferSelect;
