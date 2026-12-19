// Turns an uploaded picture into a small data: URL in the browser, so no
// image hosting is needed. Written by Chrollo.

/** Largest data: URL the server accepts for logos and profile photos. */
export const MAX_IMAGE_CHARS = 200_000;

/** A problem worth showing to the person as is. */
class ImageError extends Error {}

export async function shrinkImage(file: File, maxPx: number, { square = false } = {}): Promise<string> {
  if (!file.type.startsWith("image/")) throw new ImageError("Choose an image file (PNG, JPG, WebP or SVG).");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth || maxPx;
    const h = img.naturalHeight || maxPx;
    // Square crops (profile photos) take the centre; logos keep their shape.
    const side = Math.min(w, h);
    const [sx, sy, sw, sh] = square ? [(w - side) / 2, (h - side) / 2, side, side] : [0, 0, w, h];
    const scale = Math.min(1, maxPx / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ImageError("This browser can't resize images.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    // PNG keeps transparency; fall back to WebP if that's too big.
    let out = canvas.toDataURL("image/png");
    if (out.length > MAX_IMAGE_CHARS) out = canvas.toDataURL("image/webp", 0.85);
    if (out.length > MAX_IMAGE_CHARS) out = canvas.toDataURL("image/jpeg", 0.8);
    if (out.length > MAX_IMAGE_CHARS) throw new ImageError("That image is too detailed. Try a simpler or smaller one.");
    return out;
  } catch (e) {
    if (e instanceof ImageError) throw e;
    throw new Error("That image couldn't be read. Try a PNG or JPG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
