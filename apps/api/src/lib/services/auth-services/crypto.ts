/** Random URL-safe secret (base64url of `bytes` random bytes). */
export const secret = (bytes: number) =>
  Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString(
    "base64url",
  );

export const sha256 = (v: string) =>
  new Bun.CryptoHasher("sha256").update(v).digest("hex");

/** Who made a request: the IP nginx saw (X-Real-IP, set by nginx and not forwardable by clients) and the UA. */
export type Meta = { ip: string | null; userAgent: string | null };

export function requestMeta(request: Request): Meta {
  const ua = request.headers.get("user-agent");
  return {
    ip: request.headers.get("x-real-ip"),
    userAgent: ua ? ua.slice(0, 300) : null,
  };
}
