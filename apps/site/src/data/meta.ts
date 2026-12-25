import type { Project } from "./content";
import { fromBased } from "./profile";
import { credit } from "./projects";

/** Meta descriptions: one per page, 150-160 characters. A blog post brings its own from the admin. */
export const pageMeta = {
  home: `Shivam Shukla is a product engineer ${fromBased}, building backends, web and mobile apps, and AI features end to end.`,
  about: `About Shivam Shukla, ${fromBased}: experience, skills, education, projects, and answers to common questions on hiring him.`,
  projects:
    "Projects by Shivam Shukla: SpentOwl, MyAstaLife, Khata Connect, Tubeforge and more. See what each product does, the stack behind it and his role in it.",
  blog: "Blog by Shivam Shukla: problems from building and running his own products and how he solved them, with the real code in Bun, Elysia, SQLite and Drizzle.",
};

const byProject: Record<string, string> = {
  spentowl:
    "SpentOwl is a personal finance app for expenses, budgets, bill splits and reports on Android, iPhone and web. Founded, designed and built by Shivam Shukla.",
  myastalife:
    "MyAstaLife is a wellness shopping app for Android, iOS and the web. Shivam Shukla built its backend: the typed API, database, payments and notifications.",
  "khata-connect":
    "Khata Connect is a digital ledger for money given and received, loans with interest and cash kept with others. Shivam Shukla is its backend developer.",
  tubeforge:
    "Tubeforge is an AI research agent that turns one keyword into weekly and monthly YouTube content plans. Shivam Shukla is the project's backend developer.",
  "one-alias":
    "One Alias Service is a privacy-first REST API for email aliases that forward mail without exposing your real inbox. Designed and built solo by Shivam Shukla.",
  "chatbot-platform":
    "Chatbot Platform hosts a separate AI chatbot for each product, with its own knowledge base and embeddable widget. Shivam Shukla is its backend developer.",
  wellvibe:
    "Wellvibe is the online store for a wellness range including AlphaWell, with online payments and customer accounts. Shivam Shukla is its backend developer.",
  nature4ever:
    "Nature4Ever is the main website and storefront for Nature4Ever Life Sciences' natural wellness products. Shivam Shukla is the site's backend developer.",
  "task-uncle":
    "Task Uncle is a task manager that keeps sending browser reminders for every pending task until you mark it done. Shivam Shukla is its backend developer.",
  "url-shortener":
    "URL Shortener turns long URLs into short, memorable links, with click analytics and custom domains. The service was designed and built solo by Shivam Shukla.",
  dtlcs:
    "Dynamic Traffic Control Light System adapts signal timings to real-time traffic density to cut waiting at busy junctions. Built solo by Shivam Shukla.",
  "simple-blog":
    "Simple Blog Website is a lightweight blogging platform that renders Markdown posts into clean, readable pages. Designed and built solo by Shivam Shukla.",
};

/** A project added in the admin since falls back to its name, summary and credit. */
export const projectMeta = (p: Project) =>
  byProject[p.slug] ??
  `${p.summary.startsWith(p.title) ? "" : `${p.title}: `}${p.summary} ${credit(p)}.`;
