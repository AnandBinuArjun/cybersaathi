export const MAX_OCR_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_OCR_DIMENSION = 4096;
export const MAX_OCR_PIXELS = 16_777_216; // 4096 x 4096

export async function verifyImageMagicBytes(file: File): Promise<"png" | "jpeg" | "webp"> {
  if (file.size === 0 || file.size > MAX_OCR_IMAGE_BYTES) {
    throw new Error("Image must be between 1 byte and 5 MB.");
  }
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isPng =
    head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  if (isPng) return "png";

  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (isJpeg) return "jpeg";

  const isWebp =
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
    head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
  if (isWebp) return "webp";

  throw new Error("Unsupported or malformed image signature. Use PNG, JPEG, or WEBP.");
}

export async function validateDecodedDimensions(img: HTMLImageElement): Promise<void> {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (w === 0 || h === 0) {
    throw new Error("Decoded image has invalid zero dimensions.");
  }
  if (w > MAX_OCR_DIMENSION || h > MAX_OCR_DIMENSION || w * h > MAX_OCR_PIXELS) {
    throw new Error(`Image dimensions (${w}x${h}) exceed maximum allowed (${MAX_OCR_DIMENSION}px).`);
  }
}
