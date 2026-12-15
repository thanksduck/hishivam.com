import { asc, eq } from "drizzle-orm";
import type { DB } from "$/db";
import {
  experienceTable,
  profileLinksTable,
  profileTable,
  projectsTable,
  type SelectExperience,
  type SelectProfile,
  type SelectProfileLink,
  type SelectProject,
  type SelectSkillGroup,
  skillGroupsTable,
} from "$/db/schema";
import { AppError } from "$/lib/errors";
import { ok } from "$/lib/utils";

type Stamped = { createdAt: Date; updatedAt: Date; sort?: number };
type Public<T extends Stamped> = Omit<T, "createdAt" | "updatedAt" | "sort">;

export type Profile = Omit<Public<SelectProfile>, "id"> & {
  socials: Public<SelectProfileLink>[];
};
export type Project = Omit<Public<SelectProject>, "status">;
export type Experience = Public<SelectExperience>;
export type SkillGroup = Public<SelectSkillGroup>;

/** Everything the site renders, in one response. Only published content. */
export type Snapshot = {
  profile: Profile;
  projects: Project[];
  experience: Experience[];
  skillGroups: SkillGroup[];
  /** The newest updatedAt across the content: the site's build stamp and sitemap lastmod. */
  updatedAt: string;
};

/** What the admin edits: every row (drafts and archived projects too), with ids, sort and timestamps. */
export type AdminContent = {
  profile: Omit<SelectProfile, "id">;
  links: SelectProfileLink[];
  projects: SelectProject[];
  experience: SelectExperience[];
  skillGroups: SelectSkillGroup[];
};

const strip = <T extends Stamped>({ createdAt, updatedAt, sort, ...rest }: T) =>
  rest;

/**
 * Every content row lives in memory (one API instance, small data), so a read never touches SQLite.
 * Writes go to SQLite first, then `reload()` rebuilds the snapshot and its serialized body once,
 * which every request then reuses as is.
 */
class ContentService {
  #db: DB | null = null;
  #snapshot: Snapshot | null = null;
  #admin: AdminContent | null = null;
  #body = "";
  #etag = "";

  async initialize(db: DB) {
    this.#db = db;
    await this.reload();
  }

  get db() {
    if (!this.#db)
      throw new Error("contentService.initialize() was not called");
    return this.#db;
  }

  async reload() {
    const db = this.db;
    const [profile] = await db
      .select()
      .from(profileTable)
      .where(eq(profileTable.id, 1));
    if (!profile) throw new Error("No profile row: run `bun run db:seed`");
    const { id: _single, ...profileWithoutId } = profile;
    const [links, allProjects, experience, skillGroups] = await Promise.all([
      db.select().from(profileLinksTable).orderBy(asc(profileLinksTable.sort)),
      db.select().from(projectsTable).orderBy(asc(projectsTable.sort)),
      db.select().from(experienceTable).orderBy(asc(experienceTable.sort)),
      db.select().from(skillGroupsTable).orderBy(asc(skillGroupsTable.sort)),
    ]);

    const projects = allProjects.filter((p) => p.status === "published");
    this.#admin = {
      profile: profileWithoutId,
      links,
      projects: allProjects,
      experience,
      skillGroups,
    };

    const rows: Stamped[] = [
      profile,
      ...links,
      ...projects,
      ...experience,
      ...skillGroups,
    ];
    const newest = Math.max(...rows.map((r) => r.updatedAt.getTime()));

    this.#snapshot = {
      profile: { ...strip(profileWithoutId), socials: links.map(strip) },
      projects: projects.map(({ status, ...p }) => strip(p)),
      experience: experience.map(strip),
      skillGroups: skillGroups.map(strip),
      updatedAt: new Date(newest).toISOString(),
    };
    this.#body = JSON.stringify(ok(this.#snapshot));
    this.#etag = `"${Bun.hash(this.#body).toString(36)}"`;
    console.info(
      `[content] ${projects.length} projects, ${experience.length} roles, ${skillGroups.length} skill groups in memory`,
    );
  }

  snapshot() {
    if (!this.#snapshot)
      throw new Error("contentService.initialize() was not called");
    return this.#snapshot;
  }

  /** Everything, for the admin. Served from memory like the snapshot. */
  admin() {
    if (!this.#admin)
      throw new Error("contentService.initialize() was not called");
    return this.#admin;
  }

  /** The serialized `ok(snapshot)` response, answered with 304 when the caller already has it. */
  snapshotResponse(ifNoneMatch: string | null) {
    const headers = {
      ETag: this.#etag,
      "Cache-Control": "no-cache",
    };
    if (ifNoneMatch === this.#etag)
      return new Response(null, { status: 304, headers });
    return new Response(this.#body, {
      headers: {
        ...headers,
        "Content-Type": "application/json; charset=utf-8",
      },
    });
  }

  project(slug: string) {
    const p = this.snapshot().projects.find((x) => x.slug === slug);
    if (!p) throw new AppError(404, "No such project");
    return p;
  }
}

export const contentService = new ContentService();
