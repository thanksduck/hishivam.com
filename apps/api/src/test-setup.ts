// bun test preload (bunfig.toml): keep tests off the real dev data and storage. The builder's web root is a temp dir.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fakeS3 } from "./fake-s3";

process.env.SITE_ROOT = mkdtempSync(join(tmpdir(), "hishivam-test-www-"));
process.env.SITE_PHOTO = join(process.env.SITE_ROOT, "site-photo.jpg");
process.env.INDEXNOW = "0";

const s3 = fakeS3();
export const objects = s3.objects;
Object.assign(process.env, {
  S3_ENDPOINT: s3.url,
  S3_BUCKET: "test",
  S3_REGION: "auto",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
});

/** A stand-in for hishivam-bot: keeps what it was sent, answers `status`. */
export const bot = {
  got: [] as Record<string, unknown>[],
  status: 200,
  server: Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req): Promise<Response> {
      if (bot.status === 200)
        bot.got.push((await req.json()) as Record<string, unknown>);
      return new Response(null, { status: bot.status });
    },
  }),
};
process.env.BOT_URL = `http://127.0.0.1:${bot.server.port}`;
