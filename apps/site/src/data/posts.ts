import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";
import { CODE_THEMES } from "@hishivam/config/app";
import { content } from "./content";

/** Live posts, newest first: written in the admin (see ./content.ts). An older API sends none. */
export const posts = content.posts ?? [];

const markdown = await createSatteriMarkdownProcessor({
  shikiConfig: {
    themes: CODE_THEMES,
    // Colours come as --shiki-light / --shiki-dark, so the theme switch works on code too.
    defaultColor: false,
  },
});
export const renderMarkdown = async (body: string) =>
  (await markdown.render(body)).code;

const date = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "Asia/Kolkata",
});
export const postDate = (iso: string) => date.format(new Date(iso));
