// After `vite build`: write .gz / .br / .zst next to every text file in dist/, at max levels, so nginx
// serves them as is (gzip_static, brotli_static, zstd_static) with no per-request compression.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

const dist = join(import.meta.dir, "../dist");
const TEXT = new Set([
  ".html",
  ".js",
  ".css",
  ".svg",
  ".txt",
  ".json",
  ".webmanifest",
]);
const gz = promisify(gzip);
const br = promisify(brotliCompress);

const files = (await readdir(dist, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && TEXT.has(extname(f.name)))
  .map((f) => join(f.parentPath, f.name));
let n = 0;
await Promise.all(
  files.map(async (file) => {
    const data = await readFile(file);
    if (data.length <= 256) return;
    const [g, b, z] = await Promise.all([
      gz(data, { level: 9 }),
      br(data, {
        params: {
          [constants.BROTLI_PARAM_QUALITY]: 11,
          [constants.BROTLI_PARAM_SIZE_HINT]: data.length,
        },
      }),
      Bun.zstdCompress(data, { level: 19 }),
    ]);
    await Promise.all([
      writeFile(`${file}.gz`, g),
      writeFile(`${file}.br`, b),
      writeFile(`${file}.zst`, z),
    ]);
    n++;
  }),
);
console.info(`precompressed ${n} files in dist/`);
