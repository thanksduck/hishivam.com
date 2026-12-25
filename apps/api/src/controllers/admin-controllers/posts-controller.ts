import Elysia from "elysia";
import { contentAdminService } from "$/lib/services";
import { ok } from "$/lib/utils";
import {
  postCreateBody,
  postPreviewBody,
  postStatusBody,
  postUpdateBody,
  slugParams,
} from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

/** Blog posts. The list comes with `GET /admin/content`. */
export const postsController = new Elysia({
  name: "admin_posts_controller",
  prefix: "/posts",
})
  .use(protectedAdmin)
  .post(
    "/",
    async ({ body }) => {
      await contentAdminService.createPost(body);
      return ok({ slug: body.slug }, "Draft created");
    },
    { body: postCreateBody },
  )
  /** Markdown → HTML for the editor. Code colours are added by the site's build and by the admin (lib/highlight.ts). */
  .post("/preview", ({ body }) => ok(Bun.markdown.html(body.body)), {
    body: postPreviewBody,
  })
  .put(
    "/:slug",
    async ({ params, body }) => {
      await contentAdminService.updatePost(params.slug, body);
      return ok(null, "Post saved");
    },
    { params: slugParams, body: postUpdateBody },
  )
  .patch(
    "/:slug/status",
    async ({ params, body }) => {
      const p = await contentAdminService.setPostStatus(params.slug, body);
      const scheduled =
        p.status === "published" && p.publishAt && p.publishAt > new Date();
      return ok(null, scheduled ? "Post scheduled" : `Post ${p.status}`);
    },
    { params: slugParams, body: postStatusBody },
  )
  .delete(
    "/:slug",
    async ({ params }) => {
      await contentAdminService.removePost(params.slug);
      return ok(null, "Post deleted");
    },
    { params: slugParams },
  );
