import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  type Mock,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { mkdirSync, readlinkSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { type App, createApp } from "./app";
import { type DB, openDb } from "./db";
import { builder } from "./lib/builder";
import { sessionService } from "./lib/services";

let db: DB;
let app: App;
let queue: Mock<typeof builder.queue>;

const ALLOWED = 1729055751;
const DAY = 86_400_000;

type Init = {
  method?: string;
  body?: unknown;
  cookie?: string;
  origin?: string;
  ip?: string;
};
async function call(path: string, init: Init = {}) {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["content-type"] = "application/json";
  if (init.cookie) headers.cookie = init.cookie;
  if (init.origin) headers.origin = init.origin;
  if (init.ip) headers["x-real-ip"] = init.ip;
  const res = await app.handle(
    new Request(`http://localhost${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    }),
  );
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  return { res, status: res.status, json, cookies: res.headers.getSetCookie() };
}

/** name=value of a Set-Cookie header, for the next request's Cookie header. */
const cookieOf = (cookies: string[], name: string) =>
  cookies.find((c) => c.startsWith(`${name}=`))?.split(";")[0] ?? "";

/** The whole Telegram flow: start → the bot confirms as `telegramId` → poll. */
let ipN = 0;
async function startLogin() {
  const r = await call("/api/v1/auth/telegram/start", {
    method: "POST",
    ip: `198.51.100.${++ipN}`,
  });
  expect(r.status).toBe(200);
  const nonce = new URL(r.json.data.link).searchParams
    .get("start")!
    .replace(/^login_/, "");
  return {
    nonce,
    pollCookie: cookieOf(r.cookies, "hishivam_login"),
    data: r.json.data,
  };
}
const decide = (nonce: string, telegramId: number, approve = true) =>
  call(`/internal/admin-login/${nonce}`, {
    method: "POST",
    body: { telegramId, approve },
  });
const poll = (cookie: string) =>
  call("/api/v1/auth/telegram/poll", { method: "POST", cookie });

async function signIn() {
  const { nonce, pollCookie } = await startLogin();
  expect((await decide(nonce, ALLOWED)).status).toBe(200);
  const r = await poll(pollCookie);
  expect(r.json.data.status).toBe("signed_in");
  return cookieOf(r.cookies, "hishivam_admin");
}

beforeAll(async () => {
  db = openDb(":memory:");
  app = await createApp(db);
});

beforeEach(() => {
  queue = spyOn(builder, "queue").mockImplementation(() => {});
});
afterEach(() => {
  queue.mockRestore();
  setSystemTime();
});

describe("Telegram sign-in", () => {
  test("start gives a t.me link for @hishivambot, a match code and an http-only poll cookie", async () => {
    const r = await call("/api/v1/auth/telegram/start", { method: "POST" });
    expect(r.json.data.link).toMatch(
      /^https:\/\/t\.me\/hishivambot\?start=login_[\w-]{32}$/,
    );
    expect(r.json.data.code).toMatch(/^\d{4}$/);
    const c = r.cookies.find((x) => x.startsWith("hishivam_login="))!;
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Strict");
  });

  test("the bot sees the request it is asked to confirm", async () => {
    const { nonce, data } = await startLogin();
    const r = await call(`/internal/admin-login/${nonce}`);
    expect(r.json.data.state).toBe("pending");
    expect(r.json.data.code).toBe(data.code);
  });

  test("pending until confirmed, then one session, then used up", async () => {
    const { nonce, pollCookie } = await startLogin();
    expect((await poll(pollCookie)).json.data.status).toBe("pending");
    await decide(nonce, ALLOWED);
    const r = await poll(pollCookie);
    expect(r.json.data.status).toBe("signed_in");
    const session = r.cookies.find((c) => c.startsWith("hishivam_admin="))!;
    expect(session).toContain("HttpOnly");
    expect((await poll(pollCookie)).json.data.status).toBe("expired");
  });

  test("only allow-listed Telegram users can approve", async () => {
    const { nonce, pollCookie } = await startLogin();
    const r = await decide(nonce, 42);
    expect(r.status).toBe(403);
    expect((await poll(pollCookie)).json.data.status).toBe("pending");
  });

  test('"Not me" denies the request', async () => {
    const { nonce, pollCookie } = await startLogin();
    await decide(nonce, ALLOWED, false);
    expect((await poll(pollCookie)).json.data.status).toBe("denied");
    expect((await decide(nonce, ALLOWED)).status).toBe(409);
  });

  test("the link alone signs nobody in: the poll needs this browser's cookie", async () => {
    const { nonce } = await startLogin();
    await decide(nonce, ALLOWED);
    expect((await poll("")).json.data.status).toBe("expired");
    expect((await poll("hishivam_login=forged")).json.data.status).toBe(
      "expired",
    );
  });

  test("a request expires after 5 minutes", async () => {
    const { nonce, pollCookie } = await startLogin();
    setSystemTime(new Date(Date.now() + 5 * 60_000 + 1000));
    expect((await decide(nonce, ALLOWED)).status).toBe(404);
    expect((await poll(pollCookie)).json.data.status).toBe("expired");
  });

  test("sign-in requests are rate-limited per IP", async () => {
    const start = () =>
      call("/api/v1/auth/telegram/start", {
        method: "POST",
        ip: "203.0.113.9",
      });
    for (let i = 0; i < 10; i++) expect((await start()).status).toBe(200);
    expect((await start()).status).toBe(429);
  });

  test("a malformed nonce is rejected before any lookup", async () => {
    expect((await call("/internal/admin-login/x")).status).toBe(422);
  });
});

describe("sessions", () => {
  test("admin routes need a session", async () => {
    expect((await call("/api/v1/admin/content")).status).toBe(401);
    expect((await call("/api/v1/auth/me")).status).toBe(401);
    expect(
      (
        await call("/api/v1/admin/content", {
          cookie: "hishivam_admin=hsa_nope",
        })
      ).status,
    ).toBe(401);
    const cookie = await signIn();
    const me = await call("/api/v1/auth/me", { cookie });
    expect(me.status).toBe(200);
    expect(me.json.data.telegramId).toBe(ALLOWED);
  });

  test("idle sessions expire after 7 days; use rolls the expiry forward", async () => {
    const t0 = Date.now();
    const cookie = await signIn();
    setSystemTime(new Date(t0 + 6 * DAY));
    expect((await call("/api/v1/auth/me", { cookie })).status).toBe(200);
    setSystemTime(new Date(t0 + 12 * DAY)); // 6 days after the last use
    expect((await call("/api/v1/auth/me", { cookie })).status).toBe(200);
    setSystemTime(new Date(t0 + 19 * DAY + 1000)); // 7 days idle
    expect((await call("/api/v1/auth/me", { cookie })).status).toBe(401);
  });

  test("no session outlives 30 days, however active", async () => {
    const t0 = Date.now();
    const cookie = await signIn();
    for (let d = 5; d <= 29; d += 5) {
      setSystemTime(new Date(t0 + d * DAY));
      expect((await call("/api/v1/auth/me", { cookie })).status).toBe(200);
    }
    setSystemTime(new Date(t0 + 30 * DAY + 1000));
    expect((await call("/api/v1/auth/me", { cookie })).status).toBe(401);
  });

  test("logout revokes the session at once", async () => {
    const cookie = await signIn();
    const out = await call("/api/v1/auth/logout", { method: "POST", cookie });
    expect(out.status).toBe(200);
    expect((await call("/api/v1/auth/me", { cookie })).status).toBe(401);
  });

  test("revoke one session from the list, or all the others", async () => {
    const a = await signIn();
    const b = await signIn();
    const c = await signIn();
    const list = await call("/api/v1/admin/sessions", { cookie: a });
    const mine = list.json.data.find((s: { current: boolean }) => s.current);
    const other = list.json.data.find((s: { current: boolean }) => !s.current);
    expect(mine).toBeTruthy();
    expect(JSON.stringify(list.json.data)).not.toContain("hsa_");

    await call(`/api/v1/admin/sessions/${other.id}`, {
      method: "DELETE",
      cookie: a,
    });
    expect((await call("/api/v1/auth/me", { cookie: b })).status).not.toBe(
      (await call("/api/v1/auth/me", { cookie: c })).status,
    ); // exactly one of b, c was the "other" session revoked above
    const r = await call("/api/v1/admin/sessions/revoke-others", {
      method: "POST",
      cookie: a,
    });
    expect(r.status).toBe(200);
    expect((await call("/api/v1/auth/me", { cookie: a })).status).toBe(200);
    expect((await call("/api/v1/auth/me", { cookie: b })).status).toBe(401);
    expect((await call("/api/v1/auth/me", { cookie: c })).status).toBe(401);
  });

  test("sessions survive an API restart (reloaded from SQLite), revoked ones don't", async () => {
    const keep = await signIn();
    const gone = await signIn();
    await call("/api/v1/auth/logout", { method: "POST", cookie: gone });
    sessionService.initialize(db);
    expect((await call("/api/v1/auth/me", { cookie: keep })).status).toBe(200);
    expect((await call("/api/v1/auth/me", { cookie: gone })).status).toBe(401);
  });

  test("the token is stored hashed", async () => {
    const cookie = await signIn();
    const token = cookie.split("=")[1]!;
    const rows = db.$client
      .query("SELECT token_hash FROM admin_sessions")
      .all() as { token_hash: string }[];
    expect(rows.some((r) => r.token_hash === token)).toBe(false);
    expect(rows.every((r) => /^[0-9a-f]{64}$/.test(r.token_hash))).toBe(true);
  });

  test("writes from another origin are refused", async () => {
    const cookie = await signIn();
    const r = await call("/api/v1/admin/links", {
      method: "POST",
      cookie,
      origin: "https://evil.example",
      body: { label: "X", href: "https://x.example/" },
    });
    expect(r.status).toBe(403);
    expect(queue).not.toHaveBeenCalled();
    const start = await call("/api/v1/auth/telegram/start", {
      method: "POST",
      origin: "https://evil.example",
    });
    expect(start.status).toBe(403);
  });
});

describe("content writes: SQLite → memory → queued build", () => {
  let cookie: string;
  beforeAll(async () => {
    cookie = await signIn();
  });
  const admin = (path: string, init: Init = {}) =>
    call(`/api/v1/admin${path}`, { ...init, cookie });
  const snapshot = async () =>
    (await call("/api/v1/public/snapshot")).json.data;
  const content = async () => (await admin("/content")).json.data;

  test("GET /content has drafts, ids and order", async () => {
    const c = await content();
    expect(c.profile.name).toBeTruthy();
    expect(c.projects[0]).toHaveProperty("status");
    expect(c.links[0]).toHaveProperty("id");
  });

  test("profile", async () => {
    const { profile } = await content();
    const { createdAt, updatedAt, ...body } = profile;
    const r = await admin("/profile", {
      method: "PUT",
      body: { ...body, tagline: "Edited tagline" },
    });
    expect(r.status).toBe(200);
    expect((await snapshot()).profile.tagline).toBe("Edited tagline");
    expect(queue).toHaveBeenCalledWith("profile edited");
  });

  test("profile: limits are enforced", async () => {
    const { profile } = await content();
    const { createdAt, updatedAt, ...body } = profile;
    const r = await admin("/profile", {
      method: "PUT",
      body: { ...body, email: "not-an-email", roles: [] },
    });
    expect(r.status).toBe(422);
    expect(queue).not.toHaveBeenCalled();
  });

  test("messages: list, mark read, delete", async () => {
    const sent = await call("/api/v1/public/messages", {
      method: "POST",
      body: {
        name: "Asha",
        message: "Hello from the form",
        phone: "9876543210",
      },
    });
    expect(sent.status).toBe(200);
    const list = async () => (await admin("/messages")).json.data;
    const [m] = await list();
    expect(m).toMatchObject({
      name: "Asha",
      phone: "9876543210",
      readAt: null,
    });
    const read = { method: "PUT", body: { read: true } };
    expect((await admin(`/messages/${m.id}/read`, read)).status).toBe(200);
    expect((await list())[0].readAt).toBeTruthy();
    expect(
      (await admin(`/messages/${m.id}`, { method: "DELETE" })).status,
    ).toBe(200);
    expect(await list()).toHaveLength(0);
    expect(
      (await admin(`/messages/${m.id}`, { method: "DELETE" })).status,
    ).toBe(404);
  });

  test("links: add, edit, reorder, remove; duplicates refused", async () => {
    const add = await admin("/links", {
      method: "POST",
      body: { label: "Mastodon", href: "https://mastodon.social/@x" },
    });
    expect(add.status).toBe(200);
    const id = add.json.data.id;
    expect((await snapshot()).profile.socials.at(-1).href).toBe(
      "https://mastodon.social/@x",
    );
    expect(queue).toHaveBeenLastCalledWith("link added: Mastodon");

    const dup = await admin("/links", {
      method: "POST",
      body: { label: "Again", href: "https://mastodon.social/@x" },
    });
    expect(dup.status).toBe(409);

    await admin(`/links/${id}`, {
      method: "PUT",
      body: { label: "Fediverse", href: "https://mastodon.social/@x" },
    });
    expect((await snapshot()).profile.socials.at(-1).label).toBe("Fediverse");

    const ids: number[] = (await content()).links.map(
      (l: { id: number }) => l.id,
    );
    const reversed = [...ids].reverse();
    expect(
      (await admin("/links/order", { method: "PUT", body: { ids: reversed } }))
        .status,
    ).toBe(200);
    expect((await content()).links.map((l: { id: number }) => l.id)).toEqual(
      reversed,
    );
    expect(
      (
        await admin("/links/order", {
          method: "PUT",
          body: { ids: ids.slice(1) },
        })
      ).status,
    ).toBe(409);

    expect((await admin(`/links/${id}`, { method: "DELETE" })).status).toBe(
      200,
    );
    expect(
      (await snapshot()).profile.socials.some(
        (l: { href: string }) => l.href === "https://mastodon.social/@x",
      ),
    ).toBe(false);
    expect((await admin(`/links/${id}`, { method: "DELETE" })).status).toBe(
      404,
    );
  });

  const project = {
    slug: "test-project",
    title: "Test project",
    kicker: "A test",
    summary: "Made by the tests.",
    description: ["One paragraph."],
    highlights: [],
    stack: ["Bun"],
    role: "Founder & developer",
    year: "2026",
    accent: "var(--accent)",
    image: null,
    cover: "api",
    path: "test.example",
    links: [{ label: "Open", href: "https://test.example/" }],
    phone: null,
    appCategory: null,
    featured: false,
  };
  const published = async () =>
    (await snapshot()).projects.map((p: { slug: string }) => p.slug);

  test("projects: drafts stay private until published", async () => {
    expect(
      (await admin("/projects", { method: "POST", body: project })).status,
    ).toBe(200);
    expect(await published()).not.toContain("test-project");
    expect((await admin("/projects/test-project")).json.data.status).toBe(
      "draft",
    );
    expect(
      (await admin("/projects", { method: "POST", body: project })).status,
    ).toBe(409);

    await admin("/projects/test-project/status", {
      method: "PATCH",
      body: { status: "published" },
    });
    expect(await published()).toContain("test-project");
    expect(queue).toHaveBeenLastCalledWith(
      "project test-project: draft → published",
    );
  });

  test("projects: edit, reorder", async () => {
    const { slug, ...fields } = project;
    await admin("/projects/test-project", {
      method: "PUT",
      body: { ...fields, title: "Renamed" },
    });
    const p = (await snapshot()).projects.find(
      (x: { slug: string }) => x.slug === "test-project",
    );
    expect(p.title).toBe("Renamed");

    const slugs: string[] = (await content()).projects.map(
      (x: { slug: string }) => x.slug,
    );
    const moved = [
      "test-project",
      ...slugs.filter((s) => s !== "test-project"),
    ];
    await admin("/projects/order", { method: "PUT", body: { slugs: moved } });
    expect((await published())[0]).toBe("test-project");
  });

  test("projects: a live project can't be deleted; archive first", async () => {
    expect(
      (await admin("/projects/test-project", { method: "DELETE" })).status,
    ).toBe(409);
    await admin("/projects/test-project/status", {
      method: "PATCH",
      body: { status: "archived" },
    });
    expect(await published()).not.toContain("test-project");
    expect(
      (await admin("/projects/test-project", { method: "DELETE" })).status,
    ).toBe(200);
    expect((await admin("/projects/test-project")).status).toBe(404);
  });

  test("projects: bad slug, bad image name, bad cover are refused", async () => {
    for (const body of [
      { ...project, slug: "Not A Slug" },
      { ...project, slug: "ok-slug", image: "../../etc/passwd" },
      { ...project, slug: "ok-slug", cover: "nope" },
    ])
      expect((await admin("/projects", { method: "POST", body })).status).toBe(
        422,
      );
    expect(queue).not.toHaveBeenCalled();
  });

  test("experience: add, edit, reorder, remove", async () => {
    const role = {
      company: "Test Co",
      role: "Engineer",
      place: "Remote",
      period: "2026",
      current: false,
      points: ["Did things."],
      tags: ["Bun"],
    };
    const { json } = await admin("/experience", { method: "POST", body: role });
    const id = json.data.id;
    expect((await snapshot()).experience.at(-1).company).toBe("Test Co");
    await admin(`/experience/${id}`, {
      method: "PUT",
      body: { ...role, current: true },
    });
    expect((await snapshot()).experience.at(-1).current).toBe(true);
    const ids: number[] = (await content()).experience.map(
      (r: { id: number }) => r.id,
    );
    await admin("/experience/order", {
      method: "PUT",
      body: { ids: [id, ...ids.filter((x) => x !== id)] },
    });
    expect((await snapshot()).experience[0].company).toBe("Test Co");
    await admin(`/experience/${id}`, { method: "DELETE" });
    expect(
      (await snapshot()).experience.some(
        (r: { company: string }) => r.company === "Test Co",
      ),
    ).toBe(false);
    expect(queue).toHaveBeenCalledTimes(4);
  });

  test("skill groups: add, edit, reorder, remove; a command is unique", async () => {
    const group = { title: "Testing", cmd: "tests", items: ["bun test"] };
    const { json } = await admin("/skills", { method: "POST", body: group });
    const id = json.data.id;
    expect((await snapshot()).skillGroups.at(-1).cmd).toBe("tests");
    const first = (await content()).skillGroups[0];
    expect(
      (
        await admin(`/skills/${id}`, {
          method: "PUT",
          body: { ...group, cmd: first.cmd },
        })
      ).status,
    ).toBe(409);
    await admin(`/skills/${id}`, {
      method: "PUT",
      body: { ...group, items: ["bun test", "playwright"] },
    });
    expect((await snapshot()).skillGroups.at(-1).items).toHaveLength(2);
    const ids: number[] = (await content()).skillGroups.map(
      (g: { id: number }) => g.id,
    );
    await admin("/skills/order", {
      method: "PUT",
      body: { ids: [...ids].reverse() },
    });
    expect((await snapshot()).skillGroups[0].cmd).toBe("tests");
    await admin(`/skills/${id}`, { method: "DELETE" });
    expect(
      (await content()).skillGroups.some((g: { id: number }) => g.id === id),
    ).toBe(false);
  });
});

describe("build panel", () => {
  let cookie: string;
  const root = process.env.SITE_ROOT!;
  beforeAll(async () => {
    cookie = await signIn();
    for (const r of ["20261201-000000", "20261202-000000"])
      mkdirSync(join(root, "releases", r), { recursive: true });
    symlinkSync("releases/20261202-000000", join(root, "current"));
  });

  test("lists releases with the live one marked", async () => {
    const r = await call("/api/v1/admin/builds", { cookie });
    expect(r.json.data.live).toBe("20261202-000000");
    expect(
      r.json.data.releases.map((x: { id: string }) => x.id).sort(),
    ).toEqual(["20261201-000000", "20261202-000000"]);
  });

  test("rebuild now asks the builder for a build", async () => {
    const request = spyOn(builder, "request").mockImplementation(
      async () => ({}) as never,
    );
    const r = await call("/api/v1/admin/builds", { method: "POST", cookie });
    expect(r.status).toBe(200);
    expect(request).toHaveBeenCalledWith("rebuild from admin");
    request.mockRestore();
  });

  test("rollback swaps `current`, is recorded, and survives a restart", async () => {
    const r = await call("/api/v1/admin/builds/rollback", {
      method: "POST",
      cookie,
      body: { release: "20261201-000000" },
    });
    expect(r.status).toBe(200);
    expect(readlinkSync(join(root, "current"))).toBe(
      "releases/20261201-000000",
    );
    builder.initialize(db);
    const b = builder.history()[0]!;
    expect(b.reason).toBe("rollback to 20261201-000000");
    const detail = await call(`/api/v1/admin/builds/${b.id}`, { cookie });
    expect(detail.json.data.log.join("\n")).toContain("20261201-000000");
  });

  test("rollback refuses unknown, live and malformed releases", async () => {
    const at = (release: string) =>
      call("/api/v1/admin/builds/rollback", {
        method: "POST",
        cookie,
        body: { release },
      });
    expect((await at("20200101-000000")).status).toBe(404);
    expect((await at("20261201-000000")).status).toBe(409);
    expect((await at("../../etc")).status).toBe(400);
  });
});

afterAll(() => {
  setSystemTime();
});
