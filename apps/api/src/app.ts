import Elysia from "elysia";
import { mainController } from "./controllers";
import {
  internalController,
  internalLoginController,
} from "./controllers/internal-controller";
import type { DB } from "./db";
import { builder } from "./lib/builder";
import { errorHandler } from "./lib/errors";
import {
  contentService,
  filesService,
  galleryService,
  messageService,
  seedService,
  sessionService,
  vaultService,
} from "./lib/services";

/** Everything but `listen`, so tests run the same app against an in-memory database. */
export async function createApp(db: DB) {
  await seedService.seedIfEmpty(db);
  await contentService.initialize(db);
  galleryService.initialize(db);
  filesService.initialize(db);
  vaultService.initialize(db);
  messageService.initialize(db);
  sessionService.initialize(db);
  builder.initialize(db);

  return new Elysia({ name: "hishivam_api" })
    .use(errorHandler)
    .use(mainController)
    .use(internalController)
    .use(internalLoginController)
    .get("/health", () => ({ status: "ok" }));
}

export type App = Awaited<ReturnType<typeof createApp>>;
