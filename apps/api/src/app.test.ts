import { beforeAll, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { type App, createApp } from "./app";
import { type DB, openDb } from "./db";
import { projectsTable } from "./db/schema";
import seed from "./db/seed/content.json";
import { contentService, seedService } from "./lib/services";

let db: DB;
let app: App;
const get = (path: string, headers: Record<string, string> = {}) =>
  app.handle(new Request(`http://localhost/api/v1${path}`, { headers }));

beforeAll(async () => {
  db = openDb(":memory:");
  app = await createApp(db);
});

describe("seed", () => {
  test("fills an empty database once", async () => {
    expect(await seedService.isEmpty(db)).toBe(false);
    expect(await seedService.seedIfEmpty(db)).toBe(false);
  });
});

describe("GET /public/snapshot", () => {
  test("returns every seeded item, in seed order", async () => {
    const res = await get("/public/snapshot");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    const s = body.data;
    expect(s.profile.name).toBe(seed.profile.name);
    expect(s.profile.socials.map((l: { href: string }) => l.href)).toEqual(
      seed.links.map((l) => l.href),
    );
    expect(s.projects.map((p: { slug: string }) => p.slug)).toEqual(
      seed.projects.map((p) => p.slug),
    );
    expect(s.experience).toHaveLength(seed.experience.length);
    expect(s.skillGroups).toHaveLength(seed.skillGroups.length);
  });

  test("keeps the site's shapes: JSON columns parsed, booleans real, no internals", async () => {
    const s = (await (await get("/public/snapshot")).json()).data;
    const spentowl = s.projects.find(
      (p: { slug: string }) => p.slug === "spentowl",
    );
    expect(spentowl.links[0]).toEqual({
      label: "Open SpentOwl",
      href: "https://spentowl.com/",
    });
    expect(spentowl.featured).toBe(true);
    expect(spentowl.phone.image).toBe("spentowl-iphone.webp");
    expect(spentowl).not.toHaveProperty("status");
    expect(spentowl).not.toHaveProperty("sort");
    expect(s.profile.facts.openToWork).toBe(true);
    expect(s.profile).not.toHaveProperty("id");
    expect(Number.isNaN(Date.parse(s.updatedAt))).toBe(false);
  });

  test("answers 304 to a matching ETag", async () => {
    const etag = (await get("/public/snapshot")).headers.get("etag");
    expect(etag).toBeTruthy();
    const again = await get("/public/snapshot", { "If-None-Match": etag! });
    expect(again.status).toBe(304);
  });

  test("leaves drafts out, and a reload picks up the change", async () => {
    await db
      .update(projectsTable)
      .set({ status: "draft" })
      .where(eq(projectsTable.slug, "dtlcs"));
    const before = (await get("/public/snapshot")).headers.get("etag");
    await contentService.reload();
    const res = await get("/public/snapshot");
    expect(res.headers.get("etag")).not.toBe(before);
    const slugs = (await res.json()).data.projects.map(
      (p: { slug: string }) => p.slug,
    );
    expect(slugs).not.toContain("dtlcs");
    await db
      .update(projectsTable)
      .set({ status: "published" })
      .where(eq(projectsTable.slug, "dtlcs"));
    await contentService.reload();
  });
});

describe("GET /public/projects/:slug", () => {
  test("finds a published project", async () => {
    const res = await get("/public/projects/myastalife");
    expect(res.status).toBe(200);
    expect((await res.json()).data.title).toBe("MyAstaLife");
  });

  test("404s an unknown slug, 422s a malformed one", async () => {
    expect((await get("/public/projects/nope")).status).toBe(404);
    expect((await get("/public/projects/NOT_valid!")).status).toBe(422);
  });
});

describe("/internal", () => {
  test("lives outside /api, which is all nginx forwards", async () => {
    const at = (path: string) =>
      app.handle(new Request(`http://localhost${path}`));
    expect((await at("/internal/builds")).status).toBe(200);
    expect((await at("/api/v1/internal/builds")).status).toBe(404);
  });
});
