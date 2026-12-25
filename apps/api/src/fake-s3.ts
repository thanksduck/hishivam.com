/** Just enough of S3 for the tests and an offline dev run: PUT, GET and DELETE of whole objects, in memory. */
export function fakeS3(port = 0) {
  const objects = new Map<string, Uint8Array>();
  const server = Bun.serve({
    port,
    hostname: "127.0.0.1",
    async fetch(req) {
      const key = decodeURIComponent(new URL(req.url).pathname);
      if (req.method === "PUT") {
        objects.set(key, await req.bytes());
        return new Response(null, { headers: { etag: '"0"' } });
      }
      if (req.method === "DELETE") {
        objects.delete(key);
        return new Response(null, { status: 204 });
      }
      const bytes = objects.get(key);
      return bytes
        ? new Response(bytes as BodyInit)
        : new Response("<Error><Code>NoSuchKey</Code></Error>", {
            status: 404,
          });
    },
  });
  return { objects, url: server.url.origin };
}

if (import.meta.main) console.info(fakeS3(Number(process.env.PORT)).url);
