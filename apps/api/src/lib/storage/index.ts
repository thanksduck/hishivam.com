import { S3Client } from "bun";
import { S3, S3_PREFIX } from "$/env";
import { AppError } from "$/lib/errors";

/** Private objects in R2/S3. Browsers never get a storage URL: everything passes through the signed-in API. */
class Storage {
  #client: S3Client | null = null;

  get ready() {
    return !!(S3.endpoint && S3.bucket && S3.accessKeyId && S3.secretAccessKey);
  }

  get #s3() {
    if (!this.ready)
      throw new AppError(503, "File storage isn't set up on the server yet.");
    this.#client ??= new S3Client(S3);
    return this.#client;
  }

  async put(key: string, bytes: Uint8Array, type: string) {
    const s3 = this.#s3;
    try {
      await s3.write(S3_PREFIX + key, bytes, { type });
    } catch (e) {
      throw failed("write", e);
    }
  }

  async #get(key: string) {
    const url = this.#s3.presign(S3_PREFIX + key, { expiresIn: 60 });
    let res: Response;
    try {
      res = await fetch(url);
    } catch (e) {
      throw failed("read", e);
    }
    if (res.status === 404)
      throw new AppError(404, "This file is missing from the storage.");
    if (!res.ok) throw failed("read", `HTTP ${res.status}`);
    return res;
  }

  stream = async (key: string) => (await this.#get(key)).body;
  bytes = async (key: string) => (await this.#get(key)).bytes();

  async remove(key: string) {
    const s3 = this.#s3;
    try {
      await s3.delete(S3_PREFIX + key);
    } catch (e) {
      throw failed("delete", e);
    }
  }

  /** Clean-up after the row is gone (or never made it): a leftover object is logged, not an error. */
  async discard(...keys: string[]) {
    await Promise.all(keys.map((k) => this.remove(k).catch(() => {})));
  }
}

/** Logs the storage's error code only: messages can carry the signed URL. */
function failed(what: string, e: unknown) {
  const code =
    typeof e === "string" ? e : ((e as { code?: string })?.code ?? "unknown");
  console.error(`storage ${what} failed: ${code}`);
  return new AppError(502, "The file storage didn't answer. Try again.");
}

export const storage = new Storage();

export const fileHeaders = (
  name: string,
  type: string,
  disposition: "attachment" | "inline" = "attachment",
) => ({
  "Content-Type": type,
  "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(name)}`,
  "Cache-Control": "private, no-store",
});
