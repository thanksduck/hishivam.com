import Elysia from "elysia";
import { builder } from "$/lib/builder";
import { galleryService } from "$/lib/services";
import { ok } from "$/lib/utils";
import {
  galleryFileParams,
  galleryFileQuery,
  galleryUploadBody,
  idParams,
} from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

/** Photos: originals stay behind the session; only the picked photo's square copy goes public, with a build. */
export const galleryController = new Elysia({
  name: "admin_gallery_controller",
  prefix: "/gallery",
})
  .use(protectedAdmin)
  .get("/", () => ok(galleryService.list()))
  .post(
    "/",
    async ({ body }) =>
      ok({ id: await galleryService.add(body) }, "Photo added"),
    { body: galleryUploadBody },
  )
  .get(
    "/:id/file/:kind",
    ({ params, query }) =>
      galleryService.file(params.id, params.kind, query.download === "1"),
    { params: galleryFileParams, query: galleryFileQuery },
  )
  .put(
    "/:id/site",
    async ({ params }) => {
      if (await galleryService.useOnSite(params.id))
        builder.queue("photo changed");
      return ok(null, "Website photo changed");
    },
    { params: idParams },
  )
  .delete(
    "/:id",
    async ({ params }) => {
      await galleryService.remove(params.id);
      return ok(null, "Photo deleted");
    },
    { params: idParams },
  );
