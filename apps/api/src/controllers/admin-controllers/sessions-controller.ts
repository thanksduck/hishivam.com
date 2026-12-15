import Elysia from "elysia";
import { sessionService } from "$/lib/services";
import { ok } from "$/lib/utils";
import { idParams } from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

/** Who's signed in to the admin, and signing them out. */
export const sessionsController = new Elysia({
  name: "admin_sessions_controller",
  prefix: "/sessions",
})
  .use(protectedAdmin)
  .get("/", ({ session }) => ok(sessionService.list(session.id)))
  .post("/revoke-others", ({ session }) => {
    const n = sessionService.revokeOthers(session.id);
    return ok(
      { revoked: n },
      n
        ? `Signed out ${n} other session${n === 1 ? "" : "s"}`
        : "No other sessions",
    );
  })
  .delete(
    "/:id",
    ({ params }) => {
      sessionService.revoke(params.id);
      return ok(null, "Session signed out");
    },
    { params: idParams },
  );
