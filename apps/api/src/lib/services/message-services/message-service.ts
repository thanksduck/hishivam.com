import { MESSAGE_LIMITS } from "@hishivam/config/app";
import { asc, count, desc, eq, isNull } from "drizzle-orm";
import type { DB } from "$/db";
import { messagesTable, type SelectMessage } from "$/db/schema";
import { ADMIN_LOGIN_TOKEN, BOT_URL } from "$/env";
import { AppError } from "$/lib/errors";
import type { MessageBody } from "$/lib/validations";

const HOUR = 60 * 60_000;
/** Per IP and in all, so a flood can't fill the chat or the disk. */
const PER_IP = 5;
const PER_HOUR = 40;
const MAX_WAITING = 200;
const RETRY = 60_000;

/**
 * Messages from the site's form and from AI agents. Each is stored first, so none is lost while the bot or
 * Telegram is down, then hishivam-bot (same server) sends it to Shivam's Telegram. The admin lists them all.
 */
class MessageService {
  #db!: DB;
  #recent: { ip: string; at: number }[] = [];
  #sending: Promise<void> | null = null;
  #timer: Timer | null = null;

  initialize(db: DB) {
    this.#db = db;
    this.#recent = [];
  }

  /** Send what is waiting, now and every minute. */
  start() {
    this.#timer ??= setInterval(() => void this.deliver(), RETRY);
    void this.deliver();
  }

  receive(body: MessageBody, ip: string | null) {
    if (body.website) return; // a spam bot: let it think it worked
    const text = body.message.trim();
    if (text.length < MESSAGE_LIMITS.text[0])
      throw new AppError(422, "The message is too short.");
    this.#limit(ip ?? "?");
    this.#db
      .insert(messagesTable)
      .values({
        id: crypto.randomUUID(),
        name: body.name.trim(),
        email: body.email || null,
        phone: body.phone?.trim() || null,
        agent: body.agent?.trim() ?? null,
        text,
      })
      .run();
    void this.deliver();
  }

  // ── admin ────────────────────────────────────────────────────────────

  list() {
    return this.#db
      .select()
      .from(messagesTable)
      .orderBy(desc(messagesTable.createdAt))
      .all();
  }

  setRead(id: string, read: boolean) {
    if (!this.#set(id, { readAt: read ? new Date() : null }))
      throw new AppError(404, "No such message.");
  }

  remove(id: string) {
    const gone = this.#db
      .delete(messagesTable)
      .where(eq(messagesTable.id, id))
      .returning({ id: messagesTable.id })
      .all();
    if (!gone.length) throw new AppError(404, "No such message.");
  }

  #set(id: string, values: Partial<SelectMessage>) {
    return this.#db
      .update(messagesTable)
      .set(values)
      .where(eq(messagesTable.id, id))
      .returning({ id: messagesTable.id })
      .all().length;
  }

  #limit(ip: string) {
    const now = Date.now();
    this.#recent = this.#recent.filter((r) => now - r.at < HOUR);
    const waiting = this.#db
      .select({ n: count() })
      .from(messagesTable)
      .where(isNull(messagesTable.deliveredAt))
      .get();
    if (
      this.#recent.length >= PER_HOUR ||
      this.#recent.filter((r) => r.ip === ip).length >= PER_IP ||
      (waiting?.n ?? 0) >= MAX_WAITING
    )
      throw new AppError(
        429,
        "Too many messages. Try again in an hour, or send an email.",
      );
    this.#recent.push({ ip, at: now });
  }

  /** One run at a time; a message that arrives during a run gets the next one. */
  deliver(): Promise<void> {
    if (!BOT_URL) return Promise.resolve();
    const run = (this.#sending ?? Promise.resolve()).then(() => this.#run());
    this.#sending = run;
    return run;
  }

  async #run() {
    try {
      const waiting = this.#db
        .select()
        .from(messagesTable)
        .where(isNull(messagesTable.deliveredAt))
        .orderBy(asc(messagesTable.createdAt))
        .all();
      for (const m of waiting) {
        await this.#send(m);
        this.#set(m.id, { deliveredAt: new Date() });
      }
    } catch (e) {
      // Never log the message itself.
      console.error(`[messages] not delivered, retrying: ${e}`);
    }
  }

  async #send({ id, name, email, phone, agent, text }: SelectMessage) {
    const res = await fetch(`${BOT_URL}/message`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${ADMIN_LOGIN_TOKEN}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ id, name, email, phone, agent, text }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) throw new Error(`hishivam-bot answered ${res.status}`);
  }
}

export const messageService = new MessageService();
