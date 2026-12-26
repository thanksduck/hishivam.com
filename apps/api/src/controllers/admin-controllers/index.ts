import Elysia from "elysia";
import { buildsController } from "./builds-controller";
import { contentController } from "./content-controller";
import { filesController } from "./files-controller";
import { galleryController } from "./gallery-controller";
import { messagesController } from "./messages-controller";
import { postsController } from "./posts-controller";
import { sessionsController } from "./sessions-controller";
import { vaultController } from "./vault-controller";

/** Everything under /api/v1/admin needs an admin session (protectedAdmin in each controller). */
export const adminController = new Elysia({
  name: "admin_controller",
  prefix: "/admin",
})
  .use(contentController)
  .use(postsController)
  .use(galleryController)
  .use(filesController)
  .use(vaultController)
  .use(messagesController)
  .use(buildsController)
  .use(sessionsController);
