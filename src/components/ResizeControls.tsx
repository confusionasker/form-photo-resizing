import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  FileText,
  Link2,
  Link2Off,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  BackgroundRemovalMethod,
  FitMode,
  LoadedImage,
  OutputFormat,
  ResizeConfig,
} from '../types';

interface ResizeControlsProps {
  config: ResizeConfig;
  loadedImage: LoadedImage | null;
  effectiveQuality: number;
  resultSizeKb: number | null;
  withinTargetMax: boolean;
  isProcessing: boolean;
  onChangeWidth: (width: number) => void;
  onChangeHeight: (height: number) => void;
  onChangeTargetMaxKb: (kb: number) => void;
  onToggleAspectRatio: () => void;
  onChangeFitMode: (mode: FitMode) => void;
  onChangeBackgroundColor: (hexColor: string) => void;
  onToggleRemoveBackground: () => void;
  onChangeBgMethod: (method: BackgroundRemovalMethod) => void;
  onChangeBgTolerance: (tolerance: number) => void;
  onChangeOutputFormat: (format: OutputFormat) => void;
  onChangeManualQuality: (quality: number | null) => void;
}

const FIT_MODE_OPTIONS: { value: FitMode; label: string; hint: string }[] = [
  { value: 'cover', label: 'Fill (Crop)', hint: 'Fills frame' },
  { value: 'contain', label: 'Fit (Pad)', hint: 'No cropping' },
  { value: 'stretch', label: 'Stretch', hint: 'Exact W × H' },
];

const BG_COLOR_PRESETS = [
  { hex: '#FFFFFF', label: 'White' },
  { hex: '#DBEAFE', label: 'Light Blue' },
  { hex: '#F3F4F6', label: 'Off-White' },
];

const OUTPUT_FORMAT_OPTIONS: { value: OutputFormat; label: string; hint: string }[] = [
  { value: 'jpg', label: 'JPG / JPEG', hint: 'Exam std' },
  { value: 'png', label: 'PNG', hint: 'Lossless' },
  { value: 'webp', label: 'WEBP', hint: 'Compact' },
  { value: 'pdf', label: 'PDF', hint: 'Document' },
];

export const ResizeControls: React.FC<ResizeControlsProps> = ({
  config,
  loadedImage,
  effectiveQuality,
  resultSizeKb,
  withinTargetMax,
  isProcessing,
  onChangeWidth,
  onChangeHeight,
  onChangeTargetMaxKb,
  onToggleAspectRatio,
  onChangeFitMode,
  onChangeBackgroundColor,
  onToggleRemoveBackground,
  onChangeBgMethod,
  onChangeBgTolerance,
  onChangeOutputFormat,
  onChangeManualQuality,
}) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const isCustom = config.presetId === 'custom';
  const isLosslessPng = config.outputFormat === 'png';
  const isManualQuality = !isLosslessPng && config.manualQuality !== null;
  const displayQualityPercent = isLosslessPng
    ? 100
    : Math.round((isManualQuality ? config.manualQuality! : effectiveQuality) * 100);

  return (
    <div className="space-y-4">
      {/* Custom Dimensions Panel (shown immediately when Custom Size is active) */}
      {isCustom && (
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3 sm:grid-cols-4 sm:items-end">
          <div>
            <label
              htmlFor="custom-width"
              className="block text-[11px] font-bold text-slate-700"
            >
              Width (px)
            </label>
            <input
              id="custom-width"
              type="number"
              min={10}
              max={5000}
              value={config.width || ''}
              onChange={(e) => onChangeWidth(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="custom-height"
              className="block text-[11px] font-bold text-slate-700"
            >
              Height (px)
            </label>
            <input
              id="custom-height"
              type="number"
              min={10}
              max={5000}
              value={config.height || ''}
              onChange={(e) => onChangeHeight(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="custom-max-kb"
              className="block text-[11px] font-bold text-slate-700"
            >
              Max Size (KB)
            </label>
            <input
              id="custom-max-kb"
              type="number"
              min={2}
              max={5000}
              value={config.targetMaxKb || ''}
              onChange={(e) => onChangeTargetMaxKb(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={onToggleAspectRatio}
              aria-pressed={config.maintainAspectRatio}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition-all ${
                config.maintainAspectRatio
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {config.maintainAspectRatio ? (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Link2Off className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {config.maintainAspectRatio ? 'Ratio Locked' : 'Free Ratio'}
            </button>
          </div>
        </div>
      )}

      {/* Quick Background Color Swatches (Clean Row matching reference) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900">Background Color</span>

          <button
            type="button"
            role="switch"
            aria-checked={config.removeBackground}
            onClick={onToggleRemoveBackground}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
              config.removeBackground
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:text-indigo-700'
            }`}
          >
            <Wand2 className="h-3 w-3" aria-hidden="true" />
            <span>{config.removeBackground ? 'AI Replace: ON' : 'Replace Photo BG'}</span>
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {BG_COLOR_PRESETS.map((swatch) => {
            const isActive =
              config.backgroundColor.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => onChangeBackgroundColor(swatch.hex)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'border-indigo-600 bg-white text-slate-900 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full border border-slate-300"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.label}</span>
              </button>
            );
          })}

          <label
            htmlFor="custom-bg-color"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300"
          >
            <input
              id="custom-bg-color"
              type="color"
              value={config.backgroundColor}
              onChange={(e) => onChangeBackgroundColor(e.target.value)}
              className="h-4 w-4 cursor-pointer rounded-full border-0 bg-transparent p-0"
              aria-label="Pick custom background color"
            />
            <span>Custom</span>
          </label>
        </div>

        {config.removeBackground && (
          <div className="mt-3 space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700">
                <Sparkles className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                AI Cutout Mode
              </span>
              <div className="inline-flex rounded-lg border border-indigo-200/80 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeBgMethod('ai')}
                  aria-pressed={config.bgMethod === 'ai'}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    config.bgMethod === 'ai'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-700'
                  }`}
                >
                  AI Portrait
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBgMethod('edge')}
                  aria-pressed={config.bgMethod === 'edge'}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    config.bgMethod === 'edge'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-700'
                  }`}
                >
                  Plain Wall / Sign
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label htmlFor="bg-tolerance-slider" className="font-bold text-slate-700">
                  {config.bgMethod === 'ai' ? 'Edge Tightness:' : 'Sensitivity:'}{' '}
                  <span className="text-indigo-700 tabular-nums">{config.bgTolerance}</span>
                </label>
                <span className="text-slate-400">100% browser-only</span>
              </div>
              <input
                id="bg-tolerance-slider"
                type="range"
                min={8}
                max={80}
                step={1}
                value={config.bgTolerance}
                onChange={(e) => onChangeBgTolerance(Number(e.target.value))}
                className="mt-1 h-2 w-full cursor-pointer rounded-lg bg-indigo-100"
              />
            </div>
          </div>
        )}
      </div>

      {/* Collapsed "Advanced Settings (Quality, Framing & Format)" Accordion */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100/90">
        <button
          type="button"
          onClick={() => setIsAdvancedOpen((prev) => !prev)}
          aria-expanded={isAdvancedOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-200/50 focus:outline-none"
        >
          <span className="text-xs font-bold text-slate-800 sm:text-[13px]">
            Advanced Settings (Quality, Framing &amp; Format)
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-600 transition-transform duration-200 ${
              isAdvancedOpen ? 'rotate-180 text-indigo-600' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {isAdvancedOpen && (
          <div className="space-y-4 border-t border-slate-200/80 bg-white p-4">
            {/* Framing Mode */}
            <div>
              <span className="block text-xs font-bold text-slate-700">
                Framing Mode
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FIT_MODE_OPTIONS.map((option) => {
                  const active = config.fitMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => onChangeFitMode(option.value)}
                      aria-pressed={active}
                      className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/90 text-indigo-950 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-indigo-300 hover:bg-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{option.label}</div>
                      <div className="text-[10px] text-slate-500">{option.hint}</div>
                    </button>
                  );
                })}
              </div>
              {loadedImage && config.presetId === 'custom' && config.maintainAspectRatio && (
                <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                  Locked to original aspect ratio ({(loadedImage.width / loadedImage.height).toFixed(2)}:1)
                </p>
              )}
            </div>

            {/* Quality Slider */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="quality-slider"
                  className="text-xs font-bold text-slate-700"
                >
                  Compression Quality
                </label>

                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-extrabold text-indigo-700 tabular-nums">
                    {isLosslessPng
                      ? '100% Lossless'
                      : `${displayQualityPercent}% ${isManualQuality ? 'Manual' : 'Auto'}`}
                  </span>
                  {isManualQuality && (
                    <button
                      type="button"
                      onClick={() => onChangeManualQuality(null)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Auto KB
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 flex items-center gap-3">
                <span className="text-[11px] font-semibold text-slate-400">5%</span>
                <input
                  id="quality-slider"
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  disabled={isLosslessPng}
                  value={displayQualityPercent}
                  onChange={(e) => onChangeManualQuality(Number(e.target.value) / 100)}
                  className={`h-2 w-full rounded-lg bg-slate-200 ${
                    isLosslessPng ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                  }`}
                />
                <span className="text-[11px] font-semibold text-slate-400">100%</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">
                  {isLosslessPng
                    ? 'PNG is lossless. Switch to JPG, WEBP, or PDF for exact KB targeting.'
                    : isManualQuality
                      ? 'Manual quality active. Click "Auto KB" to target exact KB automatically.'
                      : `Auto binary search picks highest visual quality strictly ≤ ${config.targetMaxKb} KB.`}
                </p>

                {resultSizeKb !== null && (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      withinTargetMax
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                    }`}
                  >
                    {isProcessing
                      ? 'Calculating KB...'
                      : `Compressed: ${resultSizeKb.toFixed(1)} KB`}
                  </span>
                )}
              </div>
            </div>

            {/* Download File Format */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <FileText className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>Download File Format</span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {OUTPUT_FORMAT_OPTIONS.map((fmt) => {
                  const active = config.outputFormat === fmt.value;
                  return (
                    <button
                      key={fmt.value}
                      type="button"
                      onClick={() => onChangeOutputFormat(fmt.value)}
                      aria-pressed={active}
                      className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/90 text-indigo-950 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-indigo-300 hover:bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-extrabold">{fmt.label}</div>
                        <div className="text-[10px] text-slate-500">{fmt.hint}</div>
                      </div>
                      {active && (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
