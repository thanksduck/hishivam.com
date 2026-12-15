import { TELEGRAM_BOT } from "@hishivam/config/app";
import { ADMIN_TELEGRAM_IDS, LOGIN_TTL_MIN } from "$/env";
import { AppError } from "$/lib/errors";
import { type Meta, secret, sha256 } from "./crypto";
import { sessionService } from "./session-service";

type State = "pending" | "approved" | "denied";

type Attempt = {
  nonce: string;
  pollHash: string;
  /** Shown in the browser and in Telegram, so a link someone else sent can be told apart. */
  code: string;
  meta: Meta;
  createdAt: number;
  expiresAt: number;
  state: State;
  telegramId: number | null;
};

/** At most this many open requests in all, and per IP within RATE_WINDOW. */
const MAX_OPEN = 50;
const PER_IP = 10;
const RATE_WINDOW = 10 * 60_000;

export type PollResult =
  | { status: "pending" | "denied" | "expired" }
  | { status: "signed_in"; token: string; expiresAt: Date };

/**
 * Admin sign-in through hishivam-bot (@hishivambot), which owns the bot's webhook:
 * 1. the browser asks for a request: a nonce for the t.me deep link, plus a poll secret that only
 *    this browser holds (an http-only cookie), so the link alone can't be used to sign in;
 * 2. `/start login_<nonce>` reaches the bot; it shows the request (IP, browser, code) with a confirm
 *    button and, on tap, calls `decide()` over /internal with the tapper's Telegram id;
 * 3. the browser's poll sees `approved` and turns it into a session, once.
 * Requests are short-lived and kept in memory only: a restart just means starting again.
 */
class AdminLoginService {
  #byNonce = new Map<string, Attempt>();
  #byPoll = new Map<string, Attempt>();
  #starts = new Map<string, number[]>();

  #sweep(now: number) {
    // keep finished ones a little longer so the poll can report "expired"/"denied"
    for (const a of this.#byNonce.values())
      if (a.expiresAt + 60_000 <= now) {
        this.#byNonce.delete(a.nonce);
        this.#byPoll.delete(a.pollHash);
      }
    for (const [ip, ts] of this.#starts) {
      const recent = ts.filter((t) => now - t < RATE_WINDOW);
      if (recent.length) this.#starts.set(ip, recent);
      else this.#starts.delete(ip);
    }
  }

  start(meta: Meta) {
    const now = Date.now();
    this.#sweep(now);
    const ipKey = meta.ip ?? "?";
    const recent = this.#starts.get(ipKey) ?? [];
    if (recent.length >= PER_IP || this.#byNonce.size >= MAX_OPEN)
      throw new AppError(429, "Too many sign-in requests. Wait a few minutes.");
    this.#starts.set(ipKey, [...recent, now]);

    const nonce = secret(24);
    const pollToken = secret(32);
    const code = String(
      1000 + (crypto.getRandomValues(new Uint32Array(1))[0]! % 9000),
    );
    const attempt: Attempt = {
      nonce,
      pollHash: sha256(pollToken),
      code,
      meta,
      createdAt: now,
      expiresAt: now + LOGIN_TTL_MIN * 60_000,
      state: "pending",
      telegramId: null,
    };
    this.#byNonce.set(nonce, attempt);
    this.#byPoll.set(attempt.pollHash, attempt);
    return {
      pollToken,
      request: {
        bot: TELEGRAM_BOT,
        link: `https://t.me/${TELEGRAM_BOT}?start=login_${nonce}`,
        code,
        expiresAt: new Date(attempt.expiresAt),
      },
    };
  }

  #live(nonce: string) {
    const a = this.#byNonce.get(nonce);
    if (!a || a.expiresAt <= Date.now())
      throw new AppError(
        404,
        "This sign-in request expired. Start again in the browser.",
      );
    return a;
  }

  /** Bot side: what to show before asking "Sign in?". */
  peek(nonce: string) {
    const a = this.#live(nonce);
    return {
      state: a.state,
      code: a.code,
      ip: a.meta.ip,
      userAgent: a.meta.userAgent,
      createdAt: new Date(a.createdAt),
      expiresAt: new Date(a.expiresAt),
    };
  }

  /** Bot side: the confirm or "not me" button. Only allow-listed Telegram users may approve. */
  decide(nonce: string, telegramId: number, approve: boolean) {
    const a = this.#live(nonce);
    if (approve && !ADMIN_TELEGRAM_IDS.has(telegramId)) {
      console.warn(`[auth] telegram ${telegramId} is not allowed to sign in`);
      throw new AppError(
        403,
        "This Telegram account can't sign in to the admin.",
      );
    }
    if (a.state !== "pending")
      throw new AppError(409, `This request was already ${a.state}.`);
    a.state = approve ? "approved" : "denied";
    a.telegramId = telegramId;
    console.info(`[auth] sign-in request ${a.state} by telegram ${telegramId}`);
    return { state: a.state };
  }

  /** Browser side, with its poll secret. An approved request becomes a session exactly once. */
  poll(pollToken: string | undefined, meta: Meta): PollResult {
    const a = pollToken ? this.#byPoll.get(sha256(pollToken)) : undefined;
    if (!a) return { status: "expired" };
    if (a.state === "denied") return { status: "denied" };
    if (a.expiresAt <= Date.now()) return { status: "expired" };
    if (a.state === "pending") return { status: "pending" };
    this.#byNonce.delete(a.nonce);
    this.#byPoll.delete(a.pollHash);
    return {
      status: "signed_in",
      ...sessionService.issue(a.telegramId!, meta),
    };
  }
}

export const adminLoginService = new AdminLoginService();
