import { LoadedImage } from '../types';

export function isPdfFile(file: File): boolean {
  if (file.type && file.type.toLowerCase() === 'application/pdf') {
    return true;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return ext === 'pdf';
}

/**
 * Renders the first page of a PDF file 100% client-side using PDF.js onto an
 * offscreen HTML5 <canvas> and returns a standard LoadedImage for cropping,
 * background replacement, resizing, and KB compression.
 */
export async function loadPdfAsImage(file: File): Promise<LoadedImage> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    const name = err && typeof err === 'object' && 'name' in err ? String(err.name) : '';
    if (name === 'PasswordException') {
      throw new Error(
        'This PDF is password-protected. Please unlock it first or upload an image.'
      );
    }
    throw new Error(
      'Failed to read this PDF file. Please ensure it is a valid, uncorrupted PDF.'
    );
  }

  try {
    if (pdf.numPages < 1) {
      throw new Error('This PDF contains no pages.');
    }

    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const maxSide = Math.max(baseViewport.width, baseViewport.height, 1);
    // Render at crisp resolution (~1600px on longest side) for sharp photo/signature cropping
    const scale = Math.min(4, Math.max(1.5, 1600 / maxSide));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('HTML5 Canvas 2D context is unavailable in this browser.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      viewport,
    }).promise;

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to render PDF page to image.'));
          return;
        }
        resolve(blob);
      }, 'image/png');
    });

    const objectUrl = URL.createObjectURL(pngBlob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const imageEl = new Image();
      imageEl.onload = () => resolve(imageEl);
      imageEl.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to decode rendered PDF page.'));
      };
      imageEl.src = objectUrl;
    });

    return {
      file,
      name: file.name,
      originalSizeBytes: file.size,
      width: img.naturalWidth,
      height: img.naturalHeight,
      previewUrl: objectUrl,
      imageElement: img,
    };
  } finally {
    await pdf.cleanup();
    await loadingTask.destroy();
  }
}
