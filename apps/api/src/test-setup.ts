// bun test preload (bunfig.toml): keep tests off the real dev data. The builder's web root is a temp dir.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SITE_ROOT = mkdtempSync(join(tmpdir(), "hishivam-test-www-"));
process.env.INDEXNOW = "0";
