import {
  BackgroundRemovalMethod,
  CropRect,
  FitMode,
  LoadedImage,
  OutputFormat,
  ProcessedImageResult,
} from '../types';
import { segmentPortraitForeground } from './backgroundSegmenter';
import { createSingleImagePdfBlob } from './pdfBuilder';
import { isPdfFile, loadPdfAsImage } from './pdfLoader';

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SUPPORTED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

const MIN_QUALITY = 0.05;
const MAX_QUALITY = 1.0;
const BINARY_SEARCH_ITERATIONS = 12;
const MAX_BG_WORK_DIMENSION = 800;

export function isSupportedImageFile(file: File): boolean {
  if (isPdfFile(file)) {
    return true;
  }
  if (file.type && SUPPORTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return true;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return SUPPORTED_EXTENSIONS.has(ext);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!isSupportedImageFile(file)) {
    throw new Error(
      'Unsupported file format. Please upload a JPG, JPEG, PNG, WEBP, or PDF file.'
    );
  }

  if (file.size === 0) {
    throw new Error('The selected file appears to be empty.');
  }

  if (isPdfFile(file)) {
    return loadPdfAsImage(file);
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not read image dimensions. Please try another file.'));
        return;
      }

      resolve({
        file,
        name: file.name,
        originalSizeBytes: file.size,
        width: img.naturalWidth,
        height: img.naturalHeight,
        previewUrl: objectUrl,
        imageElement: img,
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Failed to decode this image. The file may be corrupted or not a valid image.'
        )
      );
    };

    img.src = objectUrl;
  });
}

function perceptualColorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(0.299 * dr * dr + 0.587 * dg * dg + 0.114 * db * db);
}

function medianChannel(values: number[]): number {
  if (values.length === 0) return 255;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * Performs fast, 100% client-side edge-connected background removal on a working
 * canvas (capped at MAX_BG_WORK_DIMENSION px) with soft edge feathering.
 */
export function removeImageBackground(
  source: HTMLImageElement | HTMLCanvasElement,
  tolerance: number
): HTMLCanvasElement {
  const srcW =
    source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH =
    source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const scale = Math.min(1, MAX_BG_WORK_DIMENSION / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('HTML5 Canvas 2D context is unavailable in this browser.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Sample top border and upper 75% of left/right borders to detect dominant backdrop color
  const sampleR: number[] = [];
  const sampleG: number[] = [];
  const sampleB: number[] = [];
  const sideLimit = Math.max(1, Math.floor(h * 0.75));

  for (let x = 0; x < w; x += 1) {
    const idx = x * 4;
    if (data[idx + 3] > 200) {
      sampleR.push(data[idx]);
      sampleG.push(data[idx + 1]);
      sampleB.push(data[idx + 2]);
    }
  }
  for (let y = 1; y < sideLimit; y += 1) {
    const leftIdx = y * w * 4;
    if (data[leftIdx + 3] > 200) {
      sampleR.push(data[leftIdx]);
      sampleG.push(data[leftIdx + 1]);
      sampleB.push(data[leftIdx + 2]);
    }
    const rightIdx = (y * w + (w - 1)) * 4;
    if (data[rightIdx + 3] > 200) {
      sampleR.push(data[rightIdx]);
      sampleG.push(data[rightIdx + 1]);
      sampleB.push(data[rightIdx + 2]);
    }
  }

  const bgR = medianChannel(sampleR);
  const bgG = medianChannel(sampleG);
  const bgB = medianChannel(sampleB);

  const totalPixels = w * h;
  const visited = new Uint8Array(totalPixels);
  const bgMask = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const safeTolerance = Math.max(5, Math.min(90, tolerance));
  const localStepLimit = Math.max(18, safeTolerance * 0.75);

  const trySeed = (pixelIndex: number) => {
    if (visited[pixelIndex]) return;
    const p = pixelIndex * 4;
    const alpha = data[p + 3];
    const dist = perceptualColorDistance(data[p], data[p + 1], data[p + 2], bgR, bgG, bgB);
    if (alpha < 30 || dist <= safeTolerance * 1.15) {
      visited[pixelIndex] = 1;
      bgMask[pixelIndex] = 1;
      queue[tail++] = pixelIndex;
    }
  };

  // Seed along top edge and upper 85% of left/right edges so bottom clothing isn't eroded
  for (let x = 0; x < w; x += 1) {
    trySeed(x);
  }
  const seedSideHeight = Math.max(1, Math.floor(h * 0.85));
  for (let y = 1; y < seedSideHeight; y += 1) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  // BFS flood fill
  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    const cp = curr * 4;
    const cr = data[cp];
    const cg = data[cp + 1];
    const cb = data[cp + 2];

    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < w - 1 ? curr + 1 : -1,
      cy > 0 ? curr - w : -1,
      cy < h - 1 ? curr + w : -1,
    ];

    for (let i = 0; i < 4; i += 1) {
      const next = neighbors[i];
      if (next < 0 || visited[next]) continue;

      const np = next * 4;
      const nAlpha = data[np + 3];
      if (nAlpha < 30) {
        visited[next] = 1;
        bgMask[next] = 1;
        queue[tail++] = next;
        continue;
      }

      const nr = data[np];
      const ng = data[np + 1];
      const nb = data[np + 2];

      const distToBg = perceptualColorDistance(nr, ng, nb, bgR, bgG, bgB);
      const distToCurr = perceptualColorDistance(nr, ng, nb, cr, cg, cb);

      if (distToBg <= safeTolerance && distToCurr <= localStepLimit) {
        visited[next] = 1;
        bgMask[next] = 1;
        queue[tail++] = next;
      }
    }
  }

  // Apply transparency & gentle edge feathering on boundary pixels
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x;
      const p = idx * 4;

      if (bgMask[idx] === 1) {
        data[p + 3] = 0;
        continue;
      }

      // Check 4-neighbors to softly feather anti-aliased boundary edges
      const touchesBg =
        (x > 0 && bgMask[idx - 1] === 1) ||
        (x < w - 1 && bgMask[idx + 1] === 1) ||
        (y > 0 && bgMask[idx - w] === 1) ||
        (y < h - 1 && bgMask[idx + w] === 1);

      if (touchesBg) {
        const dist = perceptualColorDistance(
          data[p],
          data[p + 1],
          data[p + 2],
          bgR,
          bgG,
          bgB
        );
        const featherFactor = Math.min(
          1,
          Math.max(0.25, (dist - safeTolerance * 0.6) / (safeTolerance * 0.65))
        );
        data[p + 3] = Math.round(data[p + 3] * featherFactor);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return workCanvas;
}

/**
 * Progressive step-down scaling helps keep 10MB+ camera photos and scanned
 * signatures sharp when downscaling to small dimensions like 200x230 or 140x60.
 */
function downscaleStepwise(
  sourceInput: HTMLImageElement | HTMLCanvasElement,
  drawWidth: number,
  drawHeight: number
): HTMLCanvasElement | HTMLImageElement {
  let currentWidth =
    sourceInput instanceof HTMLImageElement
      ? sourceInput.naturalWidth
      : sourceInput.width;
  let currentHeight =
    sourceInput instanceof HTMLImageElement
      ? sourceInput.naturalHeight
      : sourceInput.height;

  if (currentWidth <= drawWidth * 2 && currentHeight <= drawHeight * 2) {
    return sourceInput;
  }

  let source: HTMLImageElement | HTMLCanvasElement = sourceInput;
  let steps = 0;
  const maxSteps = 5;

  while (
    (currentWidth * 0.5 > drawWidth || currentHeight * 0.5 > drawHeight) &&
    steps < maxSteps
  ) {
    const nextWidth = Math.max(Math.round(currentWidth * 0.5), drawWidth);
    const nextHeight = Math.max(Math.round(currentHeight * 0.5), drawHeight);

    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextWidth;
    stepCanvas.height = nextHeight;

    const stepCtx = stepCanvas.getContext('2d');
    if (!stepCtx) break;

    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(source, 0, 0, nextWidth, nextHeight);

    source = stepCanvas;
    currentWidth = nextWidth;
    currentHeight = nextHeight;
    steps += 1;
  }

  return source;
}

function normalizeHexColor(color: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#FFFFFF';
}

function extractCroppedSource(
  img: HTMLImageElement,
  cropRect?: CropRect | null
): HTMLImageElement | HTMLCanvasElement {
  if (!cropRect) return img;

  const isFullFrame =
    cropRect.x <= 0.002 &&
    cropRect.y <= 0.002 &&
    cropRect.width >= 0.996 &&
    cropRect.height >= 0.996;
  if (isFullFrame) return img;

  const sx = Math.max(0, Math.min(img.naturalWidth - 1, Math.round(cropRect.x * img.naturalWidth)));
  const sy = Math.max(0, Math.min(img.naturalHeight - 1, Math.round(cropRect.y * img.naturalHeight)));
  const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(cropRect.width * img.naturalWidth)));
  const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(cropRect.height * img.naturalHeight)));

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = sw;
  cropCanvas.height = sh;
  const cropCtx = cropCanvas.getContext('2d');
  if (!cropCtx) return img;

  cropCtx.imageSmoothingEnabled = true;
  cropCtx.imageSmoothingQuality = 'high';
  cropCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return cropCanvas;
}

export async function renderResizedCanvas(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  fitMode: FitMode,
  backgroundColor = '#FFFFFF',
  removeBackground = false,
  bgMethod: BackgroundRemovalMethod = 'ai',
  bgTolerance = 32,
  cropRect: CropRect | null = null
): Promise<HTMLCanvasElement> {
  const safeWidth = Math.max(1, Math.min(5000, Math.round(targetWidth)));
  const safeHeight = Math.max(1, Math.min(5000, Math.round(targetHeight)));
  const safeBgColor = normalizeHexColor(backgroundColor);

  const canvas = document.createElement('canvas');
  canvas.width = safeWidth;
  canvas.height = safeHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('HTML5 Canvas 2D context is unavailable in this browser.');
  }

  // Fill background with chosen solid color (default #FFFFFF) before drawing
  // so transparent PNGs or removed backgrounds render cleanly in JPEG.
  ctx.fillStyle = safeBgColor;
  ctx.fillRect(0, 0, safeWidth, safeHeight);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const croppedSource = extractCroppedSource(img, cropRect);

  let foregroundSource: HTMLImageElement | HTMLCanvasElement = croppedSource;
  if (removeBackground) {
    foregroundSource =
      bgMethod === 'ai'
        ? await segmentPortraitForeground(croppedSource, bgTolerance)
        : removeImageBackground(croppedSource, bgTolerance);
  }

  const srcWidth =
    foregroundSource instanceof HTMLImageElement
      ? foregroundSource.naturalWidth
      : foregroundSource.width;
  const srcHeight =
    foregroundSource instanceof HTMLImageElement
      ? foregroundSource.naturalHeight
      : foregroundSource.height;

  if (fitMode === 'stretch') {
    const source = downscaleStepwise(foregroundSource, safeWidth, safeHeight);
    ctx.drawImage(source, 0, 0, safeWidth, safeHeight);
    return canvas;
  }

  const scaleX = safeWidth / srcWidth;
  const scaleY = safeHeight / srcHeight;
  const scale = fitMode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);

  const drawWidth = Math.max(1, Math.round(srcWidth * scale));
  const drawHeight = Math.max(1, Math.round(srcHeight * scale));
  const offsetX = Math.round((safeWidth - drawWidth) / 2);
  const offsetY = Math.round((safeHeight - drawHeight) / 2);

  const source = downscaleStepwise(foregroundSource, drawWidth, drawHeight);
  ctx.drawImage(source, offsetX, offsetY, drawWidth, drawHeight);

  return canvas;
}

function canvasToBlobWithMime(
  canvas: HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png',
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const clampedQuality =
      quality !== undefined
        ? Math.min(MAX_QUALITY, Math.max(MIN_QUALITY, quality))
        : undefined;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser failed to encode the ${mimeType} output.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      clampedQuality
    );
  });
}

function buildDownloadFilename(
  slug: string,
  sizeKb: number,
  format: OutputFormat
): string {
  const roundedKb = Math.max(1, Math.round(sizeKb));
  const cleanSlug = slug.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '');
  return `resized-${cleanSlug || 'form-photo'}-${roundedKb}kb.${format}`;
}

export interface ProcessImageParams {
  image: HTMLImageElement;
  targetWidth: number;
  targetHeight: number;
  targetMinKb?: number;
  targetMaxKb: number;
  fitMode: FitMode;
  backgroundColor: string;
  removeBackground: boolean;
  bgMethod: BackgroundRemovalMethod;
  bgTolerance: number;
  cropRect?: CropRect | null;
  outputFormat: OutputFormat;
  manualQuality: number | null;
  filenameSlug: string;
}

/**
 * Resizes the image onto an offscreen canvas with the selected solid background
 * color (optionally removing the photo's original background), compresses lossy
 * formats (JPG, WEBP, or PDF-wrapped JPEG) via binary search strictly <= targetMaxKb,
 * or exports lossless PNG.
 */
export async function processAndCompressImage(
  params: ProcessImageParams
): Promise<ProcessedImageResult> {
  const {
    image,
    targetWidth,
    targetHeight,
    targetMinKb,
    targetMaxKb,
    fitMode,
    backgroundColor,
    removeBackground,
    bgMethod,
    bgTolerance,
    cropRect = null,
    outputFormat,
    manualQuality,
    filenameSlug,
  } = params;

  const safeTargetMaxKb = Math.max(1, targetMaxKb);
  const safeBgColor = normalizeHexColor(backgroundColor);
  const canvas = await renderResizedCanvas(
    image,
    targetWidth,
    targetHeight,
    fitMode,
    safeBgColor,
    removeBackground,
    bgMethod,
    bgTolerance,
    cropRect
  );

  // Lossless PNG branch
  if (outputFormat === 'png') {
    const pngBlob = await canvasToBlobWithMime(canvas, 'image/png');
    const sizeKb = pngBlob.size / 1024;
    const url = URL.createObjectURL(pngBlob);

    return {
      blob: pngBlob,
      previewUrl: url,
      objectUrl: url,
      outputFormat,
      width: canvas.width,
      height: canvas.height,
      sizeBytes: pngBlob.size,
      sizeKb,
      qualityUsed: 1,
      iterationsUsed: 1,
      mode: 'lossless',
      backgroundColor: safeBgColor,
      backgroundRemoved: removeBackground,
      withinTargetMax: sizeKb <= safeTargetMaxKb,
      belowRecommendedMin: targetMinKb !== undefined && sizeKb < targetMinKb,
      hitMinQualityFloor: false,
      suggestedFilename: buildDownloadFilename(filenameSlug, sizeKb, outputFormat),
    };
  }

  // Lossy quality-controlled encoding (JPG, WEBP, or JPEG inside PDF)
  const encodeMime: 'image/jpeg' | 'image/webp' =
    outputFormat === 'webp' ? 'image/webp' : 'image/jpeg';
  // PDF wrapper adds ~0.5 KB overhead; reserve 0.7 KB when targeting exact KB
  const effectiveTargetMaxKb =
    outputFormat === 'pdf'
      ? Math.max(1, safeTargetMaxKb - 0.7)
      : safeTargetMaxKb;

  let encodedBlob: Blob;
  let qualityUsed: number;
  let iterationsUsed = 1;
  let mode: 'auto' | 'manual' = 'auto';

  if (manualQuality !== null) {
    mode = 'manual';
    qualityUsed = Math.min(MAX_QUALITY, Math.max(MIN_QUALITY, manualQuality));
    encodedBlob = await canvasToBlobWithMime(canvas, encodeMime, qualityUsed);
  } else {
    const maxQualityBlob = await canvasToBlobWithMime(canvas, encodeMime, MAX_QUALITY);
    if (maxQualityBlob.size / 1024 <= effectiveTargetMaxKb) {
      encodedBlob = maxQualityBlob;
      qualityUsed = MAX_QUALITY;
    } else {
      let low = MIN_QUALITY;
      let high = MAX_QUALITY;
      let bestBlob: Blob | null = null;
      let bestQuality = MIN_QUALITY;

      for (let i = 0; i < BINARY_SEARCH_ITERATIONS; i += 1) {
        const mid = (low + high) / 2;
        const candidateBlob = await canvasToBlobWithMime(canvas, encodeMime, mid);
        iterationsUsed += 1;

        if (candidateBlob.size / 1024 <= effectiveTargetMaxKb) {
          bestBlob = candidateBlob;
          bestQuality = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      if (bestBlob) {
        encodedBlob = bestBlob;
        qualityUsed = bestQuality;
      } else {
        encodedBlob = await canvasToBlobWithMime(canvas, encodeMime, MIN_QUALITY);
        qualityUsed = MIN_QUALITY;
        iterationsUsed += 1;
      }
    }
  }

  let finalBlob = encodedBlob;
  let previewUrl: string;
  let objectUrl: string;

  if (outputFormat === 'pdf') {
    finalBlob = await createSingleImagePdfBlob(encodedBlob, canvas.width, canvas.height);
    previewUrl = URL.createObjectURL(encodedBlob);
    objectUrl = URL.createObjectURL(finalBlob);
  } else {
    const sharedUrl = URL.createObjectURL(encodedBlob);
    previewUrl = sharedUrl;
    objectUrl = sharedUrl;
  }

  const finalSizeKb = finalBlob.size / 1024;
  const hitMinQualityFloor =
    mode === 'auto' &&
    qualityUsed <= MIN_QUALITY + 0.001 &&
    finalSizeKb > safeTargetMaxKb;

  return {
    blob: finalBlob,
    previewUrl,
    objectUrl,
    outputFormat,
    width: canvas.width,
    height: canvas.height,
    sizeBytes: finalBlob.size,
    sizeKb: finalSizeKb,
    qualityUsed,
    iterationsUsed,
    mode,
    backgroundColor: safeBgColor,
    backgroundRemoved: removeBackground,
    withinTargetMax: finalSizeKb <= safeTargetMaxKb,
    belowRecommendedMin: targetMinKb !== undefined && finalSizeKb < targetMinKb,
    hitMinQualityFloor,
    suggestedFilename: buildDownloadFilename(filenameSlug, finalSizeKb, outputFormat),
  };
}
