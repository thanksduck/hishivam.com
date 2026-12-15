import Elysia from "elysia";
import { publicController } from "./public-controller";

/** nginx forwards hishivam.com/api/* (and later admin.hishivam.com/api/*) here unchanged. */
export const mainController = new Elysia({
  name: "router",
  prefix: "/api/v1",
}).use(publicController);
