import Elysia, { t } from "elysia";
import { builder } from "$/lib/builder";
import { AppError } from "$/lib/errors";
import { ok } from "$/lib/utils";
import { protectedAdmin } from "$/pre-processor";

/** The build panel: history (with logs), rebuild now, roll back to an earlier release. */
export const buildsController = new Elysia({
  name: "admin_builds_controller",
  prefix: "/builds",
})
  .use(protectedAdmin)
  .get("/", async () => {
    const [status, releases] = await Promise.all([
      builder.status(),
      builder.releases(),
    ]);
    const builds = builder.history().map(({ log, ...b }) => b);
    return ok({ ...status, builds, releases });
  })
  .get(
    "/:id",
    ({ params }) => {
      const b = builder.history().find((x) => x.id === params.id);
      if (!b)
        throw new AppError(404, "That build is no longer in the history.");
      return ok(b);
    },
    { params: t.Object({ id: t.String({ maxLength: 40 }) }) },
  )
  .post("/", () => {
    void builder.request("rebuild from admin");
    return ok(null, "Build started");
  })
  .post(
    "/rollback",
    async ({ body }) => ok(await builder.rollback(body.release), "Rolled back"),
    { body: t.Object({ release: t.String({ maxLength: 40 }) }) },
  );
