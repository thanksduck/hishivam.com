import { contentStatuses, coverKinds } from "@hishivam/api/types/content";
import {
  CMD_PATTERN,
  IMAGE_PATTERN,
  LIMITS,
  SLUG_MAX,
  SLUG_PATTERN,
  WHATSAPP_PATTERN,
} from "@hishivam/api/types/limits";
import { z } from "zod";
import { zList, zOptStr, zPattern, zStr, zUrl } from "./fields.z";

const P = LIMITS.profile;
const R = LIMITS.project;
const E = LIMITS.experience;
const S = LIMITS.skillGroup;
const B = LIMITS.post;

export const zLink = z.object({
  label: zStr(LIMITS.link.label, "A label"),
  href: zUrl(LIMITS.link.href),
});
export type LinkValues = z.infer<typeof zLink>;

export const profileFields = {
  name: zStr(P.name, "The name"),
  firstName: zStr(P.name, "The first name"),
  lastName: zStr(P.name, "The last name"),
  title: zStr(P.title, "The title"),
  siteName: zStr(P.siteName, "The site name"),
  aliases: zList(P.aliases),
  roles: zList(P.roles, 1, "role"),
  location: zStr(P.location, "The location"),
  tagline: zStr(P.tagline, "The tagline"),
  summary: zStr(P.summary, "The summary"),
  email: z.email("A valid email address.").max(P.email),
  whatsapp: zPattern(
    WHATSAPP_PATTERN,
    "Country code + number, digits only (e.g. 919876543210).",
  ),
  twitterHandle: zStr(P.twitterHandle, "The handle"),
  twitterHref: zUrl(LIMITS.link.href),
  about: zList(P.about, 1, "paragraph"),
  approach: zList(P.approach),
  fact: zStr(P.fact),
  degree: zStr(P.degree, "The degree"),
  school: zStr(P.school, "The school"),
};

export const zProfile = z.object({
  name: profileFields.name,
  firstName: profileFields.firstName,
  lastName: profileFields.lastName,
  title: profileFields.title,
  siteName: profileFields.siteName,
  aliases: profileFields.aliases,
  roles: profileFields.roles,
  location: profileFields.location,
  tagline: profileFields.tagline,
  summary: profileFields.summary,
  email: profileFields.email,
  whatsapp: profileFields.whatsapp,
  twitter: z.object({
    handle: profileFields.twitterHandle,
    href: profileFields.twitterHref,
  }),
  about: profileFields.about,
  approach: profileFields.approach,
  facts: z.object({
    location: profileFields.fact,
    education: profileFields.fact,
    specialization: profileFields.fact,
    website: profileFields.fact,
    openToWork: z.boolean(),
  }),
  education: z.object({
    degree: profileFields.degree,
    school: profileFields.school,
  }),
});
export type ProfileValues = z.infer<typeof zProfile>;

export const zSlug = zPattern(
  SLUG_PATTERN,
  "Lowercase letters, digits and single hyphens (e.g. my-app).",
  SLUG_MAX,
);
const zImage = (label: string) =>
  z.union([
    z.literal(""),
    zPattern(IMAGE_PATTERN, `${label}: pick a file from the list.`, R.image),
  ]);

/** Form values: optional text fields are "" (null in the payload). */
export const projectFields = {
  slug: zSlug,
  title: zStr(R.title, "The title"),
  kicker: zStr(R.kicker, "The kicker"),
  summary: zStr(R.summary, "The summary"),
  description: zList(R.description, 1, "paragraph"),
  highlights: zList(R.highlights),
  stack: zList(R.stack),
  role: zStr(R.role, "The role"),
  year: zOptStr(R.year),
  accent: zStr(R.accent, "The accent"),
  image: zImage("Screenshot"),
  cover: z.enum(["", ...coverKinds]),
  path: zOptStr(R.path),
  links: z.array(zLink).max(R.links, `At most ${R.links} links.`),
  phoneImage: zImage("Phone screenshot"),
  phoneAlt: zOptStr(R.phoneAlt),
  phoneCaption: zOptStr(R.phoneCaption),
  appCategory: zOptStr(R.appCategory),
  featured: z.boolean(),
};

export const zProjectValues = z.object(projectFields);
export type ProjectValues = z.infer<typeof zProjectValues>;
export const zStatus = z.enum(contentStatuses);

/** `projectSlug` is "" for no project (null in the payload). */
export const postFields = {
  slug: zSlug,
  title: zStr(B.title, "The title"),
  description: zStr(B.description, "The description"),
  body: zStr(B.body, "The post"),
  tags: zList(B.tags),
  projectSlug: z.union([z.literal(""), zSlug]),
};
export const zPostValues = z.object(postFields);
export type PostValues = z.infer<typeof zPostValues>;

/** The value of <input type="datetime-local">, in the browser's time zone. */
export const zFutureDateTime = z
  .string()
  .min(1, "Pick a date and time.")
  .refine((v) => new Date(v).getTime() > Date.now(), "Pick a time to come.");

export const experienceFields = {
  company: zStr(E.company, "The company"),
  role: zStr(E.role, "The role"),
  place: zStr(E.place, "The place"),
  period: zStr(E.period, "The period"),
  current: z.boolean(),
  points: zList(E.points),
  tags: zList(E.tags),
};
export const zExperience = z.object(experienceFields);
export type ExperienceValues = z.infer<typeof zExperience>;

export const skillFields = {
  title: zStr(S.title, "The title"),
  cmd: zPattern(
    CMD_PATTERN,
    "Lowercase letters, digits and hyphens (it's shown as a shell command).",
    S.cmd,
  ),
  items: zList(S.items, 1, "skill"),
};
export const zSkillGroup = z.object(skillFields);
export type SkillGroupValues = z.infer<typeof zSkillGroup>;
