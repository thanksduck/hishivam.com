import { PHOTO_PATH, PHOTO_SIZE } from "@hishivam/config/app";
import { content } from "./content";

/** Name, roles, bio, facts, socials: edited in hishivam-api (see ./content.ts). */
export const profile = content.profile;

/** "City, Region · Country" from the profile: the one source for every location on the site. */
const [area = "", country = ""] = profile.location.split(" · ");
const [city = "", region = ""] = area.split(", ");
export const place = { city, region, country };

/** Hometown; the profile's location is the current base. */
export const hometown = "Phagwara";
/** The one wording for location, everywhere on the site. */
export const fromBased = `from ${hometown}, based in ${city}, ${region}, ${country}`;
/** The headshot: one fixed URL for the page and JSON-LD; the admin's gallery can replace the file. */
export const photo = { src: PHOTO_PATH, size: PHOTO_SIZE };

/** facts.json on the home page, with that wording. */
export const facts = { ...profile.facts, location: fromBased };
/** The hero's small stat cell: short enough for one line on a phone. */
export const hero = {
  label: "from → based in",
  value: `${hometown} → ${city}`,
};
