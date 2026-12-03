import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getPortraitSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      try {
        return await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/models/selfie_segmenter.tflite',
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      } catch {
        // Fallback to CPU delegate if WebGL/GPU delegate is unavailable
        return await ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/models/selfie_segmenter.tflite',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      }
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

const MAX_SEGMENT_WORK_DIMENSION = 800;

/**
 * Runs 100% client-side AI portrait segmentation using MediaPipe SelfieSegmenter
 * (self-hosted WASM + 249KB TFLite model) and returns an RGBA canvas with a smooth,
 * feathered foreground cutout ready to composite onto any background color.
 */
export async function segmentPortraitForeground(
  source: HTMLImageElement | HTMLCanvasElement,
  sensitivity: number
): Promise<HTMLCanvasElement> {
  const segmenter = await getPortraitSegmenter();

  const srcW =
    source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH =
    source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const scale = Math.min(1, MAX_SEGMENT_WORK_DIMENSION / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) {
    throw new Error('HTML5 Canvas 2D context is unavailable in this browser.');
  }

  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(source, 0, 0, w, h);

  const result = segmenter.segment(workCanvas);

  try {
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) {
      throw new Error('Segmentation model returned no confidence mask.');
    }

    const labels = segmenter.getLabels().map((l) => l.toLowerCase());
    let maskIndex = 0;

    if (masks.length > 1) {
      const personIdx = labels.findIndex(
        (l) => l.includes('person') || l.includes('selfie') || l.includes('foreground')
      );
      maskIndex = personIdx >= 0 ? personIdx : masks.length - 1;
    }

    const targetMask = masks[maskIndex];
    const maskW = targetMask.width;
    const maskH = targetMask.height;
    const floatMask = targetMask.getAsFloat32Array();

    // Determine whether mask values represent foreground=1 or background=1.
    // Standard selfie_segmenter outputs foreground=1, while background-labeled channels are inverted.
    const labelName = labels[maskIndex] ?? '';
    let invertMask = labelName.includes('background');

    if (masks.length === 1 && !labelName) {
      const topLeft = floatMask[0] ?? 0;
      const topRight = floatMask[maskW - 1] ?? 0;
      const center =
        floatMask[Math.floor(maskH / 2) * maskW + Math.floor(maskW / 2)] ?? 0;
      const avgCorners = (topLeft + topRight) / 2;
      if (avgCorners > 0.7 && center < 0.3) {
        invertMask = true;
      }
    }

    // Map sensitivity (8..80, default 32) to confidence cutoff center (0.25..0.75)
    // Higher sensitivity trims more aggressively around edges; lower keeps more hair/detail.
    const normalized = Math.max(0, Math.min(1, (sensitivity - 8) / 72));
    const centerThreshold = 0.28 + normalized * 0.44;
    const halfBand = 0.14;
    const lowThresh = Math.max(0.02, centerThreshold - halfBand);
    const highThresh = Math.min(0.98, centerThreshold + halfBand);
    const bandSpan = Math.max(0.01, highThresh - lowThresh);

    const rawMaskCanvas = document.createElement('canvas');
    rawMaskCanvas.width = maskW;
    rawMaskCanvas.height = maskH;
    const rawMaskCtx = rawMaskCanvas.getContext('2d');
    if (!rawMaskCtx) {
      throw new Error('HTML5 Canvas 2D context is unavailable.');
    }

    const maskImgData = rawMaskCtx.createImageData(maskW, maskH);
    const mData = maskImgData.data;

    for (let i = 0; i < floatMask.length; i += 1) {
      const rawVal = invertMask ? 1 - floatMask[i] : floatMask[i];
      let alphaNorm: number;
      if (rawVal <= lowThresh) {
        alphaNorm = 0;
      } else if (rawVal >= highThresh) {
        alphaNorm = 1;
      } else {
        const t = (rawVal - lowThresh) / bandSpan;
        // Smoothstep curve for natural feathered edges
        alphaNorm = t * t * (3 - 2 * t);
      }

      const p = i * 4;
      mData[p] = 255;
      mData[p + 1] = 255;
      mData[p + 2] = 255;
      mData[p + 3] = Math.round(alphaNorm * 255);
    }

    rawMaskCtx.putImageData(maskImgData, 0, 0);

    // Upscale & softly feather the alpha mask onto a full working-size mask canvas
    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = w;
    alphaCanvas.height = h;
    const alphaCtx = alphaCanvas.getContext('2d');
    if (!alphaCtx) {
      throw new Error('HTML5 Canvas 2D context is unavailable.');
    }
    alphaCtx.imageSmoothingEnabled = true;
    alphaCtx.imageSmoothingQuality = 'high';
    alphaCtx.filter = 'blur(1.25px)';
    alphaCtx.drawImage(rawMaskCanvas, 0, 0, w, h);
    alphaCtx.filter = 'none';

    // Apply alpha mask to the working image via destination-in
    workCtx.globalCompositeOperation = 'destination-in';
    workCtx.drawImage(alphaCanvas, 0, 0, w, h);
    workCtx.globalCompositeOperation = 'source-over';

    return workCanvas;
  } finally {
    result.close();
  }
}
