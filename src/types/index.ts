export type PresetId =
  | 'ibps-ssc'
  | 'exam-signature'
  | 'pan-card'
  | 'upsc-photo'
  | 'passport-photo'
  | 'custom';

export type FitMode = 'cover' | 'contain' | 'stretch';

export type BackgroundRemovalMethod = 'ai' | 'edge';

export type OutputFormat = 'jpg' | 'png' | 'webp' | 'pdf';

export interface CropRect {
  /** Normalized 0..1 coordinates relative to the original image dimensions */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExamPreset {
  id: PresetId;
  name: string;
  shortLabel: string;
  category: 'Photo' | 'Signature' | 'Custom';
  width: number;
  height: number;
  targetMinKb?: number;
  targetMaxKb: number;
  defaultFitMode: FitMode;
  description: string;
  filenameSlug: string;
}

export interface LoadedImage {
  file: File;
  name: string;
  originalSizeBytes: number;
  width: number;
  height: number;
  previewUrl: string;
  imageElement: HTMLImageElement;
}

export interface ResizeConfig {
  presetId: PresetId;
  width: number;
  height: number;
  targetMinKb?: number;
  targetMaxKb: number;
  maintainAspectRatio: boolean;
  fitMode: FitMode;
  /** Solid hex color used to fill transparent/replaced backgrounds (default #FFFFFF) */
  backgroundColor: string;
  /** When true, removes/replaces the photo's original background */
  removeBackground: boolean;
  /** 'ai' = MediaPipe portrait segmentation; 'edge' = border color flood-fill */
  bgMethod: BackgroundRemovalMethod;
  /** Sensitivity/tolerance (8..80) for background removal */
  bgTolerance: number;
  /** Optional normalized 0..1 manual crop rectangle on the original image */
  cropRect: CropRect | null;
  /** Export file format */
  outputFormat: OutputFormat;
  /** When null, binary search automatically finds the highest quality <= targetMaxKb */
  manualQuality: number | null;
}

export interface ProcessedImageResult {
  blob: Blob;
  /** Always an image object URL so <img> preview works even when outputFormat is 'pdf' */
  previewUrl: string;
  /** Object URL for the actual downloadable file (JPG, PNG, WEBP, or PDF) */
  objectUrl: string;
  outputFormat: OutputFormat;
  width: number;
  height: number;
  sizeBytes: number;
  sizeKb: number;
  qualityUsed: number;
  iterationsUsed: number;
  mode: 'auto' | 'manual' | 'lossless';
  backgroundColor: string;
  backgroundRemoved: boolean;
  withinTargetMax: boolean;
  belowRecommendedMin: boolean;
  hitMinQualityFloor: boolean;
  suggestedFilename: string;
}
