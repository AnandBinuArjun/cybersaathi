import { createWorker } from "tesseract.js";

export const MAX_OCR_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_OCR_DIMENSION = 4096;

export interface LocalOcrResult {
  text: string;
  confidence: number;
  language: string;
}

export async function validateOcrImage(file: File): Promise<void> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Unsupported image format. Please use PNG, JPEG, or WEBP.");
  }
  if (file.size === 0 || file.size > MAX_OCR_IMAGE_BYTES) {
    throw new Error("Image must be between 1 byte and 5 MB.");
  }
}

export async function runLocalBrowserOcr(
  imageSource: File | string,
  lang: "eng" | "mal" | "eng+mal" = "eng",
  onProgress?: (pct: number) => void
): Promise<LocalOcrResult> {
  const worker = await createWorker(lang, 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number" && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });

  try {
    const { data } = await worker.recognize(imageSource);
    return {
      text: (data.text || "").trim(),
      confidence: data.confidence || 0,
      language: lang,
    };
  } finally {
    await worker.terminate();
  }
}
