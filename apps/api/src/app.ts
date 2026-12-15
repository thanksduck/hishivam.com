import Elysia from "elysia";
import { mainController } from "./controllers";
import type { DB } from "./db";
import { errorHandler } from "./lib/errors";
import { contentService, seedService } from "./lib/services";

/** Everything but `listen`, so tests run the same app against an in-memory database. */
export async function createApp(db: DB) {
  await seedService.seedIfEmpty(db);
  await contentService.initialize(db);

  return new Elysia({ name: "hishivam_api" })
    .use(errorHandler)
    .use(mainController)
    .get("/health", () => ({ status: "ok" }));
}

export type App = Awaited<ReturnType<typeof createApp>>;
