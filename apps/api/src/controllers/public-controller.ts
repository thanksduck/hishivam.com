import Elysia, { t } from "elysia";
import { contentService } from "$/lib/services";
import { ok } from "$/lib/utils";

/** Read-only content for the site build, agents and anyone else. Served from memory. */
export const publicController = new Elysia({
  name: "public_controller",
  prefix: "/public",
})
  .get("/snapshot", ({ request }) =>
    contentService.snapshotResponse(request.headers.get("if-none-match")),
  )
  .get("/profile", () => ok(contentService.snapshot().profile))
  .get("/projects", () => ok(contentService.snapshot().projects))
  .get(
    "/projects/:slug",
    ({ params }) => ok(contentService.project(params.slug)),
    {
      params: t.Object({ slug: t.String({ pattern: "^[a-z0-9-]{1,64}$" }) }),
    },
  );
