export type SkillGroup = { title: string; cmd: string; items: string[] };

export const skillGroups: SkillGroup[] = [
  {
    title: "Backend",
    cmd: "api",
    items: ["Bun", "Elysia", "TypeScript", "Node.js", "REST API", "WebSockets"],
  },
  {
    title: "Data",
    cmd: "db",
    items: ["PostgreSQL", "SQLite", "Drizzle ORM", "MongoDB"],
  },
  {
    title: "Apps",
    cmd: "app",
    items: ["React 19", "TanStack", "Expo", "React Native", "Astro"],
  },
  { title: "AI", cmd: "ai", items: ["LLM APIs", "RAG", "AI agents"] },
  {
    title: "Infra",
    cmd: "ops",
    items: ["Linux", "nginx", "Docker", "GitHub Actions", "Tailscale"],
  },
];

export const allSkills = skillGroups.flatMap((g) => g.items);
