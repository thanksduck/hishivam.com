import { ADMIN_URL } from "@hishivam/config/app";
import Elysia, { type Cookie } from "elysia";
import { IS_PROD } from "$/env";
import { AppError } from "$/lib/errors";
import { sessionService } from "$/lib/services";

/**
 * Cookies are host-only. In production the `__Host-` prefix makes the browser insist on Secure, Path=/
 * and no Domain, so neither hishivam.com nor another subdomain can set or read them.
 */
export const SESSION_COOKIE = IS_PROD
  ? "__Host-hishivam_admin"
  : "hishivam_admin";
export const LOGIN_COOKIE = IS_PROD
  ? "__Host-hishivam_login"
  : "hishivam_login";

const base = {
  path: "/",
  httpOnly: true,
  secure: IS_PROD,
  sameSite: "strict" as const,
};

export function setCookie(
  cookie: Cookie<unknown> | undefined,
  value: string,
  expires: Date,
) {
  cookie?.set({ ...base, value, expires });
}

export function clearCookie(cookie: Cookie<unknown> | undefined) {
  cookie?.set({ ...base, value: "", expires: new Date(0) });
}

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/** A write must come from the admin's own pages (CSRF), on top of the SameSite=Strict cookie. */
function sameOrigin(request: Request) {
  if (SAFE.has(request.method)) return true;
  const origin = request.headers.get("origin");
  if (!IS_PROD)
    return (
      !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    );
  return origin === ADMIN_URL;
}

export const originGuard = new Elysia({ name: "origin_guard" }).onBeforeHandle(
  { as: "scoped" },
  ({ request }) => {
    if (!sameOrigin(request))
      throw new AppError(403, "Cross-site request refused.");
  },
);

/** Signed-in admin only: resolves the session cookie, rolls its expiry, exposes `session`. */
export const protectedAdmin = new Elysia({ name: "protected_admin" }).derive(
  { as: "scoped" },
  ({ cookie, request }) => {
    if (!sameOrigin(request))
      throw new AppError(403, "Cross-site request refused.");
    const jar = cookie[SESSION_COOKIE];
    const session = sessionService.touch(jar?.value as string | undefined);
    if (!session) {
      if (jar?.value) clearCookie(jar);
      throw new AppError(401, "Signed out. Sign in again with Telegram.");
    }
    setCookie(jar, jar!.value as string, session.expiresAt);
    return { session };
  },
);
