import { and, eq, lte } from "drizzle-orm";
import type { DB } from "$/db";
import { adminSessionsTable } from "$/db/schema";
import { SESSION_IDLE_DAYS, SESSION_MAX_DAYS } from "$/env";
import { AppError } from "$/lib/errors";
import { type Meta, secret, sha256 } from "./crypto";

const DAY = 86_400_000;
/** Rolling-expiry bumps live in memory; the row is written at most this often per session. */
const FLUSH_MS = 5 * 60_000;

type Live = {
  id: number;
  tokenHash: string;
  telegramId: number;
  ip: string | null;
  userAgent: string | null;
  createdAt: number;
  expiresAt: number;
  maxExpiresAt: number;
  lastSeenAt: number;
  flushedAt: number;
};

/** A session as the admin sees it: no token, no hash. */
export type AdminSession = {
  id: number;
  telegramId: number;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  current: boolean;
};

/**
 * Opaque admin sessions: a random token in an http-only cookie, its SHA-256 in `admin_sessions`.
 * Active sessions live in a Map (one API instance), so checking a cookie is a hash + lookup.
 * Revoking deletes from the Map at once; the row keeps the audit trail.
 */
class SessionService {
  #db: DB | null = null;
  #byHash = new Map<string, Live>();

  get #conn() {
    if (!this.#db)
      throw new Error("sessionService.initialize() was not called");
    return this.#db;
  }

  initialize(db: DB) {
    this.#db = db;
    this.#byHash.clear();
    const now = Date.now();
    db.update(adminSessionsTable)
      .set({ state: "expired", endedAt: new Date(now) })
      .where(
        and(
          eq(adminSessionsTable.state, "active"),
          lte(adminSessionsTable.expiresAt, new Date(now)),
        ),
      )
      .run();
    const rows = db
      .select()
      .from(adminSessionsTable)
      .where(eq(adminSessionsTable.state, "active"))
      .all();
    for (const r of rows)
      this.#byHash.set(r.tokenHash, {
        id: r.id,
        tokenHash: r.tokenHash,
        telegramId: r.telegramId,
        ip: r.ip,
        userAgent: r.userAgent,
        createdAt: r.createdAt.getTime(),
        expiresAt: r.expiresAt.getTime(),
        maxExpiresAt: r.maxExpiresAt.getTime(),
        lastSeenAt: (r.lastSeenAt ?? r.createdAt).getTime(),
        flushedAt: now,
      });
  }

  /** A new session for a confirmed Telegram sign-in. Returns the token (cookie value) once. */
  issue(telegramId: number, meta: Meta) {
    const token = `hsa_${secret(32)}`;
    const tokenHash = sha256(token);
    const now = Date.now();
    const maxExpiresAt = now + SESSION_MAX_DAYS * DAY;
    const expiresAt = Math.min(now + SESSION_IDLE_DAYS * DAY, maxExpiresAt);
    const [row] = this.#conn
      .insert(adminSessionsTable)
      .values({
        tokenHash,
        telegramId,
        ip: meta.ip,
        userAgent: meta.userAgent,
        expiresAt: new Date(expiresAt),
        maxExpiresAt: new Date(maxExpiresAt),
        lastSeenAt: new Date(now),
      })
      .returning({ id: adminSessionsTable.id })
      .all();
    this.#byHash.set(tokenHash, {
      id: row!.id,
      tokenHash,
      telegramId,
      ...meta,
      createdAt: now,
      expiresAt,
      maxExpiresAt,
      lastSeenAt: now,
      flushedAt: now,
    });
    console.info(`[auth] admin session ${row!.id} for telegram ${telegramId}`);
    return { token, expiresAt: new Date(expiresAt) };
  }

  /**
   * The session behind a cookie, with its expiry rolled forward (never past the hard cap), or null.
   * Memory only, except a throttled write of the new expiry.
   */
  touch(token: string | undefined) {
    if (!token?.startsWith("hsa_") || token.length > 100) return null;
    const s = this.#byHash.get(sha256(token));
    if (!s) return null;
    const now = Date.now();
    if (s.expiresAt <= now) {
      this.#end(s, "expired");
      return null;
    }
    s.expiresAt = Math.min(now + SESSION_IDLE_DAYS * DAY, s.maxExpiresAt);
    s.lastSeenAt = now;
    if (now - s.flushedAt >= FLUSH_MS) {
      s.flushedAt = now;
      this.#conn
        .update(adminSessionsTable)
        .set({ expiresAt: new Date(s.expiresAt), lastSeenAt: new Date(now) })
        .where(eq(adminSessionsTable.id, s.id))
        .run();
    }
    return {
      id: s.id,
      telegramId: s.telegramId,
      expiresAt: new Date(s.expiresAt),
    };
  }

  #end(s: Live, state: "revoked" | "expired") {
    this.#byHash.delete(s.tokenHash);
    this.#conn
      .update(adminSessionsTable)
      .set({
        state,
        endedAt: new Date(),
        lastSeenAt: new Date(s.lastSeenAt),
      })
      .where(eq(adminSessionsTable.id, s.id))
      .run();
  }

  /** Sign out: by id, from the sessions list or the session's own logout. */
  revoke(id: number) {
    const s = [...this.#byHash.values()].find((x) => x.id === id);
    if (!s) throw new AppError(404, "No such active session.");
    this.#end(s, "revoked");
  }

  /** "Sign out everywhere else". Returns how many ended. */
  revokeOthers(keepId: number) {
    let n = 0;
    for (const s of [...this.#byHash.values()])
      if (s.id !== keepId) {
        this.#end(s, "revoked");
        n++;
      }
    return n;
  }

  /** Active sessions, most recently used first. */
  list(currentId?: number): AdminSession[] {
    const now = Date.now();
    return [...this.#byHash.values()]
      .filter((s) => s.expiresAt > now)
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
      .map((s) => ({
        id: s.id,
        telegramId: s.telegramId,
        ip: s.ip,
        userAgent: s.userAgent,
        createdAt: new Date(s.createdAt),
        lastSeenAt: new Date(s.lastSeenAt),
        expiresAt: new Date(s.expiresAt),
        current: s.id === currentId,
      }));
  }
}

export const sessionService = new SessionService();
