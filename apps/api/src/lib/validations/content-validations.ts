import { t } from "elysia";
import { contentStatuses, coverKinds } from "$/types/content";
import {
  CMD_PATTERN,
  IMAGE_PATTERN,
  LIMITS,
  SLUG_MAX,
  SLUG_PATTERN,
  WHATSAPP_PATTERN,
} from "$/types/limits";

// Built from types/limits.ts; the admin's Zod schemas use the same numbers.

/** A required one-line string: trimmed by the admin, never blank. */
const str = (max: number) => t.String({ minLength: 1, maxLength: max });
const optStr = (max: number) => t.Union([str(max), t.Null()]);
const list = ({ items, each }: { items: number; each: number }) =>
  t.Array(str(each), { maxItems: items });
const url = (max: number) =>
  t.String({ maxLength: max, pattern: "^https?://[^\\s]+$" });

const P = LIMITS.profile;
export const profileBody = t.Object({
  name: str(P.name),
  firstName: str(P.name),
  lastName: str(P.name),
  title: str(P.title),
  siteName: str(P.siteName),
  aliases: list(P.aliases),
  roles: t.Array(str(P.roles.each), { minItems: 1, maxItems: P.roles.items }),
  location: str(P.location),
  tagline: str(P.tagline),
  summary: str(P.summary),
  email: t.String({ format: "email", maxLength: P.email }),
  whatsapp: t.String({ pattern: WHATSAPP_PATTERN }),
  twitter: t.Object({
    handle: str(P.twitterHandle),
    href: url(LIMITS.link.href),
  }),
  about: t.Array(str(P.about.each), { minItems: 1, maxItems: P.about.items }),
  approach: list(P.approach),
  facts: t.Object({
    location: str(P.fact),
    education: str(P.fact),
    specialization: str(P.fact),
    website: str(P.fact),
    openToWork: t.Boolean(),
  }),
  education: t.Object({ degree: str(P.degree), school: str(P.school) }),
});
export type ProfileBody = typeof profileBody.static;

export const linkBody = t.Object({
  label: str(LIMITS.link.label),
  href: url(LIMITS.link.href),
});
export type LinkBody = typeof linkBody.static;

const R = LIMITS.project;
export const slugField = t.String({
  minLength: 1,
  maxLength: SLUG_MAX,
  pattern: SLUG_PATTERN,
});
const projectFields = {
  title: str(R.title),
  kicker: str(R.kicker),
  summary: str(R.summary),
  description: t.Array(str(R.description.each), {
    minItems: 1,
    maxItems: R.description.items,
  }),
  highlights: list(R.highlights),
  stack: list(R.stack),
  role: str(R.role),
  year: optStr(R.year),
  accent: str(R.accent),
  image: t.Union([
    t.String({ maxLength: R.image, pattern: IMAGE_PATTERN }),
    t.Null(),
  ]),
  cover: t.Union([t.UnionEnum(coverKinds), t.Null()]),
  path: optStr(R.path),
  links: t.Array(linkBody, { maxItems: R.links }),
  phone: t.Union([
    t.Object({
      image: t.String({ maxLength: R.image, pattern: IMAGE_PATTERN }),
      alt: str(R.phoneAlt),
      caption: str(R.phoneCaption),
    }),
    t.Null(),
  ]),
  appCategory: optStr(R.appCategory),
  featured: t.Boolean(),
};
/** The slug is set once: renaming would change a public URL (it needs a 301 in nginx). */
export const projectCreateBody = t.Object({
  slug: slugField,
  ...projectFields,
});
export const projectUpdateBody = t.Object(projectFields);
export type ProjectCreateBody = typeof projectCreateBody.static;
export type ProjectUpdateBody = typeof projectUpdateBody.static;
export const projectStatusBody = t.Object({
  status: t.UnionEnum(contentStatuses),
});

const B = LIMITS.post;
const postFields = {
  title: str(B.title),
  description: str(B.description),
  body: str(B.body),
  tags: list(B.tags),
  projectSlug: t.Union([slugField, t.Null()]),
};
export const postCreateBody = t.Object({ slug: slugField, ...postFields });
export const postUpdateBody = t.Object(postFields);
export type PostCreateBody = typeof postCreateBody.static;
export type PostUpdateBody = typeof postUpdateBody.static;
/** Publishing with a future `publishAt` schedules the post; without one it goes live now. */
export const postStatusBody = t.Object({
  status: t.UnionEnum(contentStatuses),
  publishAt: t.Optional(t.String({ format: "date-time" })),
});
export type PostStatusBody = typeof postStatusBody.static;
export const postPreviewBody = t.Object({
  body: t.String({ maxLength: B.body }),
});

const E = LIMITS.experience;
export const experienceBody = t.Object({
  company: str(E.company),
  role: str(E.role),
  place: str(E.place),
  period: str(E.period),
  current: t.Boolean(),
  points: list(E.points),
  tags: list(E.tags),
});
export type ExperienceBody = typeof experienceBody.static;

const S = LIMITS.skillGroup;
export const skillGroupBody = t.Object({
  title: str(S.title),
  cmd: t.String({ minLength: 1, maxLength: S.cmd, pattern: CMD_PATTERN }),
  items: t.Array(str(S.items.each), { minItems: 1, maxItems: S.items.items }),
});
export type SkillGroupBody = typeof skillGroupBody.static;

export const idParams = t.Object({ id: t.Numeric({ minimum: 1 }) });
export const slugParams = t.Object({ slug: slugField });
/** The full new order: every id of the list, each once. */
export const idOrderBody = t.Object({
  ids: t.Array(t.Integer({ minimum: 1 }), { maxItems: 200 }),
});
export const slugOrderBody = t.Object({
  slugs: t.Array(slugField, { maxItems: 200 }),
});

const G = LIMITS.gallery;
/** Multipart: the photo as picked, and the square JPEG the admin draws from it for the website. */
export const galleryUploadBody = t.Object({
  file: t.File({ maxSize: G.file }),
  web: t.File({ maxSize: G.web }),
  width: t.Numeric({ minimum: 1, maximum: 30_000, multipleOf: 1 }),
  height: t.Numeric({ minimum: 1, maximum: 30_000, multipleOf: 1 }),
});
export type GalleryUploadBody = typeof galleryUploadBody.static;
export const galleryFileParams = t.Object({
  id: t.Numeric({ minimum: 1 }),
  kind: t.UnionEnum(["original", "web"]),
});
export const galleryFileQuery = t.Object({
  download: t.Optional(t.Literal("1")),
});
