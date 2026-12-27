import { createWorker } from "tesseract.js";
import { verifyImageMagicBytes } from "./imageValidator";

export { MAX_OCR_IMAGE_BYTES, MAX_OCR_DIMENSION } from "./imageValidator";

export interface OcrWordBox {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export interface LocalOcrResult {
  text: string;
  confidence: number;
  language: string;
  words: OcrWordBox[];
}

export async function validateOcrImage(file: File): Promise<void> {
  await verifyImageMagicBytes(file);
}

export async function runLocalBrowserOcr(
  imageSource: File | HTMLCanvasElement | string,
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
    const words: OcrWordBox[] = [];
    const rawBlocks = (data as unknown as { blocks?: { paragraphs?: { lines?: { words?: { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }[] }[] }[] }[] }).blocks || [];
    for (const block of rawBlocks) {
      for (const para of block.paragraphs || []) {
        for (const line of para.lines || []) {
          for (const w of line.words || []) {
            if (w.text && w.bbox) {
              words.push({ text: w.text, bbox: w.bbox });
            }
          }
        }
      }
    }
    return {
      text: (data.text || "").trim(),
      confidence: data.confidence || 0,
      language: lang,
      words,
    };
  } finally {
    await worker.terminate();
  }
}
