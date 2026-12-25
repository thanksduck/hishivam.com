/**
 * Field limits for content writes. The API's TypeBox schemas (lib/validations) and the admin's Zod schemas
 * (apps/admin/src/_definitions) are both built from these, so the two can't drift apart.
 * `[max length]` for strings, `{ items, each }` for string lists.
 */
export const LIMITS = {
  profile: {
    name: 80,
    title: 120,
    siteName: 60,
    aliases: { items: 12, each: 80 },
    roles: { items: 12, each: 60 },
    location: 80,
    tagline: 200,
    summary: 600,
    email: 120,
    twitterHandle: 40,
    about: { items: 8, each: 1500 },
    approach: { items: 10, each: 600 },
    fact: 120,
    degree: 120,
    school: 160,
  },
  link: { label: 40, href: 300 },
  project: {
    title: 80,
    kicker: 140,
    summary: 400,
    description: { items: 8, each: 1500 },
    highlights: { items: 12, each: 300 },
    stack: { items: 24, each: 40 },
    role: 140,
    year: 20,
    accent: 60,
    image: 120,
    path: 120,
    links: 6,
    phoneAlt: 160,
    phoneCaption: 200,
    appCategory: 60,
  },
  experience: {
    company: 80,
    role: 100,
    place: 80,
    period: 40,
    points: { items: 10, each: 500 },
    tags: { items: 16, each: 40 },
  },
  post: {
    title: 110,
    description: 200,
    body: 100_000,
    tags: { items: 8, each: 30 },
  },
  skillGroup: { title: 60, cmd: 24, items: { items: 40, each: 40 } },
} as const;

/** `/projects/<slug>/` and `/blog/<slug>/`: lowercase words joined by hyphens. Same rule as the public route. */
export const SLUG_PATTERN = "^[a-z0-9]+(?:-[a-z0-9]+)*$";
export const SLUG_MAX = 64;
/** A skill group's fake shell command (`api`, `data-stores`). */
export const CMD_PATTERN = "^[a-z0-9][a-z0-9-]*$";
/** A file in the site's src/assets/projects. */
export const IMAGE_PATTERN = "^[\\w.-]+\\.(?:png|jpe?g|webp)$";
/** wa.me number: country code + number, digits only. */
export const WHATSAPP_PATTERN = "^[1-9]\\d{7,14}$";
