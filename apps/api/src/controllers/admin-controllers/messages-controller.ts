import Elysia from "elysia";
import { messageService } from "$/lib/services";
import { ok } from "$/lib/utils";
import { messageParams, messageReadBody } from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

/** What people and AI agents sent through POST /public/messages. */
export const messagesController = new Elysia({
  name: "admin_messages_controller",
  prefix: "/messages",
})
  .use(protectedAdmin)
  .get("/", () => ok(messageService.list()))
  .put(
    "/:id/read",
    ({ params, body }) => {
      messageService.setRead(params.id, body.read);
      return ok(null, body.read ? "Marked as read" : "Marked as unread");
    },
    { params: messageParams, body: messageReadBody },
  )
  .delete(
    "/:id",
    ({ params }) => {
      messageService.remove(params.id);
      return ok(null, "Message deleted");
    },
    { params: messageParams },
  );
