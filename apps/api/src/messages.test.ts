import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { type App, createApp } from "./app";
import { type DB, openDb } from "./db";
import { messagesTable } from "./db/schema";
import { messageService } from "./lib/services";
import { bot } from "./test-setup";

let db: DB;
let app: App;
const good = {
  name: "Asha",
  email: "asha@example.com",
  phone: "+91 98765 43210",
  message: "I would like to talk about a project.",
};
const post = (body: object, ip = "203.0.113.1", form = false) =>
  app.handle(
    new Request("http://localhost/api/v1/public/messages", {
      method: "POST",
      headers: {
        "x-real-ip": ip,
        "content-type": form
          ? "application/x-www-form-urlencoded"
          : "application/json",
      },
      body: form
        ? new URLSearchParams(body as Record<string, string>).toString()
        : JSON.stringify(body),
    }),
  );
const rows = () => db.select().from(messagesTable).all();
const waiting = () => rows().filter((m) => !m.deliveredAt);

beforeEach(async () => {
  db = openDb(":memory:");
  app = await createApp(db);
  bot.got.length = 0;
  bot.status = 200;
});
afterAll(() => bot.server.stop(true));

describe("POST /public/messages", () => {
  test("reaches the bot once and stays for the admin", async () => {
    const res = await post({ ...good, agent: "Claude" });
    expect(res.status).toBe(200);
    await messageService.deliver();
    expect(bot.got).toHaveLength(1);
    expect(bot.got[0]).toMatchObject({
      name: "Asha",
      email: "asha@example.com",
      phone: "+91 98765 43210",
      agent: "Claude",
      text: good.message,
    });
    await messageService.deliver();
    expect(bot.got).toHaveLength(1);
    expect(waiting()).toHaveLength(0);
    expect(rows()).toHaveLength(1);
  });

  test("email and phone are optional", async () => {
    const { name, message } = good;
    expect((await post({ name, message })).status).toBe(200);
    expect((await post({ name, message, email: "", phone: "" })).status).toBe(
      200,
    );
    await messageService.deliver();
    for (const m of bot.got)
      expect(m).toMatchObject({ email: null, phone: null });
    expect(bot.got).toHaveLength(2);
  });

  test("waits while the bot is down and goes out later", async () => {
    bot.status = 502;
    expect((await post(good)).status).toBe(200);
    await messageService.deliver();
    expect(waiting()).toHaveLength(1);
    bot.status = 200;
    await messageService.deliver();
    expect(waiting()).toHaveLength(0);
  });

  test("a plain HTML form works too", async () => {
    expect((await post(good, "203.0.113.2", true)).status).toBe(200);
    await messageService.deliver();
    expect(bot.got).toHaveLength(1);
  });

  test("refuses blank, short, long and multi-line fields", async () => {
    for (const bad of [
      { name: " " },
      { email: "not an email" },
      { phone: "call me" },
      { message: "hi" },
      { message: " ".repeat(20) },
      { message: "x".repeat(2001) },
      { name: "A\nReply to: someone else" },
    ])
      expect((await post({ ...good, ...bad })).status).toBe(422);
    expect(waiting()).toHaveLength(0);
  });

  test("a filled hidden field is dropped quietly", async () => {
    expect((await post({ ...good, website: "spam" })).status).toBe(200);
    await messageService.deliver();
    expect(bot.got).toHaveLength(0);
  });

  test("limits per IP and in all", async () => {
    for (let i = 0; i < 5; i++) expect((await post(good)).status).toBe(200);
    expect((await post(good)).status).toBe(429);
    for (let i = 0; i < 35; i++)
      expect((await post(good, `198.51.100.${i}`)).status).toBe(200);
    expect((await post(good, "192.0.2.1")).status).toBe(429);
    await messageService.deliver();
  });
});

test("the admin's list needs a session", async () => {
  await post(good);
  for (const [method, path] of [
    ["GET", ""],
    ["DELETE", `/${rows()[0]!.id}`],
  ])
    expect(
      (
        await app.handle(
          new Request(`http://localhost/api/v1/admin/messages${path}`, {
            method,
          }),
        )
      ).status,
    ).toBe(401);
  expect(rows()).toHaveLength(1);
  await messageService.deliver();
});

test("the profile has no phone number", async () => {
  const res = await app.handle(
    new Request("http://localhost/api/v1/public/profile"),
  );
  expect((await res.json()).data).not.toHaveProperty("whatsapp");
});
