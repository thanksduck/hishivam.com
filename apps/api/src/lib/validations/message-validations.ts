import { MESSAGE_LIMITS as M } from "@hishivam/config/app";
import { t } from "elysia";

/** One line with something in it: no line breaks, so a field can't fake another one in the Telegram message. */
const line = (max: number) =>
  t.String({ maxLength: max, pattern: "^[^\\r\\n]*\\S[^\\r\\n]*$" });

export const messageBody = t.Object({
  name: line(M.name),
  contact: line(M.contact),
  message: t.String({ minLength: M.text[0], maxLength: M.text[1] }),
  /** For AI agents: which one is writing. */
  agent: t.Optional(line(M.agent)),
  /** Hidden in the form, so only a spam bot fills it in. */
  website: t.Optional(t.String({ maxLength: 300 })),
});
export type MessageBody = typeof messageBody.static;
