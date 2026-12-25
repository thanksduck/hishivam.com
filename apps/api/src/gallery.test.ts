import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  type Mock,
  spyOn,
  test,
} from "bun:test";
import { PHOTO_SIZE } from "@hishivam/config/app";
import { type App, createApp } from "./app";
import { openDb } from "./db";
import { SITE_PHOTO } from "./env";
import { builder } from "./lib/builder";
import { galleryService, sessionService } from "./lib/services";
import { objects } from "./test-setup";

const BASE = "http://localhost/api/v1/admin/gallery";
let app: App;
let cookie = "";
let queue: Mock<typeof builder.queue>;

/** A JPEG header: SOI, optional APP1 (EXIF), SOF0 with the size. Enough for the checks. */
function jpeg(width: number, height: number, exif = false) {
  const app1 = exif ? [0xff, 0xe1, 0, 8, 0x45, 0x78, 0x69, 0x66, 0, 0] : [];
  const size = [height >> 8, height & 255, width >> 8, width & 255];
  return new Uint8Array([
    ...[0xff, 0xd8, ...app1, 0xff, 0xc0, 0, 17, 8, ...size],
    ...new Array(20).fill(0),
  ]);
}
const square = jpeg(PHOTO_SIZE, PHOTO_SIZE);

const req = (path: string, init: RequestInit = {}, signedIn = true) =>
  app.handle(
    new Request(`${BASE}${path}`, {
      ...init,
      headers: { ...init.headers, ...(signedIn && { cookie }) },
    }),
  );

function upload(
  file: Uint8Array = jpeg(3000, 4000, true),
  web: Uint8Array = square,
  signedIn = true,
) {
  const form = new FormData();
  form.set("file", new File([file as BlobPart], "Me at work.jpeg"));
  form.set("web", new File([web as BlobPart], "web.jpg"));
  form.set("width", "3000");
  form.set("height", "4000");
  return req("", { method: "POST", body: form }, signedIn);
}
const add = async () => (await (await upload()).json()).data.id as number;

beforeAll(async () => {
  app = await createApp(openDb(":memory:"));
  const s = sessionService.issue(1, { ip: null, userAgent: null });
  cookie = `hishivam_admin=${s.token}`;
});
beforeEach(() => {
  queue = spyOn(builder, "queue").mockImplementation(() => {});
});
afterEach(() => queue.mockRestore());

describe("gallery", () => {
  test("needs a session, for the list, the files and uploads", async () => {
    const id = await add();
    expect((await req("", {}, false)).status).toBe(401);
    expect((await req(`/${id}/file/original`, {}, false)).status).toBe(401);
    expect((await upload(undefined, undefined, false)).status).toBe(401);
  });

  test("keeps the original byte for byte and builds nothing", async () => {
    const file = jpeg(3000, 4000, true);
    const id = (await (await upload(file)).json()).data.id;
    const r = await req(`/${id}/file/original?download=1`);
    expect(await r.bytes()).toEqual(file);
    expect(r.headers.get("content-type")).toBe("image/jpeg");
    expect(r.headers.get("content-disposition")).toBe(
      "attachment; filename*=UTF-8''Me%20at%20work.jpg",
    );
    expect(queue).not.toHaveBeenCalled();
    const [row] = (await (await req("")).json()).data;
    expect(row).toMatchObject({ id, width: 3000, height: 4000, onSite: false });
    expect(row.key).toBeUndefined();
  });

  test("refuses other files and a website copy with EXIF or the wrong size", async () => {
    const before = objects.size;
    const heic = new TextEncoder().encode("\0\0\0\x18ftypheic0000000000");
    expect((await upload(heic)).status).toBe(422);
    const exif = jpeg(PHOTO_SIZE, PHOTO_SIZE, true);
    expect((await upload(undefined, exif)).status).toBe(422);
    expect((await upload(undefined, jpeg(100, 100))).status).toBe(422);
    expect(objects.size).toBe(before);
  });

  test("one photo is on the site; it can't be deleted until another is picked", async () => {
    const [a, b] = [await add(), await add()];
    expect((await req(`/${a}/site`, { method: "PUT" })).status).toBe(200);
    expect(queue).toHaveBeenCalledTimes(1);
    expect(await galleryService.sitePhoto()).toBe(SITE_PHOTO);
    expect(await Bun.file(SITE_PHOTO).bytes()).toEqual(square);
    expect((await req(`/${a}`, { method: "DELETE" })).status).toBe(409);

    await req(`/${b}/site`, { method: "PUT" });
    const on = galleryService.list().filter((p) => p.onSite);
    expect(on.map((p) => p.id)).toEqual([b]);

    const files = objects.size;
    expect((await req(`/${a}`, { method: "DELETE" })).status).toBe(200);
    expect(objects.size).toBe(files - 2);
    expect((await req(`/${a}/file/web`)).status).toBe(404);
  });
});
