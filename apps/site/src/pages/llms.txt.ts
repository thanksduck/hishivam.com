import type { APIRoute } from "astro";
import { experience } from "@/data/experience";
import { faqs } from "@/data/faq";
import { messageHelp } from "@/data/message";
import { posts } from "@/data/posts";
import { fromBased, profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillGroups } from "@/data/skills";

// https://llmstxt.org: a plain-Markdown map of the site for AI agents and answer engines.
export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).toString();
  const links = (p: (typeof projects)[number]) =>
    p.links.map((l) => `[${l.label}](${l.href})`).join(" · ");

  const body = `# ${profile.name} (${profile.siteName})

> ${profile.name} is a product engineer (backend & AI) ${fromBased}. ${profile.summary}

${profile.about.join("\n\n")}

- Website: ${url("/")}
- About and FAQ: ${url("/about/")}
- Full version of this file: ${url("/llms-full.txt")}
- Email: ${profile.email}
- Profiles: ${profile.socials.map((s) => `[${s.label}](${s.href})`).join(", ")}
- Education: ${profile.education.degree}, ${profile.education.school}
${messageHelp}
## Projects

${projects
  .map(
    (p) =>
      `- [${p.title}](${url(`/projects/${p.slug}/`)}): ${p.summary} Role: ${p.role}. Stack: ${p.stack.join(", ")}.${
        p.links.length ? ` Links: ${links(p)}` : ""
      }`,
  )
  .join("\n")}

${
  posts.length
    ? `## Blog\n\n${posts
        .map(
          (p) => `- [${p.title}](${url(`/blog/${p.slug}/`)}): ${p.description}`,
        )
        .join("\n")}\n\n`
    : ""
}## Experience

${experience
  .map((r) => `- ${r.role}, ${r.company} (${r.place}, ${r.period})`)
  .join("\n")}

## Questions

${faqs.map((f) => `- ${f.q} ${f.a}`).join("\n")}

## Skills

${skillGroups.map((g) => `- ${g.title}: ${g.items.join(", ")}`).join("\n")}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
