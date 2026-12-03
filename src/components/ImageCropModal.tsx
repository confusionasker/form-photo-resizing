import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Crop, Lock, RotateCcw, Unlock, X } from 'lucide-react';
import { CropRect, LoadedImage } from '../types';

interface ImageCropModalProps {
  isOpen: boolean;
  loadedImage: LoadedImage;
  initialCrop: CropRect | null;
  targetWidth: number;
  targetHeight: number;
  onApplyCrop: (crop: CropRect | null) => void;
  onClose: () => void;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';

const FULL_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };
const MIN_NORM = 0.08;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function fitAspectCentered(
  current: CropRect,
  imgW: number,
  imgH: number,
  targetW: number,
  targetH: number
): CropRect {
  const targetRatio = targetW / Math.max(1, targetH);
  const imgRatio = imgW / Math.max(1, imgH);
  // In normalized space: normW / normH = targetRatio / imgRatio
  const normRatio = targetRatio / imgRatio;

  const cx = current.x + current.width / 2;
  const cy = current.y + current.height / 2;

  let nextW = current.width;
  let nextH = nextW / normRatio;

  if (nextH > 1) {
    nextH = 1;
    nextW = nextH * normRatio;
  }
  if (nextW > 1) {
    nextW = 1;
    nextH = nextW / normRatio;
  }

  nextW = Math.max(MIN_NORM, Math.min(1, nextW));
  nextH = Math.max(MIN_NORM, Math.min(1, nextH));

  const nextX = clamp(cx - nextW / 2, 0, 1 - nextW);
  const nextY = clamp(cy - nextH / 2, 0, 1 - nextH);

  return { x: nextX, y: nextY, width: nextW, height: nextH };
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  isOpen,
  loadedImage,
  initialCrop,
  targetWidth,
  targetHeight,
  onApplyCrop,
  onClose,
}) => {
  const [draftCrop, setDraftCrop] = useState<CropRect>(initialCrop ?? FULL_CROP);
  const [lockAspect, setLockAspect] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftCrop(initialCrop ?? FULL_CROP);
    setLockAspect(false);
  }, [isOpen, initialCrop]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleToggleLockAspect = () => {
    setLockAspect((prev) => {
      const next = !prev;
      if (next) {
        setDraftCrop((curr) =>
          fitAspectCentered(
            curr,
            loadedImage.width,
            loadedImage.height,
            targetWidth,
            targetHeight
          )
        );
      }
      return next;
    });
  };

  const startDrag = useCallback(
    (handle: DragHandle) => (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current = {
        handle,
        startX: e.clientX,
        startY: e.clientY,
        startCrop: draftCrop,
      };
    },
    [draftCrop]
  );

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      const stage = stageRef.current;
      if (!drag || !stage) return;

      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      const s = drag.startCrop;

      if (drag.handle === 'move') {
        const nextX = clamp(s.x + dx, 0, 1 - s.width);
        const nextY = clamp(s.y + dy, 0, 1 - s.height);
        setDraftCrop({ ...s, x: nextX, y: nextY });
        return;
      }

      let left = s.x;
      let top = s.y;
      let right = s.x + s.width;
      let bottom = s.y + s.height;

      if (drag.handle.includes('w')) {
        left = clamp(s.x + dx, 0, right - MIN_NORM);
      }
      if (drag.handle.includes('e')) {
        right = clamp(s.x + s.width + dx, left + MIN_NORM, 1);
      }
      if (drag.handle.includes('n')) {
        top = clamp(s.y + dy, 0, bottom - MIN_NORM);
      }
      if (drag.handle.includes('s')) {
        bottom = clamp(s.y + s.height + dy, top + MIN_NORM, 1);
      }

      let nextW = right - left;
      let nextH = bottom - top;

      if (lockAspect) {
        const targetRatio = targetWidth / Math.max(1, targetHeight);
        const imgRatio = loadedImage.width / Math.max(1, loadedImage.height);
        const normRatio = targetRatio / imgRatio;

        if (drag.handle === 'n' || drag.handle === 's') {
          nextW = nextH * normRatio;
          if (left + nextW > 1) {
            nextW = 1 - left;
            nextH = nextW / normRatio;
          }
          if (drag.handle === 'n') top = bottom - nextH;
          else bottom = top + nextH;
        } else {
          nextH = nextW / normRatio;
          if (drag.handle.includes('n')) {
            if (bottom - nextH < 0) {
              nextH = bottom;
              nextW = nextH * normRatio;
            }
            top = bottom - nextH;
          } else {
            if (top + nextH > 1) {
              nextH = 1 - top;
              nextW = nextH * normRatio;
            }
            bottom = top + nextH;
          }
          if (drag.handle.includes('w')) {
            left = right - nextW;
          } else {
            right = left + nextW;
          }
        }
      }

      setDraftCrop({
        x: clamp(left, 0, 1 - MIN_NORM),
        y: clamp(top, 0, 1 - MIN_NORM),
        width: clamp(right - left, MIN_NORM, 1),
        height: clamp(bottom - top, MIN_NORM, 1),
      });
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isOpen, lockAspect, loadedImage.width, loadedImage.height, targetWidth, targetHeight]);

  if (!isOpen) return null;

  const cropPxW = Math.round(draftCrop.width * loadedImage.width);
  const cropPxH = Math.round(draftCrop.height * loadedImage.height);

  const handleConfirm = () => {
    const isFull =
      draftCrop.x <= 0.002 &&
      draftCrop.y <= 0.002 &&
      draftCrop.width >= 0.996 &&
      draftCrop.height >= 0.996;
    onApplyCrop(isFull ? null : draftCrop);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 id="crop-modal-title" className="text-sm font-extrabold text-slate-900 sm:text-base">
              Crop Photo or Signature
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close crop editor"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleLockAspect}
              aria-pressed={lockAspect}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                lockAspect
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
              }`}
            >
              {lockAspect ? (
                <Lock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              )}
              {lockAspect
                ? `Locked (${targetWidth}×${targetHeight})`
                : `Match Preset Ratio (${targetWidth}×${targetHeight})`}
            </button>

            <button
              type="button"
              onClick={() => setDraftCrop(FULL_CROP)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset Full
            </button>
          </div>

          <span className="rounded-md bg-white px-2 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 tabular-nums">
            Selection: {cropPxW} × {cropPxH} px
          </span>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex flex-1 items-center justify-center overflow-hidden bg-slate-900/95 p-4 select-none sm:p-6">
          <div
            ref={stageRef}
            className="relative inline-block max-h-[55vh] max-w-full overflow-hidden touch-none"
          >
            <img
              src={loadedImage.previewUrl}
              alt="Crop source"
              draggable={false}
              className="block max-h-[55vh] max-w-full object-contain pointer-events-none select-none"
            />

            {/* Crop Selection Box */}
            <div
              onPointerDown={startDrag('move')}
              style={{
                left: `${draftCrop.x * 100}%`,
                top: `${draftCrop.y * 100}%`,
                width: `${draftCrop.width * 100}%`,
                height: `${draftCrop.height * 100}%`,
                boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
              }}
              className="absolute cursor-move border-2 border-white touch-none"
            >
              {/* Rule of Thirds Grid */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                <div className="border-r border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-b border-white/30" />
                <div className="border-r border-white/30" />
                <div className="border-r border-white/30" />
                <div />
              </div>

              {/* 4 Corner Handles */}
              <button
                type="button"
                aria-label="Resize top-left corner"
                onPointerDown={startDrag('nw')}
                className="absolute -top-2 -left-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-indigo-600 bg-white shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize top-right corner"
                onPointerDown={startDrag('ne')}
                className="absolute -top-2 -right-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-indigo-600 bg-white shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize bottom-left corner"
                onPointerDown={startDrag('sw')}
                className="absolute -bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-indigo-600 bg-white shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize bottom-right corner"
                onPointerDown={startDrag('se')}
                className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-indigo-600 bg-white shadow touch-none"
              />

              {/* 4 Edge Handles */}
              <button
                type="button"
                aria-label="Resize top edge"
                onPointerDown={startDrag('n')}
                className="absolute -top-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 cursor-ns-resize rounded-full border border-indigo-600 bg-white shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize bottom edge"
                onPointerDown={startDrag('s')}
                className="absolute -bottom-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 cursor-ns-resize rounded-full border border-indigo-600 bg-white shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize left edge"
                onPointerDown={startDrag('w')}
                className="absolute top-1/2 -left-1.5 h-7 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-indigo-600 bg-white shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize right edge"
                onPointerDown={startDrag('e')}
                className="absolute top-1/2 -right-1.5 h-7 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-indigo-600 bg-white shadow touch-none"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-center text-[11px] text-slate-500 sm:text-left">
            Drag corners/edges to crop, or drag inside to reposition.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Apply Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
