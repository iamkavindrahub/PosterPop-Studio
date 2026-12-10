import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Box, Cpu, Frame, Search, X } from 'lucide-react';
import {
  MATERIAL_GUIDE_SPECS,
  MATERIAL_SPECS,
  PRESET_MODELS,
  SIZE_SPECS,
} from '../data/catalog';
import type { MaterialKey, PosterProduct, PresetModelKey } from '../types/studio';

interface SearchModalProps {
  open: boolean;
  posters: PosterProduct[];
  posterArtMap: Record<string, string>;
  onClose: () => void;
  onSelectPreset: (key: PresetModelKey) => void;
  onSelectMaterial: (key: MaterialKey) => void;
  onSelectPoster: (posterId: string) => void;
}

export function SearchModal({
  open,
  posters,
  posterArtMap,
  onClose,
  onSelectPreset,
  onSelectMaterial,
  onSelectPoster,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const normalized = query.trim().toLowerCase();

  const matchingPresets = useMemo(() => {
    const keys = Object.keys(PRESET_MODELS) as PresetModelKey[];
    return keys
      .map((k) => PRESET_MODELS[k])
      .filter((p) => {
        if (!normalized) return true;
        return (
          p.label.toLowerCase().includes(normalized) ||
          p.fileName.toLowerCase().includes(normalized) ||
          '3d cad stl obj 3mf print'.includes(normalized)
        );
      });
  }, [normalized]);

  const matchingMaterials = useMemo(() => {
    const keys = Object.keys(MATERIAL_SPECS) as MaterialKey[];
    return keys
      .map((k) => ({ spec: MATERIAL_SPECS[k], guide: MATERIAL_GUIDE_SPECS[k] }))
      .filter(({ spec, guide }) => {
        if (!normalized) return true;
        return (
          spec.label.toLowerCase().includes(normalized) ||
          spec.fullName.toLowerCase().includes(normalized) ||
          guide.bestFor.toLowerCase().includes(normalized) ||
          guide.finish.toLowerCase().includes(normalized)
        );
      });
  }, [normalized]);

  const matchingPosters = useMemo(() => {
    return posters.filter((p) => {
      if (!normalized) return true;
      return (
        p.title.toLowerCase().includes(normalized) ||
        p.categoryLabel.toLowerCase().includes(normalized) ||
        p.subtitle.toLowerCase().includes(normalized)
      );
    });
  }, [posters, normalized]);

  if (!open) return null;

  const totalMatches =
    matchingPresets.length + matchingMaterials.length + matchingPosters.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 px-4 bg-[#111111]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Search Studio Catalog"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white border border-[#E4E6EB] shadow-[0_28px_64px_-16px_rgba(17,17,17,0.3)] overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Bar Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#EAECEE] flex items-center gap-3">
          <Search className="w-5 h-5 text-[#52525B] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            id="studio-quick-search"
            name="studioSearch"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 3D presets, filaments (PLA, PETG, TPU), or katana posters..."
            aria-label="Search 3D presets, materials, or posters"
            className="flex-1 bg-transparent text-sm sm:text-base text-[#111111] placeholder:text-[#71717A] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-lg text-[#52525B] hover:text-[#111111] hover:bg-[#F5F6F8] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Quick Filter Chips */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#F8FAFC] border-b border-[#EAECEE] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#52525B] font-medium">Try:</span>
          {['Katana', 'Drone', 'PETG', 'TPU', 'Samurai', 'Tsuba'].map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="px-2.5 py-1 rounded-md border border-[#E4E6EB] bg-white hover:border-[#C83E2B] hover:text-[#C83E2B] font-medium text-[#111111] transition-colors"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {totalMatches === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111111]">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[#52525B]">
                Try searching for Katana, Drone, Enclosure, PLA, PETG, or Samurai.
              </p>
            </div>
          ) : (
            <>
              {matchingPresets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] flex items-center gap-1.5">
                    <Box className="w-3.5 h-3.5 text-[#C83E2B]" aria-hidden="true" />
                    <span>3D Print Presets ({matchingPresets.length})</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {matchingPresets.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => {
                          onSelectPreset(preset.key);
                          onClose();
                        }}
                        className="group text-left rounded-xl border border-[#E4E6EB] hover:border-[#111111] hover:bg-[#FAFAFB] px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[#111111] truncate">
                            {preset.label}
                          </p>
                          <p className="text-[11px] text-[#52525B] tabular-nums truncate">
                            {preset.dimsObj.x} × {preset.dimsObj.y} × {preset.dimsObj.z} mm ·{' '}
                            {preset.fileName}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#71717A] group-hover:text-[#C83E2B] shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingMaterials.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#C83E2B]" aria-hidden="true" />
                    <span>Engineering Polymers ({matchingMaterials.length})</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {matchingMaterials.map(({ spec, guide }) => (
                      <button
                        key={spec.key}
                        type="button"
                        onClick={() => {
                          onSelectMaterial(spec.key);
                          onClose();
                        }}
                        className="group text-left rounded-xl border border-[#E4E6EB] hover:border-[#111111] hover:bg-[#FAFAFB] px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[#111111]">
                            {spec.fullName}{' '}
                            <span className="text-[11px] font-medium text-[#C83E2B]">
                              · {guide.heatTemp}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#52525B] truncate">{guide.bestFor}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#71717A] group-hover:text-[#C83E2B] shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingPosters.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] flex items-center gap-1.5">
                    <Frame className="w-3.5 h-3.5 text-[#C83E2B]" aria-hidden="true" />
                    <span>Katana &amp; Samurai Posters ({matchingPosters.length})</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {matchingPosters.map((poster) => {
                      const art = posterArtMap[poster.id];
                      const spec = SIZE_SPECS[poster.selectedSize] || SIZE_SPECS.A3;
                      return (
                        <button
                          key={poster.id}
                          type="button"
                          onClick={() => {
                            onSelectPoster(poster.id);
                            onClose();
                          }}
                          className="group text-left rounded-xl border border-[#E4E6EB] hover:border-[#111111] hover:bg-[#FAFAFB] p-2.5 flex items-center gap-3 transition-colors"
                        >
                          <div className="w-10 h-14 rounded-lg overflow-hidden border border-[#E4E6EB] bg-[#F6F7F9] shrink-0">
                            {art && (
                              <img
                                src={art}
                                alt={poster.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-[#111111] truncate">
                              {poster.title}
                            </p>
                            <p className="text-[11px] text-[#52525B] truncate">
                              {poster.categoryLabel} · From ₹{SIZE_SPECS.A4.unframed}
                            </p>
                            <p className="text-[10px] font-medium text-[#C83E2B] mt-0.5 tabular-nums">
                              Inspect {spec.label} →
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
