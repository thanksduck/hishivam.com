import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Snapshot } from "@hishivam/api/types/snapshot";
import { PORTS } from "@hishivam/config/app";

/**
 * Everything the site renders comes from hishivam-api's snapshot, loaded once per build. In order:
 *   CONTENT_FILE  a snapshot JSON file: what the API's builder passes on the server
 *   CONTENT_URL   the snapshot endpoint (e.g. https://hishivam.com/api/v1/public/snapshot); fails the build if down
 *   neither       the local API (`bun run dev:api`) if it answers, else the API's seed (apps/api/src/db/seed)
 */
async function load(): Promise<{ snapshot: Snapshot; source: string }> {
  const file = process.env.CONTENT_FILE;
  if (file)
    return { snapshot: JSON.parse(await readFile(file, "utf8")), source: file };

  const url = process.env.CONTENT_URL;
  if (url) return { snapshot: await fetchSnapshot(url), source: url };

  const local = `http://127.0.0.1:${PORTS.api}/api/v1/public/snapshot`;
  try {
    return { snapshot: await fetchSnapshot(local, 1000), source: local };
  } catch {
    return { snapshot: await fromSeed(), source: "the API seed" };
  }
}

async function fetchSnapshot(url: string, timeout = 15_000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const body = (await res.json()) as { success: boolean; data: Snapshot };
  if (!body.success) throw new Error(`${url} answered success: false`);
  return body.data;
}

/** The seed holds the starting database rows: shape them like a snapshot. */
async function fromSeed(): Promise<Snapshot> {
  // The build runs in apps/site (locally and on the server).
  const path = resolve(process.cwd(), "../api/src/db/seed/content.json");
  const seed = JSON.parse(await readFile(path, "utf8"));
  const nulls = {
    year: null,
    image: null,
    cover: null,
    path: null,
    phone: null,
    appCategory: null,
    featured: false,
  };
  const ids = (rows: object[]) => rows.map((r, i) => ({ id: i + 1, ...r }));
  return {
    profile: { ...seed.profile, socials: ids(seed.links) },
    projects: seed.projects.map((p: object) => ({ ...nulls, ...p })),
    experience: ids(seed.experience).map((r) => ({ current: false, ...r })),
    skillGroups: ids(seed.skillGroups),
    posts: [],
    updatedAt: new Date().toISOString(),
  } as Snapshot;
}

const { snapshot, source } = await load();
console.info(
  `[content] ${snapshot.projects.length} projects from ${source} (updated ${snapshot.updatedAt})`,
);

export const content = snapshot;
export type {
  Experience,
  Post,
  Profile,
  Project,
  SkillGroup,
} from "@hishivam/api/types/snapshot";
