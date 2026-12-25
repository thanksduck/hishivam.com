// bun run --cwd apps/api posts:import <file.md>…: add Markdown files as draft posts through a running API.
// The slug is the file name; the frontmatter has title, description, tags and project (a project slug).
// API_ORIGIN (default: the local dev API) and BUILD_TOKEN pick another server, e.g. prod over an SSH tunnel.
import { basename } from "node:path";
import { PORTS } from "@hishivam/config/app";
import type { PostCreateBody } from "$/lib/validations";

const origin = process.env.API_ORIGIN || `http://127.0.0.1:${PORTS.api}`;
const token = process.env.BUILD_TOKEN;

for (const file of process.argv.slice(2)) {
  const text = await Bun.file(file).text();
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no frontmatter`);
  const meta = Bun.YAML.parse(m[1]!) as {
    title: string;
    description: string;
    tags?: string[];
    project?: string;
  };
  const body: PostCreateBody = {
    slug: basename(file, ".md"),
    title: meta.title,
    description: meta.description,
    tags: meta.tags ?? [],
    projectSlug: meta.project ?? null,
    body: m[2]!.trim(),
  };
  const res = await fetch(`${origin}/internal/posts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });
  if (res.ok) console.info(`✔ ${body.slug}: draft`);
  else {
    process.exitCode = 1;
    console.error(`✗ ${body.slug}: HTTP ${res.status} ${await res.text()}`);
  }
}
