import Elysia from "elysia";
import { filesService } from "$/lib/services";
import { ok } from "$/lib/utils";
import {
  fileRenameBody,
  fileUploadBody,
  idParams,
  lockedUploadBody,
} from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

export const filesController = new Elysia({
  name: "admin_files_controller",
  prefix: "/files",
})
  .use(protectedAdmin)
  .get("/", () => ok(filesService.list()))
  .post(
    "/",
    async ({ body }) =>
      ok({ id: await filesService.add(body.file) }, "File added"),
    { body: fileUploadBody },
  )
  .post(
    "/locked",
    async ({ body }) =>
      ok({ id: await filesService.addLocked(body) }, "File locked and added"),
    { body: lockedUploadBody },
  )
  .get("/:id/content", ({ params }) => filesService.content(params.id), {
    params: idParams,
  })
  .put(
    "/:id",
    ({ params, body }) => {
      filesService.rename(params.id, body);
      return ok(null, "File renamed");
    },
    { params: idParams, body: fileRenameBody },
  )
  .delete(
    "/:id",
    async ({ params }) => {
      await filesService.remove(params.id);
      return ok(null, "File deleted");
    },
    { params: idParams },
  );
