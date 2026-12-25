import { LIMITS } from "@hishivam/api/types/limits";
import { PHOTO_SIZE } from "@hishivam/config/app";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * The photo as picked, plus a square JPEG for the website. The square is redrawn on a canvas, so it carries
 * no EXIF (GPS position, camera). A tall photo is cropped nearer its top, where the face usually is.
 */
export async function preparePhoto(file: File) {
  if (!PHOTO_TYPES.includes(file.type))
    throw new Error(
      `${file.name} isn't a JPEG, PNG or WebP. In Photos on the Mac, use File → Export and choose JPEG.`,
    );
  if (file.size > LIMITS.gallery.file)
    throw new Error(
      `${file.name} is larger than ${LIMITS.gallery.file / 1_000_000} MB.`,
    );
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name} can't be read as an image.`);
  });
  const { width, height } = image;
  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    (width - side) / 2,
    (height - side) / 4,
    side,
    side,
    0,
    0,
    PHOTO_SIZE,
    PHOTO_SIZE,
  );
  image.close();
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/jpeg", 0.92),
  );
  if (!blob) throw new Error(`${file.name} can't be resized.`);
  const web = new File([blob], "web.jpg", { type: "image/jpeg" });
  return { file, web, width, height };
}
