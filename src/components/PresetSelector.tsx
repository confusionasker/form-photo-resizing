import React, { useMemo, useState } from 'react';
import {
  Check,
  FileBadge2,
  IdCard,
  PenLine,
  Search,
  SlidersHorizontal,
  UserCheck,
  UserSquare2,
  X,
} from 'lucide-react';
import { EXAM_PRESETS } from '../data/presets';
import { ExamPreset, PresetId } from '../types';

interface PresetSelectorProps {
  selectedPresetId: PresetId;
  onSelectPreset: (preset: ExamPreset) => void;
  showSearch?: boolean;
}

const PRESET_SEARCH_ALIASES: Record<PresetId, string> = {
  'ibps-ssc': 'ibps po clerk rrb ssc cgl chsl mts gd photo 200x230 20kb 50kb',
  'exam-signature': 'signature sign 140x60 10kb 20kb ibps ssc upsc',
  'pan-card': 'pan card nsdl utiitsl 213x213 20kb 50kb',
  'upsc-photo': 'upsc cse nda cds 350x350 20kb 300kb',
  'passport-photo': 'passport seva visa 413x531 50kb 200kb',
  custom: 'custom manual size width height kb ratio',
};

export const PresetSelector: React.FC<PresetSelectorProps> = ({
  selectedPresetId,
  onSelectPreset,
  showSearch = true,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return EXAM_PRESETS;
    return EXAM_PRESETS.filter((preset) => {
      const haystack = `${preset.name} ${preset.shortLabel} ${preset.category} ${preset.description} ${PRESET_SEARCH_ALIASES[preset.id]}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery]);

  const renderPresetIcon = (preset: ExamPreset) => {
    if (preset.id === 'exam-signature') {
      return (
        <div className="flex h-9 items-center justify-center rounded-lg bg-amber-50 px-3 text-amber-900 ring-1 ring-amber-200/70">
          <PenLine className="mr-1 h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
          <span className="font-serif text-xs italic font-semibold tracking-wide">
            Signature
          </span>
        </div>
      );
    }

    const iconClass = 'h-4 w-4 text-indigo-600';
    let IconEl = <UserSquare2 className={iconClass} aria-hidden="true" />;
    if (preset.id === 'pan-card') {
      IconEl = <IdCard className={iconClass} aria-hidden="true" />;
    } else if (preset.id === 'upsc-photo') {
      IconEl = <UserCheck className={iconClass} aria-hidden="true" />;
    } else if (preset.id === 'passport-photo') {
      IconEl = <FileBadge2 className={iconClass} aria-hidden="true" />;
    } else if (preset.id === 'custom') {
      IconEl = <SlidersHorizontal className={iconClass} aria-hidden="true" />;
    }

    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 ring-1 ring-indigo-100">
        {IconEl}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {showSearch && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exam or size preset..."
            aria-label="Search exam or size preset"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear preset search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {filteredPresets.length > 0 ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {filteredPresets.map((preset) => {
            const isSelected = preset.id === selectedPresetId;

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                aria-pressed={isSelected}
                className={`group relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-2.5 py-3.5 text-center transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${
                  isSelected
                    ? 'border-2 border-indigo-600 bg-white shadow-sm ring-1 ring-indigo-600/15'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/70'
                }`}
              >
                {isSelected && (
                  <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}

                <div className="mb-2 flex items-center justify-center">
                  {renderPresetIcon(preset)}
                </div>

                <span className="w-full truncate text-xs font-bold text-slate-900 sm:text-[13px]">
                  {preset.name}
                </span>
                <span className="mt-0.5 text-[10px] font-medium text-slate-500 tabular-nums sm:text-[11px]">
                  {preset.width} × {preset.height} •{' '}
                  {preset.id === 'custom'
                    ? 'Custom KB'
                    : `${preset.targetMinKb ? `${preset.targetMinKb}–` : ''}${preset.targetMaxKb} KB`}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-5 text-center">
          <p className="text-xs font-semibold text-slate-600">
            No preset matched &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              const customPreset = EXAM_PRESETS.find((p) => p.id === 'custom');
              if (customPreset) onSelectPreset(customPreset);
              setSearchQuery('');
            }}
            className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
          >
            Switch to Custom Size
          </button>
        </div>
      )}
    </div>
  );
};
