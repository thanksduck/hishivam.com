/** Shapes stored in JSON columns and served in the snapshot. The site imports these. */

export type Link = { label: string; href: string };

export const coverKinds = ["mail", "link", "traffic", "blog", "api"] as const;
/** Animated SVG covers for projects without a screenshot. */
export type CoverKind = (typeof coverKinds)[number];

export type PhoneShot = { image: string; alt: string; caption: string };

export type Education = { degree: string; school: string };

export type Facts = {
  location: string;
  education: string;
  specialization: string;
  website: string;
  openToWork: boolean;
};

export const contentStatuses = ["draft", "published", "archived"] as const;
export type ContentStatus = (typeof contentStatuses)[number];
