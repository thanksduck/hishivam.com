import { MESSAGE_LIMITS as M, PHONE_PATTERN } from "@hishivam/config/app";
import { t } from "elysia";

/** One line with something in it: no line breaks, so a field can't fake another one in the Telegram message. */
const line = (max: number) =>
  t.String({ maxLength: max, pattern: "^[^\\r\\n]*\\S[^\\r\\n]*$" });

export const messageBody = t.Object({
  name: line(M.name),
  /** How to reply, both optional; the form sends an empty string. */
  email: t.Optional(
    t.String({ maxLength: M.email, pattern: "^(?:[^\\s@]+@[^\\s@]+)?$" }),
  ),
  phone: t.Optional(t.String({ pattern: `^(?:${PHONE_PATTERN})?$` })),
  message: t.String({ minLength: M.text[0], maxLength: M.text[1] }),
  /** For AI agents: which one is writing. */
  agent: t.Optional(line(M.agent)),
  /** Hidden in the form, so only a spam bot fills it in. */
  website: t.Optional(t.String({ maxLength: 300 })),
});
export const messageParams = t.Object({ id: t.String({ format: "uuid" }) });
export const messageReadBody = t.Object({ read: t.Boolean() });
export type MessageBody = typeof messageBody.static;
