import { useCallback, useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { ImageCropModal } from './components/ImageCropModal';
import { PresetSelector } from './components/PresetSelector';
import { ResizeControls } from './components/ResizeControls';
import { ResultPreview } from './components/ResultPreview';
import { SeoContent } from './components/SeoContent';
import { FooterWithModals, LegalModalType } from './components/FooterModals';
import { EXAM_PRESETS } from './data/presets';
import {
  BackgroundRemovalMethod,
  CropRect,
  ExamPreset,
  FitMode,
  LoadedImage,
  OutputFormat,
  ProcessedImageResult,
  ResizeConfig,
} from './types';
import { loadImageFile, processAndCompressImage } from './utils/imageProcessor';

const DEFAULT_PRESET = EXAM_PRESETS[0]; // IBPS / SSC Photo

export function App() {
  const [loadedImage, setLoadedImage] = useState<LoadedImage | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);

  const [config, setConfig] = useState<ResizeConfig>({
    presetId: DEFAULT_PRESET.id,
    width: DEFAULT_PRESET.width,
    height: DEFAULT_PRESET.height,
    targetMinKb: DEFAULT_PRESET.targetMinKb,
    targetMaxKb: DEFAULT_PRESET.targetMaxKb,
    maintainAspectRatio: true,
    fitMode: DEFAULT_PRESET.defaultFitMode,
    backgroundColor: '#FFFFFF',
    removeBackground: false,
    bgMethod: 'ai',
    bgTolerance: 32,
    cropRect: null,
    outputFormat: 'jpg',
    manualQuality: null,
  });

  const [result, setResult] = useState<ProcessedImageResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<LegalModalType>(null);

  // Track previous object URLs to clean up browser memory reliably
  const resultUrlRef = useRef<string | null>(null);
  const resultPreviewUrlRef = useRef<string | null>(null);
  const loadedPreviewUrlRef = useRef<string | null>(null);
  const processTokenRef = useRef(0);

  const revokeResultUrls = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    if (resultPreviewUrlRef.current) {
      URL.revokeObjectURL(resultPreviewUrlRef.current);
      resultPreviewUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeResultUrls();
      if (loadedPreviewUrlRef.current) URL.revokeObjectURL(loadedPreviewUrlRef.current);
    };
  }, [revokeResultUrls]);

  const handleFileSelect = useCallback(async (file: File) => {
    setUploadError(null);
    setIsLoadingFile(true);

    try {
      const nextLoaded = await loadImageFile(file);

      if (loadedPreviewUrlRef.current) {
        URL.revokeObjectURL(loadedPreviewUrlRef.current);
      }
      loadedPreviewUrlRef.current = nextLoaded.previewUrl;

      setLoadedImage(nextLoaded);

      // If currently in Custom Mode with Maintain Aspect Ratio, sync custom dims reasonably
      setConfig((prev) => {
        if (prev.presetId !== 'custom' || !prev.maintainAspectRatio) {
          return { ...prev, cropRect: null, manualQuality: null };
        }
        const ratio = nextLoaded.width / nextLoaded.height;
        return {
          ...prev,
          height: Math.max(10, Math.round(prev.width / ratio)),
          cropRect: null,
          manualQuality: null,
        };
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load the selected image.'
      );
    } finally {
      setIsLoadingFile(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    processTokenRef.current += 1;

    if (loadedPreviewUrlRef.current) {
      URL.revokeObjectURL(loadedPreviewUrlRef.current);
      loadedPreviewUrlRef.current = null;
    }
    revokeResultUrls();

    setLoadedImage(null);
    setResult(null);
    setUploadError(null);
    setIsProcessing(false);
    setIsCropModalOpen(false);
    setConfig((prev) => ({ ...prev, cropRect: null, manualQuality: null }));
  }, []);

  const handleSelectPreset = useCallback(
    (preset: ExamPreset) => {
      setConfig((prev) => {
        if (preset.id === 'custom') {
          const customWidth = prev.presetId === 'custom' ? prev.width : 300;
          const customHeight =
            prev.presetId === 'custom'
              ? prev.height
              : loadedImage
                ? Math.max(
                    10,
                    Math.round((customWidth * loadedImage.height) / loadedImage.width)
                  )
                : 300;

          return {
            ...prev,
            presetId: 'custom',
            width: customWidth,
            height: customHeight,
            targetMinKb: undefined,
            targetMaxKb: prev.presetId === 'custom' ? prev.targetMaxKb : 50,
            maintainAspectRatio: true,
            fitMode: prev.presetId === 'custom' ? prev.fitMode : 'stretch',
            manualQuality: null,
          };
        }

        return {
          ...prev,
          presetId: preset.id,
          width: preset.width,
          height: preset.height,
          targetMinKb: preset.targetMinKb,
          targetMaxKb: preset.targetMaxKb,
          maintainAspectRatio: true,
          fitMode: preset.defaultFitMode,
          bgMethod: preset.category === 'Signature' ? 'edge' : 'ai',
          manualQuality: null,
        };
      });
    },
    [loadedImage]
  );

  const handleChangeWidth = useCallback(
    (rawWidth: number) => {
      const nextWidth = Math.max(1, Math.min(5000, Math.round(rawWidth || 1)));
      setConfig((prev) => {
        if (!prev.maintainAspectRatio || !loadedImage) {
          return { ...prev, width: nextWidth };
        }
        const aspect = loadedImage.width / loadedImage.height;
        const nextHeight = Math.max(1, Math.min(5000, Math.round(nextWidth / aspect)));
        return { ...prev, width: nextWidth, height: nextHeight };
      });
    },
    [loadedImage]
  );

  const handleChangeHeight = useCallback(
    (rawHeight: number) => {
      const nextHeight = Math.max(1, Math.min(5000, Math.round(rawHeight || 1)));
      setConfig((prev) => {
        if (!prev.maintainAspectRatio || !loadedImage) {
          return { ...prev, height: nextHeight };
        }
        const aspect = loadedImage.width / loadedImage.height;
        const nextWidth = Math.max(1, Math.min(5000, Math.round(nextHeight * aspect)));
        return { ...prev, width: nextWidth, height: nextHeight };
      });
    },
    [loadedImage]
  );

  const handleChangeTargetMaxKb = useCallback((rawKb: number) => {
    const safeKb = Math.max(2, Math.min(5000, Math.round(rawKb || 2)));
    setConfig((prev) => ({ ...prev, targetMaxKb: safeKb, manualQuality: null }));
  }, []);

  const handleToggleAspectRatio = useCallback(() => {
    setConfig((prev) => {
      const nextMaintain = !prev.maintainAspectRatio;
      if (nextMaintain && loadedImage) {
        const aspect = loadedImage.width / loadedImage.height;
        return {
          ...prev,
          maintainAspectRatio: true,
          height: Math.max(1, Math.round(prev.width / aspect)),
        };
      }
      return { ...prev, maintainAspectRatio: nextMaintain };
    });
  }, [loadedImage]);

  const handleChangeFitMode = useCallback((fitMode: FitMode) => {
    setConfig((prev) => ({ ...prev, fitMode }));
  }, []);

  const handleChangeBackgroundColor = useCallback((backgroundColor: string) => {
    setConfig((prev) => ({ ...prev, backgroundColor }));
  }, []);

  const handleToggleRemoveBackground = useCallback(() => {
    setConfig((prev) => ({ ...prev, removeBackground: !prev.removeBackground }));
  }, []);

  const handleChangeBgMethod = useCallback((bgMethod: BackgroundRemovalMethod) => {
    setConfig((prev) => ({ ...prev, bgMethod }));
  }, []);

  const handleChangeBgTolerance = useCallback((bgTolerance: number) => {
    setConfig((prev) => ({ ...prev, bgTolerance }));
  }, []);

  const handleChangeOutputFormat = useCallback((outputFormat: OutputFormat) => {
    setConfig((prev) => ({ ...prev, outputFormat }));
  }, []);

  const handleApplyCrop = useCallback((cropRect: CropRect | null) => {
    setConfig((prev) => ({ ...prev, cropRect }));
  }, []);

  const handleChangeManualQuality = useCallback((manualQuality: number | null) => {
    setConfig((prev) => ({ ...prev, manualQuality }));
  }, []);

  // Re-run HTML5 Canvas resize & binary search compression whenever image or config changes
  useEffect(() => {
    if (!loadedImage) return;

    const currentToken = ++processTokenRef.current;
    setIsProcessing(true);

    const activePreset = EXAM_PRESETS.find((p) => p.id === config.presetId);
    const filenameSlug =
      activePreset?.id === 'custom'
        ? `${config.width}x${config.height}`
        : activePreset?.filenameSlug ?? 'form-photo';

    const timer = window.setTimeout(async () => {
      try {
        const processed = await processAndCompressImage({
          image: loadedImage.imageElement,
          targetWidth: config.width,
          targetHeight: config.height,
          targetMinKb: config.targetMinKb,
          targetMaxKb: config.targetMaxKb,
          fitMode: config.fitMode,
          backgroundColor: config.backgroundColor,
          removeBackground: config.removeBackground,
          bgMethod: config.bgMethod,
          bgTolerance: config.bgTolerance,
          cropRect: config.cropRect,
          outputFormat: config.outputFormat,
          manualQuality: config.manualQuality,
          filenameSlug,
        });

        if (currentToken !== processTokenRef.current) {
          URL.revokeObjectURL(processed.objectUrl);
          if (processed.previewUrl !== processed.objectUrl) {
            URL.revokeObjectURL(processed.previewUrl);
          }
          return;
        }

        revokeResultUrls();
        resultUrlRef.current = processed.objectUrl;
        resultPreviewUrlRef.current =
          processed.previewUrl !== processed.objectUrl ? processed.previewUrl : null;
        setResult(processed);
      } catch (err) {
        if (currentToken === processTokenRef.current) {
          setUploadError(
            err instanceof Error ? err.message : 'Failed to compress image.'
          );
        }
      } finally {
        if (currentToken === processTokenRef.current) {
          setIsProcessing(false);
        }
      }
    }, 60);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadedImage, config]);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/70 via-slate-50 to-slate-50">
      <Header />

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 pt-4 pb-12 sm:px-6 sm:pt-5">
        {/* Ultra-Compact Hero Header so tool sits immediately above the fold */}
        <section className="mb-4 text-center sm:mb-5">
          <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/95 px-3 py-1 text-[11px] font-semibold text-emerald-800 shadow-sm">
              <Lock className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>100% Private: Processed locally in your browser — never uploaded.</span>
            </div>

            <span className="inline-flex items-center rounded-full bg-[#FAF0B5] px-3.5 py-1 text-[11px] font-extrabold tracking-tight text-[#785B00] shadow-sm">
              Free · No sign-up needed
            </span>
          </div>

          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Exam &amp; Job Form{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              Photo &amp; Signature Resizer
            </span>
          </h1>
          <p className="mx-auto mt-1 max-w-2xl text-xs text-slate-600 sm:text-sm">
            Exact pixels, AI background color change, and target KB compression for IBPS, SSC, UPSC, PAN Card &amp; Passport.
          </p>
        </section>

        {/* <!-- Google AdSense Ad Unit Placeholder: Top Responsive Leaderboard --> */}

        {/* Core Resizer Workspace */}
        <section id="resizer-tool" aria-label="Photo and signature resizer tool">
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg shadow-slate-200/50 sm:rounded-3xl">
            {!loadedImage ? (
              <div className="space-y-5 p-4 sm:p-6">
                <ImageUploader
                  loadedImage={loadedImage}
                  error={uploadError}
                  isLoading={isLoadingFile}
                  onFileSelect={handleFileSelect}
                  onReset={handleReset}
                />

                <PresetSelector
                  selectedPresetId={config.presetId}
                  onSelectPreset={handleSelectPreset}
                />
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    handleFileSelect(file);
                  }
                }}
                className="grid grid-cols-1 divide-y divide-slate-200/80 lg:grid-cols-2 lg:divide-x lg:divide-y-0"
              >
                {/* Left Column: Green Status Pill + Framed Preview + Prominent Download Button */}
                <div className="min-w-0 space-y-3 p-4 sm:p-6">
                  {uploadError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
                    >
                      {uploadError}
                    </div>
                  )}
                  <ResultPreview
                    loadedImage={loadedImage}
                    result={result}
                    config={config}
                    isProcessing={isProcessing}
                    onOpenCropModal={() => setIsCropModalOpen(true)}
                    onClearCrop={() => handleApplyCrop(null)}
                    onReset={handleReset}
                  />
                </div>

                {/* Right Column: Search Bar + 3x2 Presets + Background Swatches + Advanced Settings */}
                <div className="min-w-0 space-y-4 p-4 sm:p-6">
                  <PresetSelector
                    selectedPresetId={config.presetId}
                    onSelectPreset={handleSelectPreset}
                  />

                  <ResizeControls
                    config={config}
                    loadedImage={loadedImage}
                    effectiveQuality={result?.qualityUsed ?? 0.9}
                    resultSizeKb={result?.sizeKb ?? null}
                    withinTargetMax={result?.withinTargetMax ?? true}
                    isProcessing={isProcessing}
                    onChangeWidth={handleChangeWidth}
                    onChangeHeight={handleChangeHeight}
                    onChangeTargetMaxKb={handleChangeTargetMaxKb}
                    onToggleAspectRatio={handleToggleAspectRatio}
                    onChangeFitMode={handleChangeFitMode}
                    onChangeBackgroundColor={handleChangeBackgroundColor}
                    onToggleRemoveBackground={handleToggleRemoveBackground}
                    onChangeBgMethod={handleChangeBgMethod}
                    onChangeBgTolerance={handleChangeBgTolerance}
                    onChangeOutputFormat={handleChangeOutputFormat}
                    onChangeManualQuality={handleChangeManualQuality}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SEO Content, Size Guide & FAQ */}
        <div className="mt-14">
          <SeoContent onApplyPreset={handleSelectPreset} />
        </div>
      </main>

      <FooterWithModals activeModal={activeModal} onOpenModal={setActiveModal} />

      {loadedImage && (
        <ImageCropModal
          isOpen={isCropModalOpen}
          loadedImage={loadedImage}
          initialCrop={config.cropRect}
          targetWidth={config.width}
          targetHeight={config.height}
          onApplyCrop={handleApplyCrop}
          onClose={() => setIsCropModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
