import Elysia from "elysia";
import { adminLoginService, requestMeta, sessionService } from "$/lib/services";
import { ok } from "$/lib/utils";
import {
  clearCookie,
  LOGIN_COOKIE,
  originGuard,
  protectedAdmin,
  SESSION_COOKIE,
  setCookie,
} from "$/pre-processor";

/** Admin sign-in with Telegram (see adminLoginService) and the session it creates. */
export const authController = new Elysia({
  name: "auth_controller",
  prefix: "/auth",
})
  .use(originGuard)
  /** A sign-in request: the t.me link + match code; the poll secret goes in an http-only cookie. */
  .post("/telegram/start", ({ request, cookie }) => {
    const { pollToken, request: req } = adminLoginService.start(
      requestMeta(request),
    );
    setCookie(cookie[LOGIN_COOKIE], pollToken, req.expiresAt);
    return ok(req, "Open Telegram to confirm");
  })
  /** Pending until the bot confirms; then the session cookie is set and the request is used up. */
  .post("/telegram/poll", ({ request, cookie }) => {
    const r = adminLoginService.poll(
      cookie[LOGIN_COOKIE]?.value as string | undefined,
      requestMeta(request),
    );
    if (r.status !== "signed_in") return ok({ status: r.status });
    clearCookie(cookie[LOGIN_COOKIE]);
    setCookie(cookie[SESSION_COOKIE], r.token, r.expiresAt);
    return ok({ status: r.status }, "Signed in");
  })
  .use(protectedAdmin)
  .get("/me", ({ session }) => ok(session))
  .post("/logout", ({ session, cookie }) => {
    sessionService.revoke(session.id);
    clearCookie(cookie[SESSION_COOKIE]);
    return ok(null, "Signed out");
  });
