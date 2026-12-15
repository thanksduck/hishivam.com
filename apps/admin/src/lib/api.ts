import { treaty } from "@elysiajs/eden";
import type { Server } from "@hishivam/api";

/** Same origin in dev (Vite proxies /api) and prod (nginx): the session is an http-only cookie. */
export const api = treaty<Server>(window.location.origin, {
  fetch: { credentials: "same-origin" },
}).api.v1;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const OFFLINE = "Can't reach the server. Check the connection and try again.";

type Envelope<T> = T extends { data: infer D } ? D : never;
type Result = { data: unknown; error: unknown };

/** Unwraps an Eden call to the envelope's `data`; throws ApiError with the server's message. */
export async function call<R extends Result>(
  p: Promise<R>,
): Promise<Envelope<NonNullable<R["data"]>>> {
  return (await callMsg(p)).data;
}

/** call() plus the server's success message (for toasts). */
export async function callMsg<R extends Result>(p: Promise<R>) {
  let res: {
    data: { data: unknown; message?: string } | null;
    error: { status: number; value: unknown } | null;
  };
  try {
    res = (await p) as unknown as typeof res;
  } catch {
    throw new ApiError(OFFLINE, 0);
  }
  if (res.error) {
    const status = res.error.status ?? 0;
    const v = res.error.value as
      | { message?: string; summary?: string }
      | string
      | null;
    let message =
      typeof v === "string" ? v : (v?.message ?? v?.summary ?? null);
    // Elysia's validation errors carry the field in `summary`; never show raw JSON.
    if (!message || message.startsWith("{"))
      message =
        status === 422
          ? "Some fields aren't valid. Check the form."
          : `Request failed (${status}).`;
    if (status === 401) onUnauthorized();
    throw new ApiError(status === 0 ? OFFLINE : message, status);
  }
  return {
    data: (res.data?.data ?? null) as Envelope<NonNullable<R["data"]>>,
    message: res.data?.message ?? "Done",
  };
}

let unauthorized: () => void = () => {};
/** The router registers a handler: any 401 means the session ended (revoked or expired). */
export function setUnauthorizedHandler(fn: () => void) {
  unauthorized = fn;
}
function onUnauthorized() {
  unauthorized();
}
