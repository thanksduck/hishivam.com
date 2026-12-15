// bun run db:seed: fill an empty database (DB_PATH) with src/db/seed/content.json.
import { openDb } from "$/db";
import { seedService } from "$/lib/services";

const db = openDb();
if (!(await seedService.seedIfEmpty(db)))
  console.info("[seed] database already has content: nothing done");
