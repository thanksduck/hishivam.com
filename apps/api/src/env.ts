import { dirname, resolve } from "node:path";
import { ADMIN_URL, PORTS, SITE_URL } from "@hishivam/config/app";

export const NODE_ENV = process.env.NODE_ENV || "development";
export const IS_PROD = NODE_ENV === "production";
export const PORT = Number(process.env.PORT || PORTS.api);

/** The SQLite file. Prod: systemd's StateDirectory (/var/lib/hishivam). `:memory:` for tests. */
export const DB_PATH =
  process.env.DB_PATH ||
  (IS_PROD
    ? "/var/lib/hishivam/hishivam.db"
    : resolve(import.meta.dir, "../data/hishivam.db"));

/** The one photo kept on the server: the website copy of the gallery's pick, next to the database. */
export const SITE_PHOTO =
  process.env.SITE_PHOTO || resolve(dirname(DB_PATH), "site-photo.jpg");

/** Object storage (R2, S3 or compatible) for the gallery and files. Unset: those pages say so. */
export const S3 = {
  endpoint: process.env.S3_ENDPOINT || "",
  bucket: process.env.S3_BUCKET || "",
  region: process.env.S3_REGION || "auto",
  accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
};
/** Dev can use the same bucket without touching production's objects. */
export const S3_PREFIX = IS_PROD ? "" : "dev/";

export const PUBLIC_SITE_URL = process.env.SITE_URL || SITE_URL;

/** The site's source (apps/site, with node_modules) that the builder runs `astro build` in. */
export const SITE_SRC =
  process.env.SITE_SRC ||
  (IS_PROD
    ? "/opt/hishivam-site/current/apps/site"
    : resolve(import.meta.dir, "../../site"));

/** nginx's web root: builds land in releases/<UTC stamp>/ and `current` is swapped to the newest. */
export const SITE_ROOT =
  process.env.SITE_ROOT ||
  (IS_PROD ? "/var/www/hishivam.com" : resolve(import.meta.dir, "../data/www"));

/** Bearer token for /internal/* (deploys trigger builds with it). Unset in dev: no token needed. */
export const BUILD_TOKEN = process.env.BUILD_TOKEN || "";

/** Ping IndexNow after a build. On in production only. */
export const INDEXNOW = (process.env.INDEXNOW ?? (IS_PROD ? "1" : "0")) === "1";

/** Telegram user ids allowed to sign in to the admin. The bot checks its own chat allow-list too. */
export const ADMIN_TELEGRAM_IDS = new Set(
  (process.env.ADMIN_TELEGRAM_IDS || "1729055751")
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number),
);

/** The passkeys' relying party: the admin's hostname. */
export const RP_ID = IS_PROD ? new URL(ADMIN_URL).hostname : "localhost";

/** Bearer token hishivam-bot uses for /internal/admin-login/* (in /etc/hishivam/env and /etc/hishivam-bot/env).
 * Separate from BUILD_TOKEN. Unset in dev: open; unset in prod: closed. */
export const ADMIN_LOGIN_TOKEN = process.env.ADMIN_LOGIN_TOKEN || "";

/** hishivam-bot on this server: it delivers site messages to Telegram (POST /message, bearer ADMIN_LOGIN_TOKEN).
 * Unset in dev: messages wait in the database and nothing is sent. */
export const BOT_URL =
  process.env.BOT_URL || (IS_PROD ? "http://127.0.0.1:8787" : "");

/** Admin sessions: idle expiry (rolling, extended on every request) and a hard cap from sign-in. */
export const SESSION_IDLE_DAYS = Number(process.env.SESSION_IDLE_DAYS || 7);
export const SESSION_MAX_DAYS = Number(process.env.SESSION_MAX_DAYS || 30);

/** How long a Telegram sign-in request stays open. */
export const LOGIN_TTL_MIN = Number(process.env.LOGIN_TTL_MIN || 5);
