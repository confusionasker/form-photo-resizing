import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crop,
  Download,
  Eye,
  Info,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { EXAM_PRESETS } from '../data/presets';
import { LoadedImage, ProcessedImageResult, ResizeConfig } from '../types';
import { formatFileSize } from '../utils/imageProcessor';

interface ResultPreviewProps {
  loadedImage: LoadedImage;
  result: ProcessedImageResult | null;
  config: ResizeConfig;
  isProcessing: boolean;
  onOpenCropModal: () => void;
  onClearCrop: () => void;
  onReset: () => void;
}

export const ResultPreview: React.FC<ResultPreviewProps> = ({
  loadedImage,
  result,
  config,
  isProcessing,
  onOpenCropModal,
  onClearCrop,
  onReset,
}) => {
  const [showOriginal, setShowOriginal] = useState(false);

  const activePreset = EXAM_PRESETS.find((p) => p.id === config.presetId);
  const presetShortLabel = activePreset?.shortLabel ?? 'Form';
  const formatUpper = config.outputFormat.toUpperCase();

  const renderStatusPill = () => {
    if (!result) return null;

    const sizeSummary = `Original: ${formatFileSize(loadedImage.originalSizeBytes)} → Resized: ${result.sizeKb.toFixed(1)} KB`;

    if (result.outputFormat === 'png' && !result.withinTargetMax) {
      return (
        <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-center text-xs font-semibold text-amber-800">
          <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
          <span className="tabular-nums">
            {sizeSummary} (Switch to JPG/WEBP for ≤ {config.targetMaxKb} KB)
          </span>
        </div>
      );
    }

    if (result.hitMinQualityFloor || !result.withinTargetMax) {
      return (
        <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-center text-xs font-semibold text-amber-800">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
          <span className="tabular-nums">
            {sizeSummary} (Exceeds {config.targetMaxKb} KB limit)
          </span>
        </div>
      );
    }

    return (
      <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-center text-xs font-semibold text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
        <span className="tabular-nums">
          {sizeSummary} ({config.presetId === 'custom' ? 'Ready' : `Perfect for ${presetShortLabel}`})
        </span>
      </div>
    );
  };

  const displaySrc = showOriginal
    ? loadedImage.previewUrl
    : result?.previewUrl ?? loadedImage.previewUrl;

  return (
    <div className="flex flex-col space-y-3.5">
      {/* Top Centered Green Original -> Resized KB Pill */}
      <div className="flex justify-center">{renderStatusPill()}</div>

      {/* Single Clean Studio Preview Frame with Crop Guide Brackets */}
      <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100/70 p-4 sm:h-80">
        {/* Top-left dimensions pill & top-right Crop + Compare buttons */}
        <div className="absolute top-2.5 right-2.5 left-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-700 shadow-sm ring-1 ring-slate-200/80 backdrop-blur-sm tabular-nums">
            {showOriginal
              ? `Original • ${loadedImage.width} × ${loadedImage.height} px`
              : result
                ? `${result.width} × ${result.height} px • ${formatUpper}`
                : 'Resizing...'}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCropModal}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm ring-1 transition-colors backdrop-blur-sm ${
                config.cropRect
                  ? 'bg-indigo-600 text-white ring-indigo-600'
                  : 'bg-white/90 text-slate-700 ring-slate-200/80 hover:bg-white hover:text-indigo-700'
              }`}
            >
              <Crop className="h-3 w-3" aria-hidden="true" />
              {config.cropRect ? 'Edit Crop' : 'Crop'}
            </button>

            {config.cropRect && (
              <button
                type="button"
                onClick={onClearCrop}
                title="Reset manual crop"
                className="inline-flex items-center rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-slate-600 shadow-sm ring-1 ring-slate-200/80 backdrop-blur-sm hover:bg-red-50 hover:text-red-600"
              >
                Reset Crop
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowOriginal((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm ring-1 transition-colors backdrop-blur-sm ${
                showOriginal
                  ? 'bg-slate-800 text-white ring-slate-800'
                  : 'bg-white/90 text-slate-700 ring-slate-200/80 hover:bg-white'
              }`}
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              {showOriginal ? 'Original' : 'Compare'}
            </button>
          </div>
        </div>

        {isProcessing && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/75 backdrop-blur-[2px]">
            <div className="flex items-center gap-2 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Processing...
            </div>
          </div>
        )}

        {/* Framed preview image with subtle corner brackets */}
        <div className="relative flex max-h-full max-w-full items-center justify-center p-2">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-white/90 drop-shadow-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-white/90 drop-shadow-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-white/90 drop-shadow-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-white/90 drop-shadow-sm"
          />

          <img
            src={displaySrc}
            alt={showOriginal ? 'Original photo preview' : `Resized ${formatUpper} preview`}
            className="max-h-56 max-w-full rounded-sm border border-slate-300/70 object-contain shadow-md sm:max-h-64"
          />
        </div>
      </div>

      {result?.hitMinQualityFloor && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            Minimum 5% quality is <strong>{result.sizeKb.toFixed(1)} KB</strong> (above{' '}
            <strong>{config.targetMaxKb} KB</strong>). Switch to <strong>Custom</strong> to reduce pixels or raise max KB.
          </p>
        </div>
      )}

      {/* Prominent Full-Width Download Button */}
      {result && (
        <a
          href={result.objectUrl}
          download={result.suggestedFilename}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download {formatUpper} ({Math.round(result.sizeKb)} KB)
        </a>
      )}

      {/* Subtle Footer Metadata & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        {result && (
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border border-slate-300"
              style={{ backgroundColor: result.backgroundColor }}
            />
            {result.mode === 'lossless'
              ? 'Lossless PNG'
              : `Quality ${Math.round(result.qualityUsed * 100)}%`}
            {' • '}
            BG {result.backgroundColor.toUpperCase()}
          </span>
        )}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 font-semibold text-slate-600 transition-colors hover:text-indigo-600"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Upload Another
        </button>
      </div>
    </div>
  );
};
