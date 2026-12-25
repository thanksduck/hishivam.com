import { snakeCase } from "drizzle-orm/sqlite-core";
import { timestamps } from "../_columns";

/** The admin's files; the bytes are in object storage at `files/<key>`. A locked one is encrypted in the browser
 * (apps/admin/src/lib/vault.ts) before it is sent, name included: the server can't read it. */
export const filesTable = snakeCase.table("files", (s) => ({
  id: s.integer().primaryKey({ autoIncrement: true }),
  key: s.text().notNull().unique(),
  locked: s.integer({ mode: "boolean" }).notNull(),
  /** Normal files only. */
  name: s.text(),
  /** Locked files only: the encrypted name and type. */
  meta: s.text(),
  /** Size of the file itself, without what encryption adds. */
  bytes: s.integer().notNull(),
  ...timestamps(),
}));

export type SelectFile = typeof filesTable.$inferSelect;
