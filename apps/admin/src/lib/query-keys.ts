/** Every query key in one place, so writes invalidate the right caches. */
export const qk = {
  me: ["auth", "me"] as const,
  content: ["admin", "content"] as const,
  media: ["admin", "media"] as const,
  gallery: ["admin", "gallery"] as const,
  messages: ["admin", "messages"] as const,
  files: ["admin", "files"] as const,
  vault: ["admin", "vault"] as const,
  postPreview: (body: string) => ["admin", "post-preview", body] as const,
  builds: ["admin", "builds"] as const,
  build: (id: string) => ["admin", "builds", id] as const,
  sessions: ["admin", "sessions"] as const,
};
