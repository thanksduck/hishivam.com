import { createApp } from "./app";
import { openDb } from "./db";
import { DB_PATH, PORT } from "./env";
import { builder } from "./lib/builder";
import { postScheduler } from "./lib/scheduler";
import { messageService } from "./lib/services";

const app = (await createApp(openDb())).listen({
  port: PORT,
  hostname: "127.0.0.1",
});

console.info(`hishivam-api on http://127.0.0.1:${PORT} (db ${DB_PATH})`);

export type Server = typeof app;

await builder.ensureLive();
postScheduler.start();
messageService.start();
