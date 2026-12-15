import Elysia from "elysia";
import { adminController } from "./admin-controllers";
import { authController } from "./auth-controller";
import { publicController } from "./public-controller";

/** nginx forwards hishivam.com/api/* and admin.hishivam.com/api/* here unchanged
 * (hishivam.com answers 404 for /api/v1/auth and /api/v1/admin). */
export const mainController = new Elysia({
  name: "router",
  prefix: "/api/v1",
})
  .use(publicController)
  .use(authController)
  .use(adminController);
