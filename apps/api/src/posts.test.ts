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
import { createApp } from "./app";
import { openDb } from "./db";
import { builder } from "./lib/builder";
import { postScheduler } from "./lib/scheduler";
import { contentAdminService, contentService } from "./lib/services";

const HOUR = 3_600_000;
const draft = {
  slug: "first-post",
  title: "First post",
  description: "What it is about.",
  body: "## A section\n\nText.",
  tags: ["bun"],
  projectSlug: "spentowl",
};
const { slug, ...fields } = draft;

let app: Awaited<ReturnType<typeof createApp>>;
let queue: Mock<typeof builder.queue>;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const live = () => contentService.snapshot().posts.map((p) => p.slug);
const admin = contentAdminService;

beforeAll(async () => {
  app = await createApp(openDb(":memory:"));
});
beforeEach(async () => {
  queue = spyOn(builder, "queue").mockImplementation(() => {});
  await admin.createPost(draft);
});
afterEach(async () => {
  for (const p of contentService.admin().posts) {
    await admin.setPostStatus(p.slug, { status: "draft" });
    await admin.removePost(p.slug);
  }
  queue.mockRestore();
  setSystemTime();
});

describe("drafts", () => {
  test("stay out of the snapshot and build nothing", async () => {
    await admin.updatePost(slug, { ...fields, title: "Edited" });
    expect(live()).toEqual([]);
    expect(admin.post(slug).title).toBe("Edited");
    expect(queue).not.toHaveBeenCalled();
  });

  test("show in the preview snapshot only", () => {
    expect(contentService.previewSnapshot().posts[0]!.slug).toBe(slug);
    expect(contentService.snapshot().posts).toEqual([]);
  });

  test("a used slug and an unknown project are refused", async () => {
    expect(() => admin.createPost(draft)).toThrow("already uses");
    expect(() =>
      admin.updatePost(slug, { ...fields, projectSlug: "nope" }),
    ).toThrow("no project");
  });
});

describe("publishing", () => {
  test("goes live now, with a build; unpublishing builds again", async () => {
    await admin.setPostStatus(slug, { status: "published" });
    const [post] = contentService.snapshot().posts;
    expect(post).toMatchObject({ slug, projectSlug: "spentowl" });
    expect(post).not.toHaveProperty("status");
    expect(queue).toHaveBeenLastCalledWith(
      "post first-post: draft → published",
    );
    await admin.setPostStatus(slug, { status: "draft" });
    expect(live()).toEqual([]);
    expect(queue).toHaveBeenCalledTimes(2);
  });

  test("republishing keeps the first date", async () => {
    await admin.setPostStatus(slug, { status: "published" });
    const first = admin.post(slug).publishAt;
    await admin.setPostStatus(slug, { status: "draft" });
    setSystemTime(new Date(Date.now() + HOUR));
    await admin.setPostStatus(slug, { status: "published" });
    expect(admin.post(slug).publishAt).toEqual(first);
  });

  test("a published post can't be deleted", async () => {
    await admin.setPostStatus(slug, {
      status: "published",
      publishAt: at(HOUR),
    });
    expect(() => admin.removePost(slug)).toThrow("Unpublish");
  });
});

describe("scheduling", () => {
  afterEach(() => postScheduler.stop());

  test("a future publishAt stays private and builds nothing until due", async () => {
    const due = at(HOUR);
    await admin.setPostStatus(slug, { status: "published", publishAt: due });
    expect(live()).toEqual([]);
    expect(queue).not.toHaveBeenCalled();
    expect(contentService.nextPublishAt()).toBe(Date.parse(due));

    setSystemTime(new Date(Date.parse(due) + 1));
    await contentService.reload();
    expect(live()).toEqual([slug]);
    expect(contentService.snapshot().posts[0]!.publishedAt).toBe(due);
    expect(contentService.nextPublishAt()).toBeNull();
  });

  test("the scheduler publishes on its own, also after a date change", async () => {
    const request = spyOn(builder, "request").mockResolvedValue({} as never);
    try {
      postScheduler.start();
      await admin.setPostStatus(slug, {
        status: "published",
        publishAt: at(HOUR),
      });
      await admin.setPostStatus(slug, {
        status: "published",
        publishAt: at(40),
      });
      expect(live()).toEqual([]);
      await Bun.sleep(120);
      expect(live()).toEqual([slug]);
      expect(request).toHaveBeenCalledTimes(1);
      expect(request).toHaveBeenCalledWith("scheduled post: first-post");
    } finally {
      request.mockRestore();
    }
  });

  test("a post that came due while the API was down gets a build at start", async () => {
    await admin.setPostStatus(slug, { status: "published" });
    queue.mockClear();
    const history = spyOn(builder, "history").mockReturnValue([
      {
        id: "20200101-000000",
        reason: "old",
        status: "ok",
        startedAt: at(-HOUR),
        log: [],
      },
    ]);
    postScheduler.start();
    history.mockRestore();
    expect(queue).toHaveBeenCalledWith(
      "post due while the API was down: first-post",
    );
  });
});

describe("HTTP", () => {
  const call = (path: string, method = "GET", body?: unknown) =>
    app.handle(
      new Request(`http://localhost${path}`, {
        method,
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );

  test("the admin routes need a session", async () => {
    expect((await call("/api/v1/admin/posts", "POST", draft)).status).toBe(401);
    const path = `/api/v1/admin/posts/${slug}/status`;
    expect((await call(path, "PATCH", { status: "published" })).status).toBe(
      401,
    );
  });

  test("/internal/posts always makes a draft, and checks the fields", async () => {
    const body = { ...draft, slug: "imported", status: "published" };
    expect((await call("/internal/posts", "POST", body)).status).toBe(200);
    expect(admin.post("imported").status).toBe("draft");
    const bad = { ...draft, slug: "Not a slug" };
    expect((await call("/internal/posts", "POST", bad)).status).toBe(422);
  });
});

afterAll(() => postScheduler.stop());
