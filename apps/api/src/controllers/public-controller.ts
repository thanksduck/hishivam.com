import Elysia, { t } from "elysia";
import { contentService, messageService, requestMeta } from "$/lib/services";
import { ok } from "$/lib/utils";
import { messageBody } from "$/lib/validations";

/** Content for the site build, agents and anyone else (read-only, from memory), and messages to Shivam. */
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
  )
  /** The site's form and AI agents. Goes to Shivam's Telegram through hishivam-bot. */
  .post(
    "/messages",
    ({ body, request }) => {
      messageService.receive(body, requestMeta(request).ip);
      return ok(
        null,
        body.email || body.phone
          ? "Message sent. Shivam can reply to the contact you gave."
          : "Message sent. No email or phone was given, so Shivam can't reply.",
      );
    },
    { body: messageBody },
  );
