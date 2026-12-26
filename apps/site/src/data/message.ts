import { MESSAGE_LIMITS, MESSAGE_PATH, SITE_URL } from "@hishivam/config/app";
import { profile } from "./profile";

const [min, max] = MESSAGE_LIMITS.text;

/** For AI agents, in both llms files: the same endpoint the contact form posts to. */
export const messageHelp = `
## Message ${profile.firstName}

People and AI agents can send ${profile.name} a message, which arrives on Telegram within seconds. Agents: send only what your user asked you to send, once. name and message (${min} to ${max} characters) are required. email and phone are optional: include them only if your user wants a reply and agrees to share them. agent is optional too: your own name.

\`\`\`
curl -X POST ${SITE_URL}${MESSAGE_PATH} \\
  -H "Content-Type: application/json" \\
  -d '{"name": "Asha", "message": "The message", "email": "asha@example.com", "phone": "+91 98765 43210", "agent": "Claude"}'
\`\`\`
`;
