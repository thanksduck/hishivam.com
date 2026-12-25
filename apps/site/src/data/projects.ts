import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { ImageMetadata } from "astro";
import { content, type Project } from "./content";

export type { CoverKind } from "@hishivam/api/types/content";
export type { Project } from "./content";

const screenshots = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/projects/*.{png,jpg,jpeg,webp}",
  { eager: true },
);

/** A project's `image` / `phone.image` is a file in src/assets/projects. */
export const screenshot = (file?: string | null) =>
  file ? screenshots[`../assets/projects/${file}`]?.default : undefined;

/** Projects in their sort order: edited in hishivam-api (see ./content.ts). */
export const projects = content.projects;
export const featured = projects.filter((p) => p.featured);
export const moreWork = projects.filter((p) => !p.featured);

/** "Founder" and "Solo build" roles make Shivam the author; on any other role it is a contribution. */
export const isAuthor = (p: Project) => /^(Founder|Solo)/.test(p.role);
export const credit = (p: Project) => {
  const { name } = content.profile;
  if (isAuthor(p)) return `Built by ${name}`;
  return p.role.startsWith("Backend")
    ? `Backend by ${name}`
    : `${name}, ${p.role.toLowerCase()}`;
};

/** The share card drawn by `bun run og`, or undefined for a project added since. */
export const ogCard = (slug: string) =>
  existsSync(resolve(process.cwd(), `public/og/${slug}.jpg`))
    ? `/og/${slug}.jpg`
    : undefined;
