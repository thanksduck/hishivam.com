import { eq } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import type { DB } from "$/db";
import {
  experienceTable,
  postsTable,
  profileLinksTable,
  profileTable,
  projectsTable,
  skillGroupsTable,
} from "$/db/schema";
import { builder } from "$/lib/builder";
import { AppError } from "$/lib/errors";
import type {
  ExperienceBody,
  LinkBody,
  PostCreateBody,
  PostStatusBody,
  PostUpdateBody,
  ProfileBody,
  ProjectCreateBody,
  ProjectUpdateBody,
  SkillGroupBody,
} from "$/lib/validations";
import type { ContentStatus } from "$/types/content";
import { contentService, isLive } from "./content-service";

type IdTable = SQLiteTable & { id: SQLiteColumn; sort: SQLiteColumn };
type Row = { id: number; sort: number };

/** The new order must name every row of the list exactly once. */
function assertSameSet<T>(given: T[], current: T[], what: string) {
  const want = new Set(current);
  if (
    given.length !== current.length ||
    new Set(given).size !== given.length ||
    !given.every((x) => want.has(x))
  )
    throw new AppError(
      409,
      `The ${what} changed meanwhile. Reload and try again.`,
    );
}

const nextSort = (rows: { sort: number }[]) =>
  rows.reduce((m, r) => Math.max(m, r.sort + 1), 0);

/**
 * Every admin write: SQLite first (synchronous, bun:sqlite), then the in-memory copy is rebuilt
 * (`contentService.reload()`), then a debounced site build is queued. Checks run against memory.
 */
class ContentAdminService {
  async #commit<T>(
    reason: string,
    write: (db: DB) => T,
    build = true,
  ): Promise<T> {
    const result = write(contentService.db);
    await contentService.reload();
    if (build) builder.queue(reason);
    return result;
  }

  // ── profile ──────────────────────────────────────────────────────────

  updateProfile(body: ProfileBody) {
    return this.#commit("profile edited", (db) =>
      db.update(profileTable).set(body).where(eq(profileTable.id, 1)).run(),
    );
  }

  // ── id-keyed, sortable lists: links, experience, skill groups ────────

  #find<T extends Row>(rows: T[], id: number, what: string) {
    const row = rows.find((r) => r.id === id);
    if (!row) throw new AppError(404, `No such ${what}.`);
    return row;
  }

  #create(table: IdTable, rows: Row[], values: object, reason: string) {
    return this.#commit(reason, (db) => {
      const [row] = db
        .insert(table)
        .values({ ...values, sort: nextSort(rows) } as never)
        .returning({ id: table.id })
        .all() as { id: number }[];
      return row!.id;
    });
  }

  #update(table: IdTable, id: number, values: object, reason: string) {
    return this.#commit(reason, (db) =>
      db
        .update(table)
        .set(values as never)
        .where(eq(table.id, id))
        .run(),
    );
  }

  #remove(table: IdTable, id: number, reason: string) {
    return this.#commit(reason, (db) =>
      db.delete(table).where(eq(table.id, id)).run(),
    );
  }

  #reorder(
    table: IdTable,
    rows: Row[],
    ids: number[],
    what: string,
    reason: string,
  ) {
    assertSameSet(
      ids,
      rows.map((r) => r.id),
      what,
    );
    return this.#commit(reason, (db) =>
      db.transaction((tx) => {
        ids.forEach((id, sort) => {
          tx.update(table)
            .set({ sort } as never)
            .where(eq(table.id, id))
            .run();
        });
      }),
    );
  }

  // links

  #linkUnique(href: string, exceptId?: number) {
    if (
      contentService
        .admin()
        .links.some((l) => l.href === href && l.id !== exceptId)
    )
      throw new AppError(409, "That link is already in the list.");
  }

  createLink(body: LinkBody) {
    this.#linkUnique(body.href);
    const rows = contentService.admin().links;
    return this.#create(
      profileLinksTable,
      rows,
      body,
      `link added: ${body.label}`,
    );
  }

  updateLink(id: number, body: LinkBody) {
    this.#find(contentService.admin().links, id, "link");
    this.#linkUnique(body.href, id);
    return this.#update(
      profileLinksTable,
      id,
      body,
      `link edited: ${body.label}`,
    );
  }

  removeLink(id: number) {
    const row = this.#find(contentService.admin().links, id, "link");
    return this.#remove(profileLinksTable, id, `link removed: ${row.label}`);
  }

  reorderLinks(ids: number[]) {
    return this.#reorder(
      profileLinksTable,
      contentService.admin().links,
      ids,
      "link list",
      "links reordered",
    );
  }

  // experience

  createExperience(body: ExperienceBody) {
    return this.#create(
      experienceTable,
      contentService.admin().experience,
      body,
      `role added: ${body.company}`,
    );
  }

  updateExperience(id: number, body: ExperienceBody) {
    this.#find(contentService.admin().experience, id, "role");
    return this.#update(
      experienceTable,
      id,
      body,
      `role edited: ${body.company}`,
    );
  }

  removeExperience(id: number) {
    const row = this.#find(contentService.admin().experience, id, "role");
    return this.#remove(experienceTable, id, `role removed: ${row.company}`);
  }

  reorderExperience(ids: number[]) {
    return this.#reorder(
      experienceTable,
      contentService.admin().experience,
      ids,
      "timeline",
      "timeline reordered",
    );
  }

  // skill groups

  #cmdUnique(cmd: string, exceptId?: number) {
    if (
      contentService
        .admin()
        .skillGroups.some((g) => g.cmd === cmd && g.id !== exceptId)
    )
      throw new AppError(409, `Another group already uses \`${cmd}\`.`);
  }

  createSkillGroup(body: SkillGroupBody) {
    this.#cmdUnique(body.cmd);
    return this.#create(
      skillGroupsTable,
      contentService.admin().skillGroups,
      body,
      `skill group added: ${body.title}`,
    );
  }

  updateSkillGroup(id: number, body: SkillGroupBody) {
    this.#find(contentService.admin().skillGroups, id, "skill group");
    this.#cmdUnique(body.cmd, id);
    return this.#update(
      skillGroupsTable,
      id,
      body,
      `skill group edited: ${body.title}`,
    );
  }

  removeSkillGroup(id: number) {
    const row = this.#find(
      contentService.admin().skillGroups,
      id,
      "skill group",
    );
    return this.#remove(
      skillGroupsTable,
      id,
      `skill group removed: ${row.title}`,
    );
  }

  reorderSkillGroups(ids: number[]) {
    return this.#reorder(
      skillGroupsTable,
      contentService.admin().skillGroups,
      ids,
      "skill list",
      "skills reordered",
    );
  }

  // ── projects (keyed by slug) ─────────────────────────────────────────

  project(slug: string) {
    const p = contentService.admin().projects.find((x) => x.slug === slug);
    if (!p) throw new AppError(404, "No such project.");
    return p;
  }

  /** New projects start as drafts at the end of the list: nothing goes public until published. */
  createProject(body: ProjectCreateBody) {
    const rows = contentService.admin().projects;
    if (rows.some((p) => p.slug === body.slug))
      throw new AppError(
        409,
        `A project already uses /projects/${body.slug}/.`,
      );
    return this.#commit(`project added: ${body.slug}`, (db) =>
      db
        .insert(projectsTable)
        .values({ ...body, status: "draft", sort: nextSort(rows) })
        .run(),
    );
  }

  updateProject(slug: string, body: ProjectUpdateBody) {
    this.project(slug);
    return this.#commit(`project edited: ${slug}`, (db) =>
      db
        .update(projectsTable)
        .set(body)
        .where(eq(projectsTable.slug, slug))
        .run(),
    );
  }

  setProjectStatus(slug: string, status: ContentStatus) {
    const p = this.project(slug);
    if (p.status === status) return Promise.resolve(null);
    return this.#commit(`project ${slug}: ${p.status} → ${status}`, (db) =>
      db
        .update(projectsTable)
        .set({ status })
        .where(eq(projectsTable.slug, slug))
        .run(),
    );
  }

  /** A published project has a live URL: unpublish (or archive) it first. */
  removeProject(slug: string) {
    const p = this.project(slug);
    if (p.status === "published")
      throw new AppError(
        409,
        "Unpublish or archive the project before deleting it: its page is live.",
      );
    return this.#commit(`project deleted: ${slug}`, (db) =>
      db.delete(projectsTable).where(eq(projectsTable.slug, slug)).run(),
    );
  }

  reorderProjects(slugs: string[]) {
    assertSameSet(
      slugs,
      contentService.admin().projects.map((p) => p.slug),
      "project list",
    );
    return this.#commit("projects reordered", (db) =>
      db.transaction((tx) => {
        slugs.forEach((slug, sort) => {
          tx.update(projectsTable)
            .set({ sort })
            .where(eq(projectsTable.slug, slug))
            .run();
        });
      }),
    );
  }

  // ── posts (keyed by slug) ────────────────────────────────────────────
  // A write that changes nothing public builds nothing: drafts can be saved freely.

  post(slug: string) {
    const p = contentService.admin().posts.find((x) => x.slug === slug);
    if (!p) throw new AppError(404, "No such post.");
    return p;
  }

  #projectExists(slug: string | null) {
    if (slug && !contentService.admin().projects.some((p) => p.slug === slug))
      throw new AppError(409, `There is no project ${slug}.`);
  }

  /** New posts start as drafts: nothing goes public until published. */
  createPost(body: PostCreateBody) {
    this.#projectExists(body.projectSlug);
    if (contentService.admin().posts.some((p) => p.slug === body.slug))
      throw new AppError(409, `A post already uses /blog/${body.slug}/.`);
    return this.#commit(
      `post added: ${body.slug}`,
      (db) =>
        db
          .insert(postsTable)
          .values({ ...body, status: "draft" })
          .run(),
      false,
    );
  }

  updatePost(slug: string, body: PostUpdateBody) {
    const p = this.post(slug);
    this.#projectExists(body.projectSlug);
    return this.#commit(
      `post edited: ${slug}`,
      (db) =>
        db.update(postsTable).set(body).where(eq(postsTable.slug, slug)).run(),
      isLive(p),
    );
  }

  /** Republishing a post keeps its first date unless a new one is given. */
  async setPostStatus(slug: string, { status, publishAt }: PostStatusBody) {
    const p = this.post(slug);
    const now = new Date();
    const at =
      status !== "published"
        ? p.publishAt
        : publishAt
          ? new Date(publishAt)
          : p.publishAt && p.publishAt <= now
            ? p.publishAt
            : now;
    const next = { status, publishAt: at };
    await this.#commit(
      `post ${slug}: ${p.status} → ${status}`,
      (db) =>
        db.update(postsTable).set(next).where(eq(postsTable.slug, slug)).run(),
      isLive(p) || isLive(next),
    );
    return next;
  }

  /** A live post has a public URL and a scheduled one is about to: unpublish first. */
  removePost(slug: string) {
    const p = this.post(slug);
    if (p.status === "published")
      throw new AppError(
        409,
        "Unpublish or archive the post before deleting it.",
      );
    return this.#commit(
      `post deleted: ${slug}`,
      (db) => db.delete(postsTable).where(eq(postsTable.slug, slug)).run(),
      false,
    );
  }
}

export const contentAdminService = new ContentAdminService();
