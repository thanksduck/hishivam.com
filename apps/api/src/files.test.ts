import { beforeAll, describe, expect, test } from "bun:test";
import { type App, createApp } from "./app";
import { openDb } from "./db";
import { sessionService } from "./lib/services";
import { objects } from "./test-setup";

const BASE = "http://localhost/api/v1/admin";
let app: App;
let cookie = "";

const req = (path: string, init: RequestInit = {}, signedIn = true) =>
  app.handle(
    new Request(`${BASE}${path}`, {
      ...init,
      headers: {
        ...(typeof init.body === "string" && {
          "content-type": "application/json",
        }),
        ...(signedIn && { cookie }),
      },
    }),
  );
const json = (method: string, body: unknown) => ({
  method,
  body: JSON.stringify(body),
});
const list = async () => (await (await req("/files")).json()).data.files;

function form(fields: Record<string, string | File>) {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return { method: "POST", body };
}
const wrapped = "A".repeat(80);
const passkey = (credentialId = "c".repeat(22)) => ({
  label: "Mac",
  credentialId,
  wrapped,
});
const locked = (key: string = crypto.randomUUID()) =>
  form({
    file: new File([new Uint8Array(128)], "locked"),
    key,
    meta: "m".repeat(60),
  });

beforeAll(async () => {
  app = await createApp(openDb(":memory:"));
  const s = sessionService.issue(1, { ip: null, userAgent: null });
  cookie = `hishivam_admin=${s.token}`;
});

describe("files", () => {
  test("needs a session everywhere", async () => {
    for (const [path, init] of [
      ["/files"],
      ["/files", form({ file: new File(["x"], "a.txt") })],
      ["/files/locked", locked()],
      ["/files/1/content"],
      ["/files/1", { method: "DELETE" }],
      ["/vault"],
      ["/vault", json("POST", { passkey: passkey(), recovery: { wrapped } })],
      ["/vault/recovery", json("PUT", { wrapped })],
    ] as [string, RequestInit?][])
      expect((await req(path, init, false)).status).toBe(401);
  });

  test("a normal file comes back byte for byte, always as a download", async () => {
    const page = "<script>alert(1)</script>";
    const r = await req("/files", form({ file: new File([page], "a é.html") }));
    const { id } = (await r.json()).data;
    const got = await req(`/files/${id}/content`);
    expect(await got.text()).toBe(page);
    expect(got.headers.get("content-type")).toBe("application/octet-stream");
    expect(got.headers.get("content-disposition")).toBe(
      "attachment; filename*=UTF-8''a%20%C3%A9.html",
    );

    expect(
      (await req(`/files/${id}`, json("PUT", { name: "b.html" }))).status,
    ).toBe(200);
    expect((await list())[0]).toMatchObject({ name: "b.html", locked: false });
    // A normal file can't be given an encrypted name.
    expect(
      (await req(`/files/${id}`, json("PUT", { meta: "m".repeat(60) }))).status,
    ).toBe(422);

    const before = objects.size;
    expect((await req(`/files/${id}`, { method: "DELETE" })).status).toBe(200);
    expect(objects.size).toBe(before - 1);
    expect((await req(`/files/${id}/content`)).status).toBe(404);
  });

  test("locked files need the vault, which is created once", async () => {
    expect((await req("/files/locked", locked())).status).toBe(409);
    const body = json("POST", { passkey: passkey(), recovery: { wrapped } });
    expect((await req("/vault", body)).status).toBe(200);
    expect((await req("/vault", body)).status).toBe(409);

    const key = crypto.randomUUID();
    expect((await req("/files/locked", locked(key))).status).toBe(200);
    // The same key again would overwrite the stored bytes.
    expect((await req("/files/locked", locked(key))).status).toBe(409);
    expect((await req("/files/locked", locked("../x"))).status).toBe(422);
    expect((await list())[0]).toMatchObject({
      key,
      locked: true,
      name: null,
      bytes: 100,
    });
  });

  test("passkeys come and go; the recovery code can only be replaced", async () => {
    const add = (id: string) =>
      req("/vault/passkeys", json("POST", passkey(id)));
    expect((await add("d".repeat(22))).status).toBe(200);
    expect((await add("d".repeat(22))).status).toBe(409);
    const keys = async () => (await (await req("/vault")).json()).data.keys;
    const [first, recovery, second] = await keys();
    const del = (id: number) =>
      req(`/vault/passkeys/${id}`, { method: "DELETE" });
    expect((await del(recovery.id)).status).toBe(404);
    expect((await del(first.id)).status).toBe(200);
    expect((await del(second.id)).status).toBe(200);

    const next = "B".repeat(80);
    await req("/vault/recovery", json("PUT", { wrapped: next }));
    expect(await keys()).toMatchObject([{ kind: "recovery", wrapped: next }]);
  });

  test("a missing object is a 404, not a crash", async () => {
    const [f] = await list();
    objects.clear();
    expect((await req(`/files/${f.id}/content`)).status).toBe(404);
  });
});
