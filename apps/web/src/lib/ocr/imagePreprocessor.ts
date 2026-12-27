export interface PreprocessOptions {
  rotationDeg?: number;
  enhanceContrast?: boolean;
}

export function preprocessImageForOcr(
  img: HTMLImageElement,
  opts: PreprocessOptions = {}
): HTMLCanvasElement {
  const rot = ((opts.rotationDeg || 0) % 360 + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const w = swap ? img.naturalHeight : img.naturalWidth;
  const h = swap ? img.naturalWidth : img.naturalHeight;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((rot * Math.PI) / 180);
  if (opts.enhanceContrast) {
    ctx.filter = "grayscale(100%) contrast(135%)";
  }
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
  return canvas;
}
