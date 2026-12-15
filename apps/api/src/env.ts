import { resolve } from "node:path";
import { PORTS, SITE_URL } from "@hishivam/config/app";

export const NODE_ENV = process.env.NODE_ENV || "development";
export const IS_PROD = NODE_ENV === "production";
export const PORT = Number(process.env.PORT || PORTS.api);

/** The SQLite file. Prod: systemd's StateDirectory (/var/lib/hishivam). `:memory:` for tests. */
export const DB_PATH =
  process.env.DB_PATH ||
  (IS_PROD
    ? "/var/lib/hishivam/hishivam.db"
    : resolve(import.meta.dir, "../data/hishivam.db"));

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
