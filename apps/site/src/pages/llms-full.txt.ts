import type { APIRoute } from "astro";
import { experience } from "@/data/experience";
import { faqs } from "@/data/faq";
import { messageHelp } from "@/data/message";
import { posts } from "@/data/posts";
import { profile } from "@/data/profile";
import { credit, projects } from "@/data/projects";

const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

// The long form of /llms.txt: every case study, role, answer and post in one Markdown file.
export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).toString();

  const body = `# ${profile.name} (${profile.siteName}): full profile

> ${faqs[0].a}

${profile.about.join("\n\n")}

- Website: ${url("/")}
- Email: ${profile.email}
- Profiles: ${profile.socials.map((s) => `[${s.label}](${s.href})`).join(", ")}
${messageHelp}
# Questions

${faqs.map((f) => `## ${f.q}\n\n${f.a}`).join("\n\n")}

# Projects

${projects
  .map(
    (p) => `## ${p.title}

${credit(p)}. Role: ${p.role}.${p.year ? ` Year: ${p.year}.` : ""}
Page: ${url(`/projects/${p.slug}/`)}

${[p.summary, ...p.description].join("\n\n")}

${bullets(p.highlights)}

Stack: ${p.stack.join(", ")}${
      p.links.length
        ? `\nLinks: ${p.links.map((l) => `[${l.label}](${l.href})`).join(" · ")}`
        : ""
    }`,
  )
  .join("\n\n")}

# Experience

${experience
  .map(
    (r) =>
      `## ${r.role}, ${r.company}\n\n${r.place}, ${r.period}\n\n${bullets(r.points)}`,
  )
  .join("\n\n")}
${posts
  .map(
    (p) => `
# Blog: ${p.title}

By ${profile.name}, ${p.publishedAt.slice(0, 10)}
Page: ${url(`/blog/${p.slug}/`)}

${p.body}
`,
  )
  .join("")}`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
