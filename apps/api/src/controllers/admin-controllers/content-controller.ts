import { readdir } from "node:fs/promises";
import { join } from "node:path";
import Elysia from "elysia";
import { SITE_SRC } from "$/env";
import { contentAdminService, contentService } from "$/lib/services";
import { ok } from "$/lib/utils";
import {
  experienceBody,
  idOrderBody,
  idParams,
  linkBody,
  profileBody,
  projectCreateBody,
  projectStatusBody,
  projectUpdateBody,
  skillGroupBody,
  slugOrderBody,
  slugParams,
} from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

const IMAGES = /\.(?:png|jpe?g|webp)$/i;

/** Content CRUD. Reads come from memory; every write is SQLite → reload → queued site build. */
export const contentController = new Elysia({
  name: "admin_content_controller",
})
  .use(protectedAdmin)
  /** Everything at once (it is small): drafts and archived projects included. */
  .get("/content", () => ok(contentService.admin()))
  /** Screenshots the site can use for `image` / `phone.image` (files in its src/assets/projects). */
  .get("/media", async () => {
    const dir = join(SITE_SRC, "src/assets/projects");
    const files = await readdir(dir).catch(() => [] as string[]);
    return ok(files.filter((f) => IMAGES.test(f)).sort());
  })

  .put(
    "/profile",
    async ({ body }) => {
      await contentAdminService.updateProfile(body);
      return ok(null, "Profile saved");
    },
    { body: profileBody },
  )

  .post(
    "/links",
    async ({ body }) => {
      const id = await contentAdminService.createLink(body);
      return ok({ id }, "Link added");
    },
    { body: linkBody },
  )
  .put(
    "/links/order",
    async ({ body }) => {
      await contentAdminService.reorderLinks(body.ids);
      return ok(null, "Order saved");
    },
    { body: idOrderBody },
  )
  .put(
    "/links/:id",
    async ({ params, body }) => {
      await contentAdminService.updateLink(params.id, body);
      return ok(null, "Link saved");
    },
    { params: idParams, body: linkBody },
  )
  .delete(
    "/links/:id",
    async ({ params }) => {
      await contentAdminService.removeLink(params.id);
      return ok(null, "Link removed");
    },
    { params: idParams },
  )

  .get(
    "/projects/:slug",
    ({ params }) => ok(contentAdminService.project(params.slug)),
    { params: slugParams },
  )
  .post(
    "/projects",
    async ({ body }) => {
      await contentAdminService.createProject(body);
      return ok({ slug: body.slug }, "Draft created");
    },
    { body: projectCreateBody },
  )
  .put(
    "/projects/order",
    async ({ body }) => {
      await contentAdminService.reorderProjects(body.slugs);
      return ok(null, "Order saved");
    },
    { body: slugOrderBody },
  )
  .put(
    "/projects/:slug",
    async ({ params, body }) => {
      await contentAdminService.updateProject(params.slug, body);
      return ok(null, "Project saved");
    },
    { params: slugParams, body: projectUpdateBody },
  )
  .patch(
    "/projects/:slug/status",
    async ({ params, body }) => {
      await contentAdminService.setProjectStatus(params.slug, body.status);
      return ok(null, `Project ${body.status}`);
    },
    { params: slugParams, body: projectStatusBody },
  )
  .delete(
    "/projects/:slug",
    async ({ params }) => {
      await contentAdminService.removeProject(params.slug);
      return ok(null, "Project deleted");
    },
    { params: slugParams },
  )

  .post(
    "/experience",
    async ({ body }) => {
      const id = await contentAdminService.createExperience(body);
      return ok({ id }, "Role added");
    },
    { body: experienceBody },
  )
  .put(
    "/experience/order",
    async ({ body }) => {
      await contentAdminService.reorderExperience(body.ids);
      return ok(null, "Order saved");
    },
    { body: idOrderBody },
  )
  .put(
    "/experience/:id",
    async ({ params, body }) => {
      await contentAdminService.updateExperience(params.id, body);
      return ok(null, "Role saved");
    },
    { params: idParams, body: experienceBody },
  )
  .delete(
    "/experience/:id",
    async ({ params }) => {
      await contentAdminService.removeExperience(params.id);
      return ok(null, "Role removed");
    },
    { params: idParams },
  )

  .post(
    "/skills",
    async ({ body }) => {
      const id = await contentAdminService.createSkillGroup(body);
      return ok({ id }, "Skill group added");
    },
    { body: skillGroupBody },
  )
  .put(
    "/skills/order",
    async ({ body }) => {
      await contentAdminService.reorderSkillGroups(body.ids);
      return ok(null, "Order saved");
    },
    { body: idOrderBody },
  )
  .put(
    "/skills/:id",
    async ({ params, body }) => {
      await contentAdminService.updateSkillGroup(params.id, body);
      return ok(null, "Skill group saved");
    },
    { params: idParams, body: skillGroupBody },
  )
  .delete(
    "/skills/:id",
    async ({ params }) => {
      await contentAdminService.removeSkillGroup(params.id);
      return ok(null, "Skill group removed");
    },
    { params: idParams },
  );
