import Elysia from "elysia";
import { buildsController } from "./builds-controller";
import { contentController } from "./content-controller";
import { postsController } from "./posts-controller";
import { sessionsController } from "./sessions-controller";

/** Everything under /api/v1/admin needs an admin session (protectedAdmin in each controller). */
export const adminController = new Elysia({
  name: "admin_controller",
  prefix: "/admin",
})
  .use(contentController)
  .use(postsController)
  .use(buildsController)
  .use(sessionsController);
