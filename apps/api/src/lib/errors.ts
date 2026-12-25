import Elysia from "elysia";
import { fail } from "$/lib/utils";

/** Expected failure: the error handler turns it into `status(code, fail(message))`. */
export class AppError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 502 | 503,
    message: string,
    readonly data: unknown = null,
  ) {
    super(message);
  }
}

/** Services throw, controllers stay thin. Elysia's own validation and
 * not-found responses pass through. */
export const errorHandler = new Elysia({ name: "error_handler" }).onError(
  { as: "global" },
  ({ error, code, path, request, status }) => {
    if (error instanceof AppError)
      return status(error.status, { ...fail(error.message), data: error.data });
    if (code === "VALIDATION" || code === "NOT_FOUND" || code === "PARSE")
      return;
    console.error(`${request.method} ${path}`, error);
    return status(500, fail("Something went wrong. Please try again."));
  },
);
