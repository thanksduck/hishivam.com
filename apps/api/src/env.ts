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
