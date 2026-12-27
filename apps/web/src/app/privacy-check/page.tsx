"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, EyeOff, Lock, Upload } from "lucide-react";
import { redactSensitiveContentLocal } from "@/lib/localEngine/redaction";

interface RedactBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export default function SaathiPrivacyCheckPage() {
  const [mode, setMode] = useState<"text" | "screenshot">("text");
  const [rawText, setRawText] = useState("");
  const [sanitizedText, setSanitizedText] = useState("");
  const [detectedTypes, setDetectedTypes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [boxes, setBoxes] = useState<RedactBox[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  const handleDetectText = () => {
    const { redacted, detected } = redactSensitiveContentLocal(rawText);
    setSanitizedText(redacted);
    setDetectedTypes(detected);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sanitizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const drawCanvas = (image: HTMLImageElement, currentBoxes: RedactBox[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = "#000000";
    for (const b of currentBoxes) {
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setBoxes([]);
      drawCanvas(img, []);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setDragStart(getCanvasCoords(e));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStart || !imgEl) return;
    const end = getCanvasCoords(e);
    const box: RedactBox = {
      x: Math.min(dragStart.x, end.x),
      y: Math.min(dragStart.y, end.y),
      w: Math.abs(end.x - dragStart.x),
      h: Math.abs(end.y - dragStart.y),
    };
    setDragStart(null);
    if (box.w > 6 && box.h > 6) {
      const next = [...boxes, box];
      setBoxes(next);
      drawCanvas(imgEl, next);
    }
  };

  const handleDownloadSanitizedImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Exporting via canvas creates a brand-new PNG with solid permanent redaction & no EXIF metadata
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "cybersaathi-redacted.png";
    a.click();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          100% On-Device Redaction
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Saathi Privacy Check
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Detect and permanently mask OTPs, phone numbers, emails, UPI IDs, and card digits before sharing messages or screenshots. Automated detection may miss items — always review manually.
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setMode("text")}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              mode === "text" ? "bg-[var(--brand-blue)] text-white" : "border border-[var(--border)] text-[var(--text-secondary)]"
            }`}
          >
            Text Redaction
          </button>
          <button
            type="button"
            onClick={() => setMode("screenshot")}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              mode === "screenshot" ? "bg-[var(--brand-blue)] text-white" : "border border-[var(--border)] text-[var(--text-secondary)]"
            }`}
          >
            Screenshot Redaction
          </button>
        </div>

        {mode === "text" ? (
          <div className="mt-6 space-y-4">
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste text containing phone numbers, OTPs, emails, or UPI IDs..."
              className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] p-4 text-sm text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={handleDetectText}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-blue)] px-5 py-2.5 text-xs font-bold text-white"
            >
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              Detect & Mask Sensitive Info
            </button>

            {sanitizedText && (
              <div className="space-y-2 rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-4">
                <p className="text-xs font-semibold text-[var(--brand-mint)]">
                  Detected: {detectedTypes.length > 0 ? detectedTypes.join(", ") : "None"}
                </p>
                <textarea
                  rows={4}
                  value={sanitizedText}
                  onChange={(e) => setSanitizedText(e.target.value)}
                  aria-label="Sanitised text"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[var(--brand-mint)]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy Sanitised Text"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-xs font-bold text-[var(--text-primary)]">
              <Upload className="h-4 w-4 text-[var(--brand-mint)]" aria-hidden="true" />
              Upload Screenshot to Redact Locally
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} className="sr-only" />
            </label>

            {imgEl && (
              <div className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  Drag across any sensitive region on the image to permanently black it out.
                </p>
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerUp={handlePointerUp}
                  className="max-h-[420px] max-w-full cursor-crosshair rounded-xl border border-[var(--border)]"
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadSanitizedImage}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-mint)] px-4 py-2 text-xs font-bold text-[#050D20]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Sanitised PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBoxes([]);
                      drawCanvas(imgEl, []);
                    }}
                    className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs text-[var(--text-secondary)]"
                  >
                    Reset Boxes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
