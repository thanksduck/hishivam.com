import type { Project } from "./content";
import { fromBased, hometown, place, profile } from "./profile";
import { credit } from "./projects";

/**
 * Meta descriptions: one per page, 150-160 characters, also used for og:description and twitter:description.
 * A project uses its admin Summary, a blog post its admin Description; `bun run seo:check` after a build
 * fails on a duplicate.
 */
export const pageMeta = {
  home: `Shivam Shukla is a product engineer ${fromBased}, building backends, web and mobile apps, and AI features end to end.`,
  about: `About ${profile.name}, product engineer (backend & AI) from ${hometown}, based in ${place.city}. Builder of SpentOwl; typed Bun + Elysia APIs, apps and AI features.`,
  projects:
    "Projects by Shivam Shukla: SpentOwl, MyAstaLife, Khata Connect, Tubeforge and more. See what each product does, the stack behind it and his role in it.",
  blog: "Blog by Shivam Shukla: problems from building and running his own products and how he solved them, with the real code in Bun, Elysia, SQLite and Drizzle.",
};

const MAX = 160;

/** Cut at a word boundary so a long text ends cleanly within `MAX`. */
const clip = (s: string) => {
  if (s.length <= MAX) return s;
  const cut = s.slice(0, MAX - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.–-]+$/, "")}…`;
};

/**
 * A project's meta description is its admin Summary. A short one gets the credit ("Built by Shivam Shukla.")
 * when it fits, a long one is cut at a word.
 */
export const projectMeta = (p: Project) => {
  const summary = p.summary.trim();
  const credited = `${/[.!?]$/.test(summary) ? summary : `${summary}.`} ${credit(p)}.`;
  return clip(
    summary.length < 150 && credited.length <= MAX ? credited : summary,
  );
};
