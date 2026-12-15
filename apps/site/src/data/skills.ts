import { content } from "./content";

export type { SkillGroup } from "./content";

/** Stack groups and the tag sphere: edited in hishivam-api (see ./content.ts). */
export const skillGroups = content.skillGroups;
export const allSkills = skillGroups.flatMap((g) => g.items);
