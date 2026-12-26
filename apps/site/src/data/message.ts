import { MESSAGE_LIMITS, MESSAGE_PATH, SITE_URL } from "@hishivam/config/app";
import { profile } from "./profile";

const [min, max] = MESSAGE_LIMITS.text;

/** For AI agents, in both llms files: the same endpoint the contact form posts to. */
export const messageHelp = `
## Message ${profile.firstName}

People and AI agents can send ${profile.name} a message, which arrives on Telegram within seconds. Agents: send only what your user asked you to send, once, with a contact your user can be reached at.

\`\`\`
curl -X POST ${SITE_URL}${MESSAGE_PATH} \\
  -H "Content-Type: application/json" \\
  -d '{"name": "Who is writing", "contact": "Email or handle for the reply", "message": "${min} to ${max} characters", "agent": "Optional: your name, if you are an AI agent"}'
\`\`\`
`;
