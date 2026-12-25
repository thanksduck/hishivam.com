// `bun run storage:check`: writes, reads and deletes one small object with the keys in apps/api/.env.
import { storage } from ".";

const key = `check/${crypto.randomUUID()}`;
const sent = crypto.getRandomValues(new Uint8Array(64));
try {
  await storage.put(key, sent, "application/octet-stream");
  const same = Buffer.from(await storage.bytes(key)).equals(sent);
  await storage.remove(key);
  if (!same) throw new Error("The storage returned different bytes.");
  console.info("✔ storage works: write, read and delete");
} catch (e) {
  console.error(`✗ ${(e as Error).message}`);
  process.exit(1);
}
