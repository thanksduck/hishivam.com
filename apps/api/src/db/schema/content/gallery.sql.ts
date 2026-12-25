import { snakeCase } from "drizzle-orm/sqlite-core";
import { timestamps } from "../_columns";

/** Photos kept in the admin. The files are in object storage: `gallery/<key>.<ext>` (the original, admin only) and
 * `<key>.web.jpg` (the square copy without metadata that the site can use). */
export const galleryTable = snakeCase.table("gallery", (s) => ({
  id: s.integer().primaryKey({ autoIncrement: true }),
  key: s.text().notNull().unique(),
  /** The uploaded file's name, for the download. */
  name: s.text().notNull(),
  ext: s.text({ enum: ["jpg", "png", "webp"] }).notNull(),
  bytes: s.integer().notNull(),
  width: s.integer().notNull(),
  height: s.integer().notNull(),
  /** The one photo on the website (at most one row). */
  onSite: s.integer({ mode: "boolean" }).notNull().default(false),
  ...timestamps(),
}));

export type SelectGalleryPhoto = typeof galleryTable.$inferSelect;
