/** Names, domains and ports shared by apps/site, apps/api and apps/admin. */
export const BRAND = "Hi Shivam";

export const SITE_DOMAIN = "hishivam.com";
export const ADMIN_DOMAIN = `admin.${SITE_DOMAIN}`;
export const SITE_URL = `https://${SITE_DOMAIN}`;
export const ADMIN_URL = `https://${ADMIN_DOMAIN}`;

/** The Telegram bot (hishivam-bot) that admin sign-in goes through: t.me/<bot>?start=login_<nonce>. */
export const TELEGRAM_BOT = "hishivambot";

/** Where the contact form and AI agents send a message (POST); hishivam-bot delivers it on Telegram. */
export const MESSAGE_PATH = "/api/v1/public/messages";
/** Characters per field (`[min, max]` for the text). Here, not in the API: the server's site build has no API source. */
export const MESSAGE_LIMITS = {
  name: 80,
  email: 120,
  agent: 60,
  text: [10, 2000],
} as const;
/** A phone number as people write it. Also the form's `pattern`, so punctuation is escaped for its `v` flag. */
export const PHONE_PATTERN = "[+\\(\\d][\\d \\(\\)\\.\\-]{4,29}";

/** Local dev ports; nginx proxies /api to API_PORT in production. */
export const PORTS = { site: 4322, api: 4380, admin: 4369 } as const;

/** IndexNow key; the site serves it as /<key>.txt (apps/site/public). Pinged after every site build. */
export const INDEXNOW_KEY = "0db4a62bf776d533333b06c3591ecb45";

/** Shiki themes for code in blog posts: the site's build and the admin's preview use the same pair. */
export const CODE_THEMES = {
  light: "github-light-default",
  dark: "github-dark-default",
} as const;

/** The headshot's fixed public URL (about page, JSON-LD `Person.image`). apps/site/public has the default;
 * the photo picked in the admin's gallery replaces it in every build. Always PHOTO_SIZE square. */
export const PHOTO_PATH = "/shivam-shukla.jpg";
export const PHOTO_SIZE = 800;
