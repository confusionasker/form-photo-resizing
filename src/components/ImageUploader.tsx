import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  ImagePlus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { LoadedImage } from '../types';
import { formatFileSize } from '../utils/imageProcessor';

interface ImageUploaderProps {
  loadedImage: LoadedImage | null;
  error: string | null;
  isLoading: boolean;
  onFileSelect: (file: File) => void;
  onReset: () => void;
}

const ACCEPTED_TYPES =
  '.jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf';

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  loadedImage,
  error,
  isLoading,
  onFileSelect,
  onReset,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        onChange={handleInputChange}
        className="hidden"
        aria-label="Upload photo, signature image, or PDF"
      />

      {!loadedImage ? (
        <div
          role="button"
          tabIndex={0}
          onClick={openFilePicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openFilePicker();
            }
          }}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:py-12 ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/90 shadow-inner ring-4 ring-indigo-500/10'
              : 'border-indigo-200/80 bg-gradient-to-b from-slate-50/90 to-indigo-50/30 hover:border-indigo-400 hover:from-indigo-50/40 hover:to-indigo-50/60'
          }`}
        >
          <div
            className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 ${
              isDragging
                ? 'bg-indigo-600 text-white shadow-indigo-500/30'
                : 'bg-white text-indigo-600 ring-1 ring-indigo-100 shadow-indigo-100/80'
            }`}
          >
            {isLoading ? (
              <RefreshCw className="h-7 w-7 animate-spin" aria-hidden="true" />
            ) : (
              <UploadCloud className="h-8 w-8" aria-hidden="true" />
            )}
          </div>

          <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            {isDragging
              ? 'Drop your photo, signature, or PDF here'
              : 'Upload your photo, signature, or PDF'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Drag &amp; drop here, or click to browse from your phone or computer
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openFilePicker();
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition-all hover:from-indigo-700 hover:to-violet-700 hover:shadow-lg hover:shadow-indigo-500/30 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            Select Image / PDF
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-500">
            <span className="rounded-md bg-white/90 px-2 py-0.5 ring-1 ring-slate-200/80">
              JPG / JPEG
            </span>
            <span className="rounded-md bg-white/90 px-2 py-0.5 ring-1 ring-slate-200/80">
              PNG
            </span>
            <span className="rounded-md bg-white/90 px-2 py-0.5 ring-1 ring-slate-200/80">
              WEBP
            </span>
            <span className="rounded-md bg-white/90 px-2 py-0.5 ring-1 ring-slate-200/80">
              PDF
            </span>
          </div>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`flex flex-col justify-between gap-4 rounded-2xl border p-3.5 transition-all sm:flex-row sm:items-center sm:px-4 ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-emerald-200/80 bg-gradient-to-r from-emerald-50/50 via-white to-slate-50/70'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <img
                src={loadedImage.previewUrl}
                alt="Original uploaded preview"
                className="h-full w-full object-contain"
              />
              <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-tl-lg bg-emerald-500 text-white">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <FileImage className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                <p className="truncate text-sm font-bold text-slate-900">
                  {loadedImage.name}
                </p>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 tabular-nums">
                  {loadedImage.width} × {loadedImage.height} px
                </span>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 tabular-nums">
                  {formatFileSize(loadedImage.originalSizeBytes)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700 sm:flex-none"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Change Image
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:flex-none"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
