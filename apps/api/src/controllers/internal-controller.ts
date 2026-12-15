import { timingSafeEqual } from "node:crypto";
import Elysia, { t } from "elysia";
import { BUILD_TOKEN, IS_PROD } from "$/env";
import { builder } from "$/lib/builder";
import { AppError } from "$/lib/errors";
import { contentService } from "$/lib/services";
import { ok } from "$/lib/utils";

const tokenOk = (header: string | null) => {
  if (!BUILD_TOKEN) return !IS_PROD; // dev without a token: open; prod without one: closed
  const given = Buffer.from(header?.replace(/^Bearer /, "") ?? "");
  const want = Buffer.from(BUILD_TOKEN);
  return given.length === want.length && timingSafeEqual(given, want);
};

const buildQuery = t.Object({
  wait: t.Optional(t.Literal("1")),
  reason: t.Optional(t.String({ maxLength: 80 })),
});

async function build(reason: string, wait?: "1") {
  if (!wait) {
    void builder.request(reason);
    return ok(null, "Build queued");
  }
  const result = await builder.request(reason);
  if (result.status === "failed")
    throw new AppError(422, result.error ?? "Build failed", result);
  return ok(result, "Live");
}

/**
 * Server-side only: mounted outside /api, which is all nginx forwards, so only something on the
 * server (the deploy over SSH) reaches it. Bearer BUILD_TOKEN from /etc/hishivam/env.
 */
export const internalController = new Elysia({
  name: "internal_controller",
  prefix: "/internal",
})
  .onBeforeHandle(({ request }) => {
    if (!tokenOk(request.headers.get("authorization")))
      throw new AppError(401, "Bad or missing build token");
  })
  /** Build the site from the current content and source. `wait=1` answers when it is live. */
  .post("/build", ({ query }) => build(query.reason ?? "manual", query.wait), {
    query: buildQuery,
  })
  /** Re-read the content from SQLite (after an edit made outside the API), then build. */
  .post(
    "/reload",
    async ({ query }) => {
      await contentService.reload();
      return build(query.reason ?? "content reload", query.wait);
    },
    { query: buildQuery },
  )
  .get("/builds", () => ok(builder.history()));
