import { PHOTO_SIZE } from "@hishivam/config/app";
import { desc, eq } from "drizzle-orm";
import type { DB } from "$/db";
import { galleryTable, type SelectGalleryPhoto } from "$/db/schema";
import { SITE_PHOTO } from "$/env";
import { AppError } from "$/lib/errors";
import { fileHeaders, storage } from "$/lib/storage";
import type { GalleryUploadBody } from "$/lib/validations";
import { LIMITS } from "$/types/limits";
import { jpegInfo, sniff } from "./images";

const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

type Keyed = Pick<SelectGalleryPhoto, "key" | "ext">;
const original = (p: Keyed) => `gallery/${p.key}.${p.ext}`;
const web = (p: Keyed) => `gallery/${p.key}.web.jpg`;

/** The admin's photos: rows in memory like the content, files in object storage. The website copy of the
 * picked one is also at SITE_PHOTO, so a site build never waits for the storage. */
class GalleryService {
  #db: DB | null = null;
  #rows: SelectGalleryPhoto[] = [];

  initialize(db: DB) {
    this.#db = db;
    this.#load();
  }

  get #conn() {
    if (!this.#db)
      throw new Error("galleryService.initialize() was not called");
    return this.#db;
  }

  #load() {
    this.#rows = this.#conn
      .select()
      .from(galleryTable)
      .orderBy(desc(galleryTable.id))
      .all();
  }

  /** Newest first. */
  list() {
    return this.#rows.map(({ key, ...p }) => p);
  }

  #photo(id: number) {
    const p = this.#rows.find((r) => r.id === id);
    if (!p) throw new AppError(404, "No such photo.");
    return p;
  }

  async add({ file, web: square, width, height }: GalleryUploadBody) {
    if (this.#rows.length >= LIMITS.gallery.photos)
      throw new AppError(
        409,
        `The gallery holds ${LIMITS.gallery.photos} photos. Delete one first.`,
      );
    const [bytes, squareBytes] = await Promise.all([
      file.bytes(),
      square.bytes(),
    ]);
    const ext = sniff(bytes);
    if (!ext) throw new AppError(422, "Upload a JPEG, PNG or WebP image.");
    // The square goes public: the right size, and no EXIF (a phone photo carries its GPS position).
    const info = sniff(squareBytes) === "jpg" ? jpegInfo(squareBytes) : null;
    if (
      !info ||
      info.app1 ||
      info.width !== PHOTO_SIZE ||
      info.height !== PHOTO_SIZE
    )
      throw new AppError(422, "The website copy of the photo isn't valid.");

    const row = {
      key: crypto.randomUUID(),
      name: file.name.slice(0, LIMITS.gallery.name) || `photo.${ext}`,
      ext,
      bytes: bytes.length,
      width,
      height,
    };
    try {
      await storage.put(original(row), bytes, TYPES[ext]);
      await storage.put(web(row), squareBytes, TYPES.jpg);
      const [saved] = this.#conn
        .insert(galleryTable)
        .values(row)
        .returning({ id: galleryTable.id })
        .all();
      this.#load();
      return saved!.id;
    } catch (e) {
      await storage.discard(original(row), web(row));
      throw e;
    }
  }

  /** `original` as uploaded, or the `web` square. */
  async file(id: number, kind: "original" | "web", download: boolean) {
    const p = this.#photo(id);
    const stem = p.name.replace(/\.[^.]*$/, "") || "photo";
    const name =
      kind === "web" ? `${stem}-${PHOTO_SIZE}.jpg` : `${stem}.${p.ext}`;
    return new Response(
      await storage.stream(kind === "web" ? web(p) : original(p)),
      {
        headers: fileHeaders(
          name,
          kind === "web" ? TYPES.jpg : TYPES[p.ext],
          download ? "attachment" : "inline",
        ),
      },
    );
  }

  /** Marks the photo the site shows; the caller queues the build that publishes it. */
  async useOnSite(id: number) {
    const p = this.#photo(id);
    if (p.onSite) return false;
    await this.#fetchSitePhoto(p);
    this.#conn.transaction((tx) => {
      tx.update(galleryTable)
        .set({ onSite: false })
        .where(eq(galleryTable.onSite, true))
        .run();
      tx.update(galleryTable)
        .set({ onSite: true })
        .where(eq(galleryTable.id, id))
        .run();
    });
    this.#load();
    return true;
  }

  async remove(id: number) {
    const p = this.#photo(id);
    if (p.onSite)
      throw new AppError(
        409,
        "This photo is on the website. Pick another one for it first.",
      );
    this.#conn.delete(galleryTable).where(eq(galleryTable.id, id)).run();
    this.#load();
    await storage.discard(original(p), web(p));
  }

  async #fetchSitePhoto(p: Keyed) {
    await Bun.write(SITE_PHOTO, await storage.bytes(web(p)));
  }

  /** The file the builder puts at PHOTO_PATH; null keeps the site's own default. */
  async sitePhoto() {
    const p = this.#rows.find((r) => r.onSite);
    if (!p) return null;
    // After a restore the server has the row but not the file.
    if (!(await Bun.file(SITE_PHOTO).exists())) await this.#fetchSitePhoto(p);
    return SITE_PHOTO;
  }
}

export const galleryService = new GalleryService();
