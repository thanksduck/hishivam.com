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
import { INDEXNOW_KEY, SITE_DOMAIN, SITE_URL } from "@hishivam/config/app";
import { INDEXNOW, SITE_ROOT, SITE_SRC } from "$/env";
import { contentService } from "$/lib/services";

/** Releases kept in SITE_ROOT/releases besides the live one (`bun run deploy -- --rollback` walks them). */
const KEEP = 5;
/** Content edits arriving within this window share one build. */
const DEBOUNCE_MS = 2_000;
const BUILD_TIMEOUT_MS = 5 * 60_000;
const LOG_LINES = 80;
const HISTORY = 20;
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

  /** At boot: a server with no live site (fresh install) builds one. */
  async ensureLive() {
    const live = await stat(join(SITE_ROOT, "current")).catch(() => null);
    if (!live) void this.request("no live release");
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
