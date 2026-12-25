import { content } from "./content";

/** Name, roles, bio, facts, socials: edited in hishivam-api (see ./content.ts). */
export const profile = content.profile;

/** "City, Region · Country" from the profile: the one source for every location on the site. */
const [area = "", country = ""] = profile.location.split(" · ");
const [city = "", region = ""] = area.split(", ");
export const place = { city, region, country };
