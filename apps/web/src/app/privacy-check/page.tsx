"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, EyeOff, Lock, Redo2, Undo2, Upload } from "lucide-react";
import { redactSensitiveContentLocal } from "@/lib/localEngine/redaction";
import { runLocalBrowserOcr, validateOcrImage } from "@/lib/ocr/ocrService";

interface RedactBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  selected: boolean;
}

const SENSITIVE_WORD_RE =
  /(@|^\+?\d{7,15}$|\b\d{4,8}\b|upi|okaxis|oksbi|okicici|ybl|paytm|[A-Z]{5}\d{4}[A-Z])/i;

export default function SaathiPrivacyCheckPage() {
  const [mode, setMode] = useState<"text" | "screenshot">("text");
  const [rawText, setRawText] = useState("");
  const [sanitizedText, setSanitizedText] = useState("");
  const [detectedTypes, setDetectedTypes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [boxes, setBoxes] = useState<RedactBox[]>([]);
  const [redoStack, setRedoStack] = useState<RedactBox[][]>([]);
  const [historyStack, setHistoryStack] = useState<RedactBox[][]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);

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
    for (const b of currentBoxes) {
      if (b.selected) {
        ctx.fillStyle = "#000000";
        ctx.fillRect(b.x, b.y, b.w, b.h);
      } else {
        ctx.strokeStyle = "#FF8800";
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }
    }
  };

  const pushBoxState = (next: RedactBox[]) => {
    setHistoryStack((prev) => [...prev, boxes]);
    setRedoStack([]);
    setBoxes(next);
    if (imgEl) drawCanvas(imgEl, next);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrStatus(null);
    try {
      await validateOcrImage(file);
    } catch (err) {
      setOcrStatus(err instanceof Error ? err.message : "Invalid image.");
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      setImgEl(img);
      setBoxes([]);
      setHistoryStack([]);
      setRedoStack([]);
      drawCanvas(img, []);
      URL.revokeObjectURL(url);

      setOcrStatus("Scanning image locally for sensitive text regions...");
      try {
        const res = await runLocalBrowserOcr(file, "eng");
        const autoBoxes: RedactBox[] = res.words
          .filter((w) => SENSITIVE_WORD_RE.test(w.text))
          .map((w, idx) => ({
            id: `auto-${idx}`,
            x: Math.max(0, w.bbox.x0 - 4),
            y: Math.max(0, w.bbox.y0 - 4),
            w: w.bbox.x1 - w.bbox.x0 + 8,
            h: w.bbox.y1 - w.bbox.y0 + 8,
            label: w.text,
            selected: true,
          }));
        setBoxes(autoBoxes);
        drawCanvas(img, autoBoxes);
        setOcrStatus(
          autoBoxes.length > 0
            ? `Detected ${autoBoxes.length} potential sensitive region(s) locally. Review or draw additional boxes.`
            : "No automatic sensitive regions matched. Draw boxes manually over any private details."
        );
      } catch {
        setOcrStatus("Automatic OCR unavailable offline; draw redaction boxes manually.");
      }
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
    const w = Math.abs(end.x - dragStart.x);
    const h = Math.abs(end.y - dragStart.y);
    const box: RedactBox = {
      id: `manual-${Date.now()}`,
      x: Math.min(dragStart.x, end.x),
      y: Math.min(dragStart.y, end.y),
      w,
      h,
      label: "Manual region",
      selected: true,
    };
    setDragStart(null);
    if (w > 6 && h > 6) {
      pushBoxState([...boxes, box]);
    }
  };

  const handleUndo = () => {
    if (historyStack.length === 0 || !imgEl) return;
    const prev = historyStack[historyStack.length - 1];
    setHistoryStack((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, boxes]);
    setBoxes(prev);
    drawCanvas(imgEl, prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !imgEl) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistoryStack((h) => [...h, boxes]);
    setBoxes(next);
    drawCanvas(imgEl, next);
  };

  const handleDownloadSanitizedImage = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    // Render clean solid black redactions only (never reversible)
    drawCanvas(
      imgEl,
      boxes.filter((b) => b.selected)
    );
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "cybersaathi-redacted.png";
    a.click();
    drawCanvas(imgEl, boxes);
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
          Review the image before sharing. Automatic detection may miss sensitive information.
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
              Upload Screenshot to Auto-Detect & Redact
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} className="sr-only" />
            </label>

            {ocrStatus && <p className="text-xs text-[var(--text-secondary)]">{ocrStatus}</p>}

            {imgEl && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={historyStack.length === 0}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={redoStack.length === 0}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <Redo2 className="h-3.5 w-3.5" /> Redo
                  </button>
                  <button
                    type="button"
                    onClick={() => pushBoxState(boxes.map((b) => ({ ...b, selected: true })))}
                    className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => pushBoxState(boxes.map((b) => ({ ...b, selected: false })))}
                    className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Deselect All
                  </button>
                </div>

                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerUp={handlePointerUp}
                  className="max-h-[420px] max-w-full cursor-crosshair touch-none rounded-xl border border-[var(--border)]"
                />

                {boxes.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {boxes.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          pushBoxState(
                            boxes.map((item) =>
                              item.id === b.id ? { ...item, selected: !item.selected } : item
                            )
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                          b.selected
                            ? "border-[var(--brand-mint)] bg-[var(--surface-interactive)] text-[var(--brand-mint)]"
                            : "border-[var(--border)] text-[var(--text-muted)]"
                        }`}
                      >
                        {b.selected ? "✓ " : ""}{b.label}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleDownloadSanitizedImage}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-mint)] px-4 py-2 text-xs font-bold text-[#050D20]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download Sanitised PNG
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
