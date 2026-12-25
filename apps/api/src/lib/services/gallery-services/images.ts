/** What the bytes are, whatever the file is called. HEIC and the rest: null. */
export function sniff(b: Uint8Array): "jpg" | "png" | "webp" | null {
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

/** Width and height from a JPEG's frame header, and whether it carries EXIF/XMP (APP1). */
export function jpegInfo(b: Uint8Array) {
  let app1 = false;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1]!;
    if (marker === 0xe1) app1 = true;
    // SOF0-SOF15, without DHT (c4), JPG (c8) and DAC (cc).
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    )
      return {
        height: (b[i + 5]! << 8) | b[i + 6]!,
        width: (b[i + 7]! << 8) | b[i + 8]!,
        app1,
      };
    i += 2 + ((b[i + 2]! << 8) | b[i + 3]!);
  }
  return null;
}
