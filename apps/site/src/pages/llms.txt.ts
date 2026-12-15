import type { APIRoute } from "astro";
import { experience } from "@/data/experience";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillGroups } from "@/data/skills";

// https://llmstxt.org: a plain-Markdown map of the site for AI agents and answer engines.
export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).toString();
  const links = (p: (typeof projects)[number]) =>
    p.links.map((l) => `[${l.label}](${l.href})`).join(" · ");

  const body = `# ${profile.name} (${profile.siteName})

> ${profile.name} is a product engineer (backend & AI) based in ${profile.location.replace(" · ", ", ")}. ${profile.summary}

${profile.about.join("\n\n")}

- Website: ${url("/")}
- Email: ${profile.email}
- Profiles: ${profile.socials.map((s) => `[${s.label}](${s.href})`).join(", ")}
- Education: ${profile.education.degree}, ${profile.education.school}

## Projects

${projects
  .map(
    (p) =>
      `- [${p.title}](${url(`/projects/${p.slug}/`)}): ${p.summary} Role: ${p.role}. Stack: ${p.stack.join(", ")}.${
        p.links.length ? ` Links: ${links(p)}` : ""
      }`,
  )
  .join("\n")}

## Experience

${experience
  .map((r) => `- ${r.role}, ${r.company} (${r.place}, ${r.period})`)
  .join("\n")}

## Skills

${skillGroups.map((g) => `- ${g.title}: ${g.items.join(", ")}`).join("\n")}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
