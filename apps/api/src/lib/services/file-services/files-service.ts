import { desc, eq } from "drizzle-orm";
import type { DB } from "$/db";
import { filesTable, type SelectFile } from "$/db/schema";
import { AppError } from "$/lib/errors";
import { fileHeaders, storage } from "$/lib/storage";
import type { FileRenameBody, LockedUploadBody } from "$/lib/validations";
import { LIMITS, SEALED_OVERHEAD } from "$/types/limits";
import { vaultService } from "./vault-service";

const path = (key: string) => `files/${key}`;
const BINARY = "application/octet-stream";

/** The admin's files: rows in memory, bytes in object storage. */
class FilesService {
  #db: DB | null = null;
  #rows: SelectFile[] = [];

  initialize(db: DB) {
    this.#db = db;
    this.#load();
  }

  get #conn() {
    if (!this.#db) throw new Error("filesService.initialize() was not called");
    return this.#db;
  }

  #load() {
    this.#rows = this.#conn
      .select()
      .from(filesTable)
      .orderBy(desc(filesTable.id))
      .all();
  }

  /** Newest first. */
  list() {
    return { storage: storage.ready, files: this.#rows };
  }

  #file(id: number) {
    const f = this.#rows.find((r) => r.id === id);
    if (!f) throw new AppError(404, "No such file.");
    return f;
  }

  add = async (file: File) =>
    this.#store(await file.bytes(), {
      key: crypto.randomUUID(),
      locked: false,
      name: file.name.slice(-LIMITS.files.name) || "file",
      bytes: file.size,
    });

  async addLocked({ file, key, meta }: LockedUploadBody) {
    if (!vaultService.exists())
      throw new AppError(409, "Set up locked files first.");
    // Checked before the upload: it would overwrite the other file's bytes.
    if (this.#rows.some((r) => r.key === key))
      throw new AppError(409, "This file was already uploaded.");
    return this.#store(await file.bytes(), {
      key,
      locked: true,
      meta,
      bytes: file.size - SEALED_OVERHEAD,
    });
  }

  async #store(bytes: Uint8Array, row: typeof filesTable.$inferInsert) {
    if (this.#rows.length >= LIMITS.files.files)
      throw new AppError(
        409,
        `There's room for ${LIMITS.files.files} files. Delete one first.`,
      );
    await storage.put(path(row.key), bytes, BINARY);
    try {
      const [saved] = this.#conn
        .insert(filesTable)
        .values(row)
        .returning({ id: filesTable.id })
        .all();
      this.#load();
      return saved!.id;
    } catch (e) {
      await storage.discard(path(row.key));
      throw e;
    }
  }

  /** Always a download, never a page: an uploaded HTML file must not run on the admin's origin. */
  async content(id: number) {
    const f = this.#file(id);
    return new Response(await storage.stream(path(f.key)), {
      headers: fileHeaders(f.name ?? "locked.bin", BINARY),
    });
  }

  rename(id: number, body: FileRenameBody) {
    if (this.#file(id).locked !== "meta" in body)
      throw new AppError(422, "That name doesn't fit this kind of file.");
    this.#conn.update(filesTable).set(body).where(eq(filesTable.id, id)).run();
    this.#load();
  }

  /** The object goes first: a file the admin deleted must not stay in the storage unseen. */
  async remove(id: number) {
    const f = this.#file(id);
    await storage.remove(path(f.key));
    this.#conn.delete(filesTable).where(eq(filesTable.id, id)).run();
    this.#load();
  }
}

export const filesService = new FilesService();
