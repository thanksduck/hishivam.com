import type { DB } from "$/db";
import {
  experienceTable,
  type InsertProfile,
  type InsertProject,
  profileLinksTable,
  profileTable,
  projectsTable,
  skillGroupsTable,
} from "$/db/schema";
import seed from "$/db/seed/content.json";

/** Fills an empty database with the content the static site had before the API existed
 * (src/db/seed/content.json). Never touches a database that already has a profile. */
class SeedService {
  async isEmpty(db: DB) {
    const rows = await db
      .select({ id: profileTable.id })
      .from(profileTable)
      .limit(1);
    return rows.length === 0;
  }

  async seedIfEmpty(db: DB) {
    if (!(await this.isEmpty(db))) return false;
    // bun:sqlite is synchronous: the transaction callback must be too.
    await db.transaction((tx) => {
      tx.insert(profileTable)
        .values({ id: 1, ...(seed.profile as InsertProfile) })
        .run();
      tx.insert(profileLinksTable)
        .values(seed.links.map((l, sort) => ({ ...l, sort })))
        .run();
      tx.insert(projectsTable)
        .values(
          seed.projects.map((p, sort) => ({
            ...(p as InsertProject),
            status: "published" as const,
            sort,
          })),
        )
        .run();
      tx.insert(experienceTable)
        .values(seed.experience.map((r, sort) => ({ ...r, sort })))
        .run();
      tx.insert(skillGroupsTable)
        .values(seed.skillGroups.map((g, sort) => ({ ...g, sort })))
        .run();
    });
    console.info("[seed] empty database filled from src/db/seed/content.json");
    return true;
  }
}

export const seedService = new SeedService();
