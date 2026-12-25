import { asc, desc, eq } from "drizzle-orm";
import type { DB } from "$/db";
import {
  experienceTable,
  postsTable,
  profileLinksTable,
  profileTable,
  projectsTable,
  type SelectExperience,
  type SelectPost,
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

/** A live post: `publishAt` has passed. */
export type Post = Pick<
  SelectPost,
  "slug" | "title" | "description" | "body" | "tags" | "projectSlug"
> & { publishedAt: string; updatedAt: string };

/** Everything the site renders, in one response. Only published content. */
export type Snapshot = {
  profile: Profile;
  projects: Project[];
  experience: Experience[];
  skillGroups: SkillGroup[];
  /** Newest first. */
  posts: Post[];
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
  /** Newest first. */
  posts: SelectPost[];
};

const strip = <T extends Stamped>({ createdAt, updatedAt, sort, ...rest }: T) =>
  rest;

export const isLive = (p: Pick<SelectPost, "status" | "publishAt">) =>
  p.status === "published" && !!p.publishAt && p.publishAt <= new Date();

function toPost(p: SelectPost): Post {
  const publishedAt = p.publishAt ?? p.updatedAt;
  return {
    slug: p.slug,
    title: p.title,
    description: p.description,
    body: p.body,
    tags: p.tags,
    projectSlug: p.projectSlug,
    publishedAt: publishedAt.toISOString(),
    // A scheduled post was last edited before it went live.
    updatedAt: new Date(
      Math.max(publishedAt.getTime(), p.updatedAt.getTime()),
    ).toISOString(),
  };
}
const newestFirst = (a: Post, b: Post) =>
  b.publishedAt.localeCompare(a.publishedAt);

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
  #onReload: () => void = () => {};

  async initialize(db: DB) {
    this.#db = db;
    await this.reload();
  }

  get db() {
    if (!this.#db)
      throw new Error("contentService.initialize() was not called");
    return this.#db;
  }

  /** The post scheduler re-arms its timer after every reload. */
  onReload(fn: () => void) {
    this.#onReload = fn;
  }

  async reload() {
    const db = this.db;
    const [profile] = await db
      .select()
      .from(profileTable)
      .where(eq(profileTable.id, 1));
    if (!profile) throw new Error("No profile row: run `bun run db:seed`");
    const { id: _single, ...profileWithoutId } = profile;
    const [links, allProjects, experience, skillGroups, allPosts] =
      await Promise.all([
        db
          .select()
          .from(profileLinksTable)
          .orderBy(asc(profileLinksTable.sort)),
        db.select().from(projectsTable).orderBy(asc(projectsTable.sort)),
        db.select().from(experienceTable).orderBy(asc(experienceTable.sort)),
        db.select().from(skillGroupsTable).orderBy(asc(skillGroupsTable.sort)),
        db.select().from(postsTable).orderBy(desc(postsTable.createdAt)),
      ]);

    const projects = allProjects.filter((p) => p.status === "published");
    this.#admin = {
      profile: profileWithoutId,
      links,
      projects: allProjects,
      experience,
      skillGroups,
      posts: allPosts,
    };
    const posts = allPosts.filter(isLive).map(toPost).sort(newestFirst);

    const rows: Stamped[] = [
      profile,
      ...links,
      ...projects,
      ...experience,
      ...skillGroups,
    ];
    const newest = Math.max(
      ...rows.map((r) => r.updatedAt.getTime()),
      ...posts.map((p) => Date.parse(p.updatedAt)),
    );

    this.#snapshot = {
      profile: { ...strip(profileWithoutId), socials: links.map(strip) },
      projects: projects.map(({ status, ...p }) => strip(p)),
      experience: experience.map(strip),
      skillGroups: skillGroups.map(strip),
      posts,
      updatedAt: new Date(newest).toISOString(),
    };
    this.#body = JSON.stringify(ok(this.#snapshot));
    this.#etag = `"${Bun.hash(this.#body).toString(36)}"`;
    console.info(
      `[content] ${projects.length} projects, ${experience.length} roles, ${skillGroups.length} skill groups, ${posts.length} live posts in memory`,
    );
    this.#onReload();
  }

  snapshot() {
    if (!this.#snapshot)
      throw new Error("contentService.initialize() was not called");
    return this.#snapshot;
  }

  /** The snapshot with every draft and scheduled post shown as if live, to read them in the site's design. */
  previewSnapshot(): Snapshot {
    const posts = this.admin()
      .posts.filter((p) => p.status !== "archived")
      .map(toPost)
      .sort(newestFirst);
    return { ...this.snapshot(), posts };
  }

  /** When the next scheduled post is due (its `publishAt` in ms), or null. */
  nextPublishAt() {
    const due = this.admin().posts.flatMap((p) =>
      p.status === "published" && p.publishAt && !isLive(p)
        ? p.publishAt.getTime()
        : [],
    );
    return due.length ? Math.min(...due) : null;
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
