import {
  cp,
  lstat,
  mkdir,
  readdir,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
  stat,
  symlink,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import {
  INDEXNOW_KEY,
  PHOTO_PATH,
  SITE_DOMAIN,
  SITE_URL,
} from "@hishivam/config/app";
import { desc, notInArray } from "drizzle-orm";
import type { DB } from "$/db";
import { buildsTable } from "$/db/schema";
import { INDEXNOW, SITE_ROOT, SITE_SRC } from "$/env";
import { AppError } from "$/lib/errors";
import { contentService } from "$/lib/services/content-services/content-service";
import { galleryService } from "$/lib/services/gallery-services/gallery-service";

/** Releases kept in SITE_ROOT/releases besides the live one (`bun run deploy -- --rollback` walks them). */
const KEEP = 5;
/** Content edits arriving within this window share one build. */
const DEBOUNCE_MS = 2_000;
const BUILD_TIMEOUT_MS = 5 * 60_000;
const LOG_LINES = 80;
const HISTORY = 20;
/** Rows kept in the builds table. */
const HISTORY_DB = 100;
/** A release directory name: the UTC stamp, maybe with a -2 suffix. */
const RELEASE = /^\d{8}-\d{6}(?:-\d+)?$/;
const COMPRESS = new Set([
  ".html",
  ".css",
  ".js",
  ".mjs",
  ".json",
  ".xml",
  ".svg",
  ".txt",
  ".webmanifest",
]);

export type Release = { id: string; at: string; live: boolean };

export type Build = {
  id: string;
  reason: string;
  status: "running" | "ok" | "failed";
  startedAt: string;
  ms?: number;
  /** The last lines of `astro build` and the steps after it. */
  log: string[];
  error?: string;
};

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);

/**
 * Builds the static site from the in-memory snapshot and swaps it live:
 * snapshot → `astro build` (SITE_SRC) → precompress (.gz/.br/.zst) → releases/<id> → `current` → IndexNow.
 * One build at a time; a request during a build gets one follow-up build, which sees everything that
 * changed meanwhile (content or a newly deployed site source).
 */
class Builder {
  #running: Promise<Build> | null = null;
  #next: Promise<Build> | null = null;
  #timer: Timer | null = null;
  #history: Build[] = [];
  #db: DB | null = null;

  /** Load the recent history from SQLite; a build cut off by a restart is marked failed. */
  initialize(db: DB) {
    this.#db = db;
    const rows = db
      .select()
      .from(buildsTable)
      .orderBy(desc(buildsTable.startedAt))
      .limit(HISTORY)
      .all();
    this.#history = rows.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      startedAt: r.startedAt.toISOString(),
      ms: r.ms ?? undefined,
      log: r.log,
      error: r.error ?? undefined,
    }));
    for (const b of this.#history)
      if (b.status === "running") {
        b.status = "failed";
        b.error = "interrupted by an API restart";
        this.#save(b);
      }
  }

  #save(b: Build) {
    const db = this.#db;
    if (!db) return;
    try {
      const row = {
        reason: b.reason,
        status: b.status,
        ms: b.ms ?? null,
        log: b.log,
        error: b.error ?? null,
      };
      db.insert(buildsTable)
        .values({ id: b.id, startedAt: new Date(b.startedAt), ...row })
        .onConflictDoUpdate({ target: buildsTable.id, set: row })
        .run();
      const keep = db
        .select({ id: buildsTable.id })
        .from(buildsTable)
        .orderBy(desc(buildsTable.startedAt))
        .limit(HISTORY_DB);
      db.delete(buildsTable).where(notInArray(buildsTable.id, keep)).run();
    } catch (e) {
      console.error("[builder] saving history:", e);
    }
  }

  /** Build now (or right after the running build) and resolve with that build's result. */
  request(reason: string): Promise<Build> {
    if (!this.#running) {
      this.#running = this.#run(reason).finally(() => {
        this.#running = null;
      });
      return this.#running;
    }
    this.#next ??= this.#running.then(() => {
      this.#next = null;
      return this.request(reason);
    });
    return this.#next;
  }

  /** Debounced build for content writes: several edits in a row make one release. */
  queue(reason: string) {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#timer = null;
      void this.request(reason);
    }, DEBOUNCE_MS);
  }

  /** Newest first. */
  history() {
    return this.#history;
  }

  /** For the admin's build panel. */
  async status() {
    return {
      running: this.#running !== null,
      queued: this.#timer !== null || this.#next !== null,
      live: await this.#live(),
    };
  }

  async #live() {
    const target = await readlink(join(SITE_ROOT, "current")).catch(() => "");
    return target.replace(/^releases\//, "") || null;
  }

  /** The releases on disk, newest first (by mtime, like the pruning). */
  async releases(): Promise<Release[]> {
    const dir = join(SITE_ROOT, "releases");
    const live = await this.#live();
    const names = (await readdir(dir).catch(() => [] as string[])).filter((d) =>
      RELEASE.test(d),
    );
    const list = await Promise.all(
      names.map(async (id) => ({
        id,
        mtime: (await stat(join(dir, id))).mtimeMs,
      })),
    );
    return list
      .sort((a, b) => b.mtime - a.mtime)
      .map(({ id, mtime }) => ({
        id,
        at: new Date(mtime).toISOString(),
        live: id === live,
      }));
  }

  /**
   * Point `current` at an earlier release (atomic swap, nothing rebuilt). The next content edit or
   * deploy builds from the current content again. Refused while a build runs, which would swap it back.
   */
  async rollback(id: string): Promise<Build> {
    if (!RELEASE.test(id)) throw new AppError(400, "Bad release name.");
    if (this.#running)
      throw new AppError(409, "A build is running. Try again when it's done.");
    const live = await this.#live();
    if (id === live) throw new AppError(409, `${id} is already live.`);
    const st = await stat(join(SITE_ROOT, "releases", id)).catch(() => null);
    if (!st?.isDirectory())
      throw new AppError(404, `No release ${id} on the server.`);
    const t0 = performance.now();
    await this.#swap(`releases/${id}`);
    const entry: Build = {
      id: `rollback-${await this.#newId()}`,
      reason: `rollback to ${id}`,
      status: "ok",
      startedAt: new Date().toISOString(),
      ms: Math.round(performance.now() - t0),
      log: [
        `› current: releases/${live ?? "-"} → releases/${id}`,
        `✔ live: releases/${id}`,
      ],
    };
    this.#history = [entry, ...this.#history].slice(0, HISTORY);
    this.#save(entry);
    console.info(`[builder] rollback ${live} → ${id}`);
    return entry;
  }

  /** At boot: a server with no live site (fresh install) builds one. */
  async ensureLive() {
    const live = await stat(join(SITE_ROOT, "current")).catch(() => null);
    if (!live) void this.request("first build: no live release");
  }

  async #run(reason: string): Promise<Build> {
    const build: Build = {
      id: await this.#newId(),
      reason,
      status: "running",
      startedAt: new Date().toISOString(),
      log: [],
    };
    this.#history = [build, ...this.#history].slice(0, HISTORY);
    this.#save(build);
    const t0 = performance.now();
    const log = (line: string) => {
      build.log.push(line);
      if (build.log.length > LOG_LINES) build.log.shift();
    };
    const releases = join(SITE_ROOT, "releases");
    const out = join(releases, `.${build.id}.tmp`);
    const snapshotFile = join(tmpdir(), `hishivam-snapshot-${build.id}.json`);
    let stage = "";

    try {
      await mkdir(releases, { recursive: true });
      await this.#clearLeftovers(releases);
      // Resolve the source once, so a deploy swapping `current` mid-build can't mix two versions.
      const src = await realpath(SITE_SRC);
      await writeFile(snapshotFile, JSON.stringify(contentService.snapshot()));
      log(`› astro build in ${src}`);
      // Astro moves files into outDir with rename(), which fails across mounts (EXDEV), and systemd mounts
      // the source and the web root separately: build inside the source, then copy into the web root.
      stage = join(src, `.build-${build.id}`);
      await this.#astroBuild(src, stage, snapshotFile, log);
      await cp(stage, out, { recursive: true });
      try {
        const photo = await galleryService.sitePhoto();
        if (photo) {
          await cp(photo, join(out, PHOTO_PATH));
          log(`› photo from the gallery: ${PHOTO_PATH}`);
        }
      } catch {
        // Must not stop every build: the site's default photo stays.
        log("› gallery photo missing, default kept");
      }

      const n = await this.#precompress(out);
      log(`› precompressed ${n} files`);

      const dir = join(releases, build.id);
      await rename(out, dir);
      const now = new Date();
      await utimes(dir, now, now); // releases are ordered by mtime, like scripts/deploy.sh
      await this.#swap(`releases/${build.id}`);
      log(`✔ live: releases/${build.id}`);
      await this.#prune(releases);

      if (INDEXNOW) log(`› IndexNow: ${await this.#indexNow(dir)}`);
      build.status = "ok";
    } catch (e) {
      build.status = "failed";
      build.error = e instanceof Error ? e.message : String(e);
      log(`✗ ${build.error}`);
      await rm(out, { recursive: true, force: true });
    } finally {
      await rm(snapshotFile, { force: true });
      if (stage) await rm(stage, { recursive: true, force: true });
      build.ms = Math.round(performance.now() - t0);
      this.#save(build);
      console.info(
        `[builder] ${build.id} ${build.status} in ${build.ms} ms (${reason})${build.error ? `: ${build.error}` : ""}`,
      );
    }
    return build;
  }

  /** UTC like scripts/deploy.sh, unique even for two builds in the same second. */
  async #newId() {
    const base = new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace("T", "-")
      .slice(0, 15);
    let id = base;
    for (let i = 2; await exists(join(SITE_ROOT, "releases", id)); i++)
      id = `${base}-${i}`;
    return id;
  }

  async #astroBuild(
    src: string,
    out: string,
    snapshotFile: string,
    log: (line: string) => void,
  ) {
    // `bun --bun`: Astro's bin says `node`, and the server has only Bun.
    const proc = Bun.spawn(
      [process.execPath, "--bun", "run", "build", "--outDir", out],
      {
        cwd: src,
        env: {
          ...process.env,
          CONTENT_FILE: snapshotFile,
          ASTRO_TELEMETRY_DISABLED: "1",
          NO_COLOR: "1",
        },
        stdout: "pipe",
        stderr: "pipe",
        timeout: BUILD_TIMEOUT_MS,
      },
    );
    const pipe = async (stream: ReadableStream<Uint8Array>) => {
      const decoder = new TextDecoder();
      let rest = "";
      for await (const chunk of stream) {
        const lines = (rest + decoder.decode(chunk, { stream: true })).split(
          "\n",
        );
        rest = lines.pop() ?? "";
        for (const l of lines) if (l.trim()) log(l);
      }
      if (rest.trim()) log(rest);
    };
    await Promise.all([pipe(proc.stdout), pipe(proc.stderr), proc.exited]);
    if (proc.exitCode !== 0)
      throw new Error(
        proc.signalCode
          ? `astro build killed (${proc.signalCode})`
          : `astro build exited ${proc.exitCode}`,
      );
  }

  /** nginx serves the .zst / .br / .gz twin (*_static), so text is compressed once, at max levels. */
  async #precompress(dir: string) {
    const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
      .filter((f) => f.isFile() && COMPRESS.has(extname(f.name)))
      .map((f) => join(f.parentPath, f.name));
    let n = 0;
    await Promise.all(
      files.map(async (file) => {
        const data = await readFile(file);
        if (data.length <= 256) return;
        const [gz, br, zst] = await Promise.all([
          gzipAsync(data, { level: 9 }),
          brotliAsync(data, {
            params: {
              [constants.BROTLI_PARAM_QUALITY]: 11,
              [constants.BROTLI_PARAM_SIZE_HINT]: data.length,
            },
          }),
          Bun.zstdCompress(data, { level: 19 }),
        ]);
        await Promise.all([
          writeFile(`${file}.gz`, gz),
          writeFile(`${file}.br`, br),
          writeFile(`${file}.zst`, zst),
        ]);
        n++;
      }),
    );
    return n;
  }

  /** Atomic: a new symlink renamed over `current`. */
  async #swap(target: string) {
    const tmp = join(SITE_ROOT, "current.tmp");
    await rm(tmp, { force: true });
    await symlink(target, tmp);
    await rename(tmp, join(SITE_ROOT, "current"));
  }

  /** Keep the newest KEEP releases besides the live one, by mtime (never by name). */
  async #prune(releases: string) {
    const live = await readlink(join(SITE_ROOT, "current")).catch(() => "");
    const dirs = await Promise.all(
      (await readdir(releases))
        .filter((d) => !d.startsWith(".") && `releases/${d}` !== live)
        .map(async (d) => ({
          d,
          mtime: (await stat(join(releases, d))).mtimeMs,
        })),
    );
    dirs.sort((a, b) => b.mtime - a.mtime);
    for (const { d } of dirs.slice(KEEP))
      await rm(join(releases, d), { recursive: true, force: true });
  }

  /** A build killed mid-way (restart, crash) leaves .<id>.tmp behind. */
  async #clearLeftovers(releases: string) {
    for (const d of await readdir(releases))
      if (d.startsWith(".") && d.endsWith(".tmp"))
        await rm(join(releases, d), { recursive: true, force: true });
  }

  /** Bing / Yandex / Seznam / Naver learn about every URL in the sitemap. */
  async #indexNow(dir: string) {
    try {
      const xml = await readFile(join(dir, "sitemap-0.xml"), "utf8");
      const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (m) => m[1],
      );
      const res = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: SITE_DOMAIN,
          key: INDEXNOW_KEY,
          keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
          urlList,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      return `HTTP ${res.status}`;
    } catch (e) {
      return `failed (${e instanceof Error ? e.message : e})`;
    }
  }
}

const exists = (path: string) =>
  lstat(path).then(
    () => true,
    () => false,
  );

export const builder = new Builder();
