import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { DB_PATH } from "$/env";
import { migrations } from "./migrations.gen";

/** Opens (creating if needed) the SQLite file and brings its schema up to date. Reads are served
 * from memory by the services, so the file is only touched at boot and on writes. */
export function openDb(path = DB_PATH) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const client = new Database(path, { create: true, strict: true });
  client.run("PRAGMA journal_mode = WAL");
  client.run("PRAGMA synchronous = NORMAL");
  client.run("PRAGMA foreign_keys = ON");
  client.run("PRAGMA busy_timeout = 5000");
  const db = drizzle({ client });
  migrate(db, { migrationsJournal: migrations });
  return db;
}

export type DB = ReturnType<typeof openDb>;
