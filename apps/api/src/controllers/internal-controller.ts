import { timingSafeEqual } from "node:crypto";
import Elysia, { t } from "elysia";
import { ADMIN_LOGIN_TOKEN, BUILD_TOKEN, IS_PROD } from "$/env";
import { builder } from "$/lib/builder";
import { AppError } from "$/lib/errors";
import {
  adminLoginService,
  contentAdminService,
  contentService,
} from "$/lib/services";
import { ok } from "$/lib/utils";
import { postCreateBody } from "$/lib/validations";

const tokenOk = (token: string, header: string | null) => {
  if (!token) return !IS_PROD; // dev without a token: open; prod without one: closed
  const given = Buffer.from(header?.replace(/^Bearer /, "") ?? "");
  const want = Buffer.from(token);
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
    if (!tokenOk(BUILD_TOKEN, request.headers.get("authorization")))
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
  .get("/builds", () => ok(builder.history()))
  /** Add a post as a draft (src/db/scripts/import-posts.ts). */
  .post(
    "/posts",
    async ({ body }) => {
      await contentAdminService.createPost(body);
      return ok({ slug: body.slug }, "Draft created");
    },
    { body: postCreateBody },
  )
  /** For `CONTENT_URL=… bun run dev`: the site with its unpublished posts. Never what the builder uses. */
  .get("/preview-snapshot", () => ok(contentService.previewSnapshot()));

const nonceParams = t.Object({
  nonce: t.String({
    minLength: 16,
    maxLength: 64,
    pattern: "^[A-Za-z0-9_-]+$",
  }),
});

/**
 * hishivam-bot's side of the admin sign-in: it owns @hishivambot's webhook, so `/start login_<nonce>`
 * lands there and it confirms here. Bearer ADMIN_LOGIN_TOKEN (in both env files), not BUILD_TOKEN.
 */
export const internalLoginController = new Elysia({
  name: "internal_login_controller",
  prefix: "/internal/admin-login",
})
  .onBeforeHandle(({ request }) => {
    if (!tokenOk(ADMIN_LOGIN_TOKEN, request.headers.get("authorization")))
      throw new AppError(401, "Bad or missing admin login token");
  })
  /** What the bot shows before asking: IP, browser, match code. */
  .get("/:nonce", ({ params }) => ok(adminLoginService.peek(params.nonce)), {
    params: nonceParams,
  })
  /** The tap: `telegramId` is the user who pressed the button (the API checks its own allow-list). */
  .post(
    "/:nonce",
    ({ params, body }) =>
      ok(adminLoginService.decide(params.nonce, body.telegramId, body.approve)),
    {
      params: nonceParams,
      body: t.Object({ telegramId: t.Integer(), approve: t.Boolean() }),
    },
  );
