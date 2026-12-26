import { SITE_DOMAIN } from "@hishivam/config/app";
import { experience } from "./experience";
import { fromBased, profile } from "./profile";
import { projects } from "./projects";
import { allSkills } from "./skills";

type Faq = { q: string; a: string };

const { name } = profile;
const list = new Intl.ListFormat("en", { type: "conjunction" });
const spentowl = projects.find((p) => p.slug === "spentowl");
const jobs = experience
  .filter((r) => r.current)
  .map((r) =>
    r.company === "Freelance"
      ? "on freelance projects"
      : `as ${r.role} at ${r.company}`,
  );

/** Plain-sentence answers for /about/, its FAQPage JSON-LD and the llms files. Each must stand on its own. */
export const faqs: Faq[] = [
  {
    q: `Who is ${name}?`,
    a: `${name} is a product engineer (backend & AI) ${fromBased}, who designs, builds and runs whole products: typed Bun + Elysia backends, web apps, iPhone and Android apps, and AI features.`,
  },
  ...(spentowl
    ? [
        {
          q: "What is SpentOwl, and who built it?",
          a: `SpentOwl is a personal finance app for Android, iPhone and the web, designed, built and run by ${name}. It covers expenses, budgets, bill splits with friends and reports. The web app is at spentowl.com.`,
        },
      ]
    : []),
  ...(jobs.length
    ? [
        {
          q: `Where does ${name} work?`,
          a: `${name} currently works ${list.format(jobs)}.`,
        },
      ]
    : []),
  {
    q: `What technologies does ${name} use?`,
    a: `${name} works with ${list.format([...new Set(allSkills)].slice(0, 12))}, among others.`,
  },
  {
    q: `Is ${name} the same person as sivm99?`,
    a: `Yes. ${name} is @sivm99 on X and sivm99 on GitHub, and hishivam.com is the official website.`,
  },
  {
    q: `How do I hire or contact ${name}?`,
    a: `Email ${profile.email}, send a message with the form at ${SITE_DOMAIN}/#contact, or send a DM to ${profile.twitter.handle} on X.${
      profile.facts.openToWork ? ` ${name} is available for new projects.` : ""
    }`,
  },
];
