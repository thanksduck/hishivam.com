import { builder } from "$/lib/builder";
import { contentService } from "$/lib/services/content-services/content-service";

/** setTimeout's limit (2^31 - 1 ms, about 24.8 days): a later post is re-armed on the way. */
const MAX_DELAY = 2_147_483_647;

/**
 * Sleeps until the next scheduled post is due, then reloads the content (which makes it live) and
 * builds the site. Every reload re-arms it, so an edited date takes effect at once.
 */
class PostScheduler {
  #timer: Timer | null = null;

  start() {
    contentService.onReload(() => this.#arm());
    this.#arm();
    this.#catchUp();
  }

  stop() {
    contentService.onReload(() => {});
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }

  #arm() {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
    const at = contentService.nextPublishAt();
    if (at === null) return;
    const delay = Math.min(Math.max(at - Date.now(), 0), MAX_DELAY);
    this.#timer = setTimeout(() => void this.#tick(), delay);
  }

  async #tick() {
    try {
      const before = new Set(
        contentService.snapshot().posts.map((p) => p.slug),
      );
      await contentService.reload();
      const due = contentService
        .snapshot()
        .posts.filter((p) => !before.has(p.slug));
      if (due.length)
        await builder.request(
          `scheduled post: ${due.map((p) => p.slug).join(", ")}`,
        );
    } catch (e) {
      console.error("[scheduler]", e);
    }
  }

  /** A post that came due while the API was down is in the snapshot but not on the site yet. */
  #catchUp() {
    const last = builder
      .history()
      .find((b) => b.status === "ok" && !b.id.startsWith("rollback-"));
    if (!last) return;
    const missed = contentService
      .snapshot()
      .posts.filter((p) => p.publishedAt > last.startedAt);
    if (missed.length)
      builder.queue(
        `post due while the API was down: ${missed.map((p) => p.slug).join(", ")}`,
      );
  }
}

export const postScheduler = new PostScheduler();
