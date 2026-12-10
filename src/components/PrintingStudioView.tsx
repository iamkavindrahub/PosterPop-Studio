import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  CheckCircle2,
  Cpu,
  Frame,
  Info,
  MapPin,
  Upload,
} from 'lucide-react';
import fyndAtelierHeroImg from '../assets/images/fynd_atelier_hero_1796900516197.jpg';
import {
  FILAMENT_COLORS,
  MATERIAL_GUIDE_SPECS,
  MATERIAL_SPECS,
  PRESET_MODELS,
  STUDIO_SHOWCASE_ITEMS,
} from '../data/catalog';
import { calculateBulkTierQuotes } from '../utils/pricing';
import type {
  CameraPreset,
  CustomModelState,
  FileUnit,
  LightPreset,
  MaterialKey,
  PartStrength,
  PosterProduct,
  PresetModelKey,
  PrintSmoothness,
  QuoteResult,
  ShippingRegion,
  ViewMode3D,
} from '../types/studio';
import { CadViewport } from './CadViewport';
import { FyndIsoIcon } from './FyndIsometricIcons';
import { ProcessVideoShowcase } from './ProcessVideoShowcase';

interface PrintingStudioViewProps {
  activeModelKey: PresetModelKey;
  customModel: CustomModelState | null;
  uploadPending: boolean;
  uploadError: string | null;
  fileUnit: FileUnit;
  partScalePct: number;
  viewMode: ViewMode3D;
  autoRotate: boolean;
  materialType: MaterialKey;
  filamentColor: string;
  filamentName: string;
  printSmoothness: PrintSmoothness;
  partStrength: PartStrength;
  quantity: number;
  shippingRegion: ShippingRegion;
  quote: QuoteResult;
  thumbnails: Record<PresetModelKey, string>;
  posters: PosterProduct[];
  posterArtMap: Record<string, string>;
  onSelectPreset: (key: PresetModelKey) => void;
  onUploadFile: (file: File) => void;
  onApplyManualBox: (x: number, y: number, z: number) => void;
  onSetFileUnit: (unit: FileUnit) => void;
  onSetPartScale: (pct: number) => void;
  onSetViewMode: (mode: ViewMode3D) => void;
  onToggleAutoRotate: () => void;
  onSetMaterial: (mat: MaterialKey) => void;
  onSelectFilament: (hex: string, name: string) => void;
  onSetSmoothness: (mode: PrintSmoothness) => void;
  onSetStrength: (strength: PartStrength) => void;
  onSetShippingRegion: (region: ShippingRegion) => void;
  onSetQuantity: (qty: number) => void;
  onAddPrintToBag: () => void;
  onSaveQuote: () => void;
  onExplorePosters: () => void;
  onInspectPoster: (posterId: string) => void;
}

type SolutionTab = 'fabrication' | 'polymers' | 'prints';

export function PrintingStudioView({
  activeModelKey,
  customModel,
  uploadPending,
  uploadError,
  fileUnit,
  partScalePct,
  viewMode,
  autoRotate,
  materialType,
  filamentColor,
  filamentName,
  printSmoothness,
  partStrength,
  quantity,
  shippingRegion,
  quote,
  thumbnails,
  posters,
  posterArtMap,
  onSelectPreset,
  onUploadFile,
  onApplyManualBox,
  onSetFileUnit,
  onSetPartScale,
  onSetViewMode,
  onToggleAutoRotate,
  onSetMaterial,
  onSelectFilament,
  onSetSmoothness,
  onSetStrength,
  onSetShippingRegion,
  onSetQuantity,
  onAddPrintToBag,
  onSaveQuote,
  onExplorePosters,
  onInspectPoster,
}: PrintingStudioViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const workbenchRef = useRef<HTMLElement | null>(null);
  const boxXInputRef = useRef<HTMLInputElement | null>(null);
  const [heroDragOver, setHeroDragOver] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [boxX, setBoxX] = useState('100');
  const [boxY, setBoxY] = useState('80');
  const [boxZ, setBoxZ] = useState('35');
  const [lightPreset, setLightPreset] = useState<LightPreset>('studio');
  const [sectionPct, setSectionPct] = useState(100);
  const [showBounds, setShowBounds] = useState(false);
  const [solutionTab, setSolutionTab] = useState<SolutionTab>('fabrication');
  const [showMaterialGuide, setShowMaterialGuide] = useState(false);
  const [cameraRequest, setCameraRequest] = useState<{ preset: CameraPreset; seq: number }>({
    preset: 'iso',
    seq: 0,
  });

  const bulkTiers = useMemo(
    () =>
      calculateBulkTierQuotes({
        activeModelKey,
        customModel,
        fileUnit,
        partScalePct,
        materialType,
        printSmoothness,
        partStrength,
        shippingRegion,
      }),
    [
      activeModelKey,
      customModel,
      fileUnit,
      partScalePct,
      materialType,
      printSmoothness,
      partStrength,
      shippingRegion,
    ],
  );

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    setCameraRequest((prev) => ({ preset, seq: prev.seq + 1 }));
  };

  const handleCycleLightPreset = () => {
    setLightPreset((prev) => (prev === 'studio' ? 'warm' : prev === 'warm' ? 'cool' : 'studio'));
  };

  const scrollToWorkbench = () => {
    workbenchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const x = Math.max(5, Math.min(256, parseFloat(boxX) || 100));
    const y = Math.max(5, Math.min(256, parseFloat(boxY) || 80));
    const z = Math.max(2, Math.min(256, parseFloat(boxZ) || 35));
    setBoxX(String(x));
    setBoxY(String(y));
    setBoxZ(String(z));
    onApplyManualBox(x, y, z);
  };

  const hudDimensionsText = `${quote.scaledDims.x} × ${quote.scaledDims.y} × ${quote.scaledDims.z} mm · ${quote.triangleCount.toLocaleString('en-IN')} tris`;
  const featuredPoster = posters[0];
  const featuredPosterArt = featuredPoster ? posterArtMap[featuredPoster.id] : '';

  return (
    <div className="bg-white">
      {/* Hidden File Input shared by Hero + Viewport */}
      <input
        ref={fileInputRef}
        id="cad-file-input"
        name="cadFile"
        type="file"
        accept=".stl,.obj,.3mf"
        aria-label="Upload CAD file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadFile(file);
            scrollToWorkbench();
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Centered Meshy-Style Pure White Hero + Live Interactive 3D CAD Workbench */}
      <section className="bg-white border-b border-[#EAECEE]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="flex justify-center">
              <p className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#D4D6DC] text-xs font-semibold text-[#52525B] tracking-wide uppercase shadow-2xs">
                <MapPin className="w-3.5 h-3.5 text-[#C83E2B] shrink-0" aria-hidden="true" />
                <span>
                  Thatipur Studio, Gwalior <span aria-hidden="true">·</span> Custom 3D Printing &amp;
                  Art Prints
                </span>
              </p>
            </div>

            <h1 className="font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.06] tracking-[-0.03em] text-[#111111] [text-wrap:balance]">
              Custom 3D Parts &amp; Samurai Prints,{' '}
              <span className="text-[#C83E2B]">Built to Order</span>
            </h1>

            <p className="text-base sm:text-lg text-[#52525B] leading-relaxed max-w-2xl mx-auto">
              Inspect topology in real time, slice cross-sections, and lock an{' '}
              <span className="font-semibold text-[#111111]">instant INR quote</span>—or order{' '}
              <span className="font-semibold text-[#111111]">300 GSM archival katana prints</span>{' '}
              framed in matte black.
            </p>

            {/* Transparent Architectural Stroke CAD Dropzone */}
            <div className="pt-2 max-w-2xl mx-auto">
              <button
                type="button"
                onClick={triggerFileInput}
                onDragOver={(e) => {
                  e.preventDefault();
                  setHeroDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setHeroDragOver(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setHeroDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    onUploadFile(file);
                    scrollToWorkbench();
                  }
                }}
                className={`group relative w-full rounded-2xl border-[1.5px] border-dashed px-6 py-7 min-h-[146px] flex flex-col items-center justify-center gap-3 text-center transition-all duration-200 cursor-pointer ${
                  heroDragOver
                    ? 'bg-[#FFF5F3]/80 border-[#C83E2B] shadow-[0_18px_40px_-18px_rgba(200,62,43,0.34)]'
                    : 'bg-transparent border-[#CBD2DF] hover:border-[#C83E2B] hover:bg-[#FAFAFC]/70'
                }`}
              >
                {/* Crisp CAD Corner Registration Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 rounded-tl-sm border-[#111111]/25 group-hover:border-[#C83E2B] transition-colors"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 rounded-tr-sm border-[#111111]/25 group-hover:border-[#C83E2B] transition-colors"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2 rounded-bl-sm border-[#111111]/25 group-hover:border-[#C83E2B] transition-colors"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2 rounded-br-sm border-[#111111]/25 group-hover:border-[#C83E2B] transition-colors"
                />

                <div className="flex flex-col sm:flex-row items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#DFE2E8] flex items-center justify-center text-[#111111] group-hover:border-[#C83E2B] group-hover:text-[#C83E2B] group-hover:-translate-y-0.5 transition-all shadow-2xs shrink-0">
                    <Upload className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="text-center sm:text-left">
                    <span className="block text-sm sm:text-base font-semibold text-[#111111]">
                      {uploadPending
                        ? 'Parsing 3D model geometry...'
                        : 'Drop your 3D CAD file here or click to browse'}
                    </span>
                    <span className="block text-xs text-[#52525B] mt-0.5">
                      Instant watertight audit, wall check &amp; GST quote · Max 25 MB
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  {['.STL', '.OBJ', '.3MF'].map((ext) => (
                    <span
                      key={ext}
                      className="px-2.5 py-0.5 rounded-md border border-[#E4E6EB] bg-white text-[11px] font-semibold text-[#52525B] group-hover:border-[#C83E2B]/40 group-hover:text-[#111111] transition-colors"
                    >
                      {ext}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-md bg-[#111111] group-hover:bg-[#C83E2B] text-white text-[11px] font-semibold transition-colors">
                    <span>Choose File</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </button>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={scrollToWorkbench}
                  className="font-semibold text-[#111111] hover:text-[#C83E2B] transition-colors inline-flex items-center gap-1"
                >
                  <span>Or test presets in 3D Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="text-[#D4D6DC]" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={onExplorePosters}
                  className="font-semibold text-[#52525B] hover:text-[#111111] transition-colors inline-flex items-center gap-1.5"
                >
                  <Frame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Browse Samurai Prints</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <p role="alert" className="text-xs sm:text-sm font-semibold text-[#C83E2B]">
                {uploadError}
              </p>
            )}

            {/* Compact 4-Column Metric Row */}
            <div className="pt-6 border-t border-[#EAECEE] grid grid-cols-2 sm:grid-cols-4 gap-5 text-center">
              <div>
                <p className="font-bold text-xl sm:text-2xl text-[#111111] tabular-nums">256 mm</p>
                <p className="text-xs text-[#52525B] mt-0.5">build envelope</p>
              </div>
              <div>
                <p className="font-bold text-xl sm:text-2xl text-[#111111] tabular-nums">0.12 mm</p>
                <p className="text-xs text-[#52525B] mt-0.5">fine layer detail</p>
              </div>
              <div>
                <p className="font-bold text-xl sm:text-2xl text-[#111111] tabular-nums">₹299</p>
                <p className="text-xs text-[#52525B] mt-0.5">minimum order</p>
              </div>
              <div>
                <p className="font-bold text-xl sm:text-2xl text-[#111111] tabular-nums">300 GSM</p>
                <p className="text-xs text-[#52525B] mt-0.5">archival prints</p>
              </div>
            </div>
          </div>

          {/* Promoted Meshy-Style Interactive 3D CAD Showcase Workbench */}
          <div ref={workbenchRef as React.RefObject<HTMLDivElement>} id="cad-workbench-section" className="mt-10 scroll-mt-24">
            {/* Preset Switcher & Manual Box Dimensions */}
            <div className="mb-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-wrap xl:flex-nowrap items-center gap-2">
                <span className="text-xs font-semibold text-[#52525B] mr-0.5 whitespace-nowrap">
                  Active Preset:
                </span>
                {(Object.keys(PRESET_MODELS) as PresetModelKey[]).map((key) => {
                  const preset = PRESET_MODELS[key];
                  const active = !customModel && activeModelKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectPreset(key)}
                      className={`px-3.5 py-1.5 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111] shadow-xs'
                          : 'bg-white text-[#111111] border-[#E4E6EB] hover:border-[#111111]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleManualSubmit}
                className="rounded-2xl bg-white border border-[#E4E6EB] px-3.5 py-2 flex flex-wrap sm:flex-nowrap items-center gap-2 text-xs shrink-0"
              >
                <span className="font-semibold text-[#111111] whitespace-nowrap">Box Size (mm):</span>
                <label htmlFor="box-x-input" className="inline-flex items-center gap-1 text-[#52525B]">
                  <span className="font-semibold">X</span>
                  <input
                    ref={boxXInputRef}
                    id="box-x-input"
                    name="boxX"
                    type="number"
                    min={5}
                    max={256}
                    value={boxX}
                    onChange={(e) => setBoxX(e.target.value)}
                    aria-label="Box X dimension in mm"
                    className="w-14 h-[36px] px-2 rounded-xl bg-white border border-[#D4D6DC] text-[#111111] text-xs font-semibold tabular-nums"
                  />
                </label>
                <label htmlFor="box-y-input" className="inline-flex items-center gap-1 text-[#52525B]">
                  <span className="font-semibold">Y</span>
                  <input
                    id="box-y-input"
                    name="boxY"
                    type="number"
                    min={5}
                    max={256}
                    value={boxY}
                    onChange={(e) => setBoxY(e.target.value)}
                    aria-label="Box Y dimension in mm"
                    className="w-14 h-[36px] px-2 rounded-xl bg-white border border-[#D4D6DC] text-[#111111] text-xs font-semibold tabular-nums"
                  />
                </label>
                <label htmlFor="box-z-input" className="inline-flex items-center gap-1 text-[#52525B]">
                  <span className="font-semibold">Z</span>
                  <input
                    id="box-z-input"
                    name="boxZ"
                    type="number"
                    min={2}
                    max={256}
                    value={boxZ}
                    onChange={(e) => setBoxZ(e.target.value)}
                    aria-label="Box Z dimension in mm"
                    className="w-14 h-[36px] px-2 rounded-xl bg-white border border-[#D4D6DC] text-[#111111] text-xs font-semibold tabular-nums"
                  />
                </label>
                <button
                  type="submit"
                  className="fynd-btn-primary px-4 py-1.5 min-h-[36px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-xs font-semibold whitespace-nowrap"
                >
                  Apply Size
                </button>
              </form>
            </div>

            {/* Main 12-Col Meshy-Style Studio Card with Drag-Drop */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) onUploadFile(file);
              }}
              className={`grid grid-cols-1 lg:grid-cols-12 rounded-3xl border bg-white overflow-hidden transition-all shadow-[0_24px_56px_-18px_rgba(17,17,17,0.1)] ${
                isDragOver ? 'border-[#C83E2B] ring-2 ring-[#C83E2B]/25' : 'border-[#E4E6EB]'
              }`}
            >
              {/* LEFT 7 COLS: Full-Immersion Meshy-Style Dark 3D CAD Stage */}
              <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E4E6EB]">
                <CadViewport
                  activeModelKey={activeModelKey}
                  customModel={customModel}
                  partScalePct={partScalePct}
                  filamentColor={filamentColor}
                  materialType={materialType}
                  printSmoothness={printSmoothness}
                  viewMode={viewMode}
                  lightPreset={lightPreset}
                  sectionPct={sectionPct}
                  showBounds={showBounds}
                  autoRotate={autoRotate}
                  watertight={quote.watertight}
                  cameraRequest={cameraRequest}
                  fileName={quote.fileName}
                  hudDimensionsText={hudDimensionsText}
                  onSetViewMode={onSetViewMode}
                  onSelectCameraPreset={handleCameraPreset}
                  onToggleAutoRotate={onToggleAutoRotate}
                  onToggleBounds={() => setShowBounds((prev) => !prev)}
                  onCycleLightPreset={handleCycleLightPreset}
                  onSetSectionPct={setSectionPct}
                  onResetView={() => {
                    setSectionPct(100);
                    setShowBounds(false);
                    handleCameraPreset('iso');
                  }}
                />

                {/* Bottom Viewer Bar: File Units & Scale */}
                <div className="px-4 py-3.5 bg-white border-t border-[#E4E6EB] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-[#111111]">File Units:</span>
                    <div
                      className="inline-flex rounded-xl border border-[#D4D6DC] bg-white p-1"
                      role="group"
                      aria-label="CAD file units"
                    >
                      {(['mm', 'cm', 'inch', 'm'] as FileUnit[]).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => onSetFileUnit(u)}
                          className={`px-3 py-1.5 min-h-[34px] rounded-lg whitespace-nowrap transition-colors ${
                            fileUnit === u
                              ? 'font-semibold bg-[#111111] text-white'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-semibold text-[#111111]">Scale:</span>
                    <div
                      className="inline-flex rounded-xl border border-[#D4D6DC] bg-white p-1"
                      role="group"
                      aria-label="Part scale presets"
                    >
                      {[50, 100, 150, 200].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => onSetPartScale(pct)}
                          className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs tabular-nums whitespace-nowrap transition-colors ${
                            partScalePct === pct
                              ? 'font-semibold bg-[#111111] text-white'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                    <input
                      id="part-scale-slider"
                      name="partScale"
                      type="range"
                      min={25}
                      max={300}
                      step={5}
                      value={partScalePct}
                      onChange={(e) => onSetPartScale(Number(e.target.value))}
                      aria-label="Custom part scale percentage"
                      className="w-24 cursor-pointer"
                    />
                    <span className="font-semibold text-[#111111] tabular-nums w-12 text-right">
                      {partScalePct}%
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT 5 COLS: Tactile Polymer & Real-Time Quote Inspector */}
              <div className="lg:col-span-5 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EAECEE] pb-3.5">
                    <h2 className="font-bold text-xl sm:text-2xl text-[#111111]">Your estimate</h2>
                    <span className="text-xs sm:text-sm font-semibold text-[#C83E2B]">
                      {quote.materialFullName}
                    </span>
                  </div>

                  {/* Material Selector + Interactive Spec Comparison */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-semibold text-[#111111]">
                        Material
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMaterialGuide((prev) => !prev)}
                        aria-expanded={showMaterialGuide}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#52525B] hover:text-[#C83E2B] transition-colors"
                      >
                        <Info className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{showMaterialGuide ? 'Hide specs' : 'Compare materials'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-4 rounded-xl border border-[#E4E6EB] bg-white p-1 gap-1">
                      {(Object.keys(MATERIAL_SPECS) as MaterialKey[]).map((matKey) => (
                        <button
                          key={matKey}
                          type="button"
                          onClick={() => onSetMaterial(matKey)}
                          className={`py-2.5 min-h-[42px] rounded-lg text-xs sm:text-sm transition-colors ${
                            materialType === matKey
                              ? 'font-semibold bg-[#111111] text-white shadow-xs'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          {MATERIAL_SPECS[matKey].label}
                        </button>
                      ))}
                    </div>

                    {showMaterialGuide && (
                      <div className="rounded-xl border border-[#E4E6EB] bg-[#F8FAFC] p-2.5 space-y-1.5 text-[11px]">
                        {(Object.keys(MATERIAL_SPECS) as MaterialKey[]).map((matKey) => {
                          const spec = MATERIAL_SPECS[matKey];
                          const guide = MATERIAL_GUIDE_SPECS[matKey];
                          const active = materialType === matKey;
                          return (
                            <button
                              key={matKey}
                              type="button"
                              onClick={() => onSetMaterial(matKey)}
                              className={`w-full text-left rounded-lg px-2.5 py-2 border transition-colors flex items-center justify-between gap-2 ${
                                active
                                  ? 'bg-white border-[#C83E2B] text-[#111111]'
                                  : 'bg-transparent border-transparent hover:bg-white hover:border-[#E4E6EB] text-[#52525B]'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-[#111111]">
                                  {spec.label} · {guide.heatTemp}
                                </span>
                                <span className="block text-[10px] truncate">{guide.bestFor}</span>
                              </div>
                              <span className="text-[10px] font-semibold text-[#C83E2B] shrink-0">
                                {guide.finish}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Meshy-Style 3D Material Sphere Chips */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 py-1">
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold text-[#111111]">
                        Filament Color
                      </span>
                      <span className="text-xs text-[#52525B]">{filamentName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                      {FILAMENT_COLORS.map((col) => {
                        const active = col.hex === filamentColor;
                        return (
                          <button
                            key={col.hex}
                            type="button"
                            onClick={() => onSelectFilament(col.hex, col.name)}
                            title={col.name}
                            aria-label={`Select filament color ${col.name}`}
                            aria-pressed={active}
                            style={{
                              background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.48) 0%, ${col.hex} 52%, #000000 130%)`,
                            }}
                            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border transition-all duration-150 ${
                              active
                                ? 'ring-2 ring-offset-2 ring-[#C83E2B] border-[#111111] scale-110 shadow-sm'
                                : 'border-[#C7C9D1] hover:scale-105'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Layer Detail & Infill Strength */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-2">
                      <span className="block text-xs sm:text-sm font-semibold text-[#111111]">
                        Layer Detail
                      </span>
                      <div className="grid grid-cols-2 rounded-xl border border-[#E4E6EB] bg-white p-1 gap-1">
                        <button
                          type="button"
                          onClick={() => onSetSmoothness('standard')}
                          className={`py-2.5 px-2.5 min-h-[42px] rounded-lg text-xs whitespace-nowrap transition-colors ${
                            printSmoothness === 'standard'
                              ? 'font-semibold bg-[#111111] text-white'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          0.20 mm
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetSmoothness('extra')}
                          className={`py-2.5 px-2.5 min-h-[42px] rounded-lg text-xs whitespace-nowrap transition-colors ${
                            printSmoothness === 'extra'
                              ? 'font-semibold bg-[#111111] text-white'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          Fine 0.12
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs sm:text-sm font-semibold text-[#111111]">
                        Infill Strength
                      </span>
                      <div className="grid grid-cols-3 rounded-xl border border-[#E4E6EB] bg-white p-1 gap-1">
                        {(
                          [
                            ['standard', '20%'],
                            ['strong', '50%'],
                            ['solid', '100%'],
                          ] as [PartStrength, string][]
                        ).map(([strKey, label]) => (
                          <button
                            key={strKey}
                            type="button"
                            onClick={() => onSetStrength(strKey)}
                            className={`py-2.5 min-h-[42px] rounded-lg text-xs tabular-nums transition-colors ${
                              partStrength === strKey
                                ? 'font-semibold bg-[#111111] text-white'
                                : 'font-medium text-[#52525B] hover:text-[#111111]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Delivery Zone */}
                  <div className="space-y-2">
                    <span className="block text-xs sm:text-sm font-semibold text-[#111111]">
                      Delivery Zone (from Gwalior)
                    </span>
                    <div className="grid grid-cols-2 rounded-xl border border-[#E4E6EB] bg-white p-1 gap-1">
                      <button
                        type="button"
                        onClick={() => onSetShippingRegion('mp')}
                        className={`py-2.5 px-3 min-h-[42px] rounded-lg text-xs sm:text-sm tabular-nums whitespace-nowrap transition-colors ${
                          shippingRegion === 'mp'
                            ? 'font-semibold bg-[#111111] text-white'
                            : 'font-medium text-[#52525B] hover:text-[#111111]'
                        }`}
                      >
                        Local MP (₹49)
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetShippingRegion('india')}
                        className={`py-2.5 px-3 min-h-[42px] rounded-lg text-xs sm:text-sm tabular-nums whitespace-nowrap transition-colors ${
                          shippingRegion === 'india'
                            ? 'font-semibold bg-[#111111] text-white'
                            : 'font-medium text-[#52525B] hover:text-[#111111]'
                        }`}
                      >
                        Rest of India (₹99)
                      </button>
                    </div>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <label
                        htmlFor="qty-number-input"
                        className="text-xs sm:text-sm font-semibold text-[#111111] block"
                      >
                        Quantity
                      </label>
                      <span className="text-xs text-[#52525B] tabular-nums">
                        ₹{quote.unitPriceInclGst.toLocaleString('en-IN')} per piece (incl. GST)
                      </span>
                    </div>
                    <div className="inline-flex rounded-xl border border-[#D4D6DC] bg-white overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onSetQuantity(quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-11 h-11 text-base font-bold text-[#111111] hover:bg-[#F5F6F8] transition-colors"
                      >
                        −
                      </button>
                      <input
                        id="qty-number-input"
                        name="quantity"
                        type="number"
                        min={1}
                        max={100}
                        value={quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!Number.isNaN(val)) onSetQuantity(val);
                        }}
                        aria-label="Part quantity"
                        className="w-14 h-11 text-center bg-white text-sm font-semibold text-[#111111] tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onSetQuantity(quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-11 h-11 text-base font-bold text-[#111111] hover:bg-[#F5F6F8] transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Bulk Batch Tier Discount Selector (Competitor-Inspired: JLCPCB / Xometry) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#52525B]">
                        Batch Nesting Price (256 mm plate)
                      </span>
                      <span className="text-[#C83E2B] font-semibold">Click qty to apply</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {bulkTiers.map((tier) => {
                        const active = quantity === tier.qty;
                        return (
                          <button
                            key={tier.qty}
                            type="button"
                            onClick={() => onSetQuantity(tier.qty)}
                            className={`rounded-xl border px-2 py-2 text-center transition-all tabular-nums ${
                              active
                                ? 'bg-[#111111] border-[#111111] text-white shadow-xs'
                                : 'bg-white border-[#E4E6EB] hover:border-[#111111] text-[#111111]'
                            }`}
                          >
                            <span className="block text-xs font-bold">{tier.qty}×</span>
                            <span
                              className={`block text-[11px] font-semibold mt-0.5 ${
                                active ? 'text-white/90' : 'text-[#52525B]'
                              }`}
                            >
                              ₹{tier.unitPriceInclGst}/ea
                            </span>
                            {tier.savingsPct > 0 && (
                              <span
                                className={`block text-[10px] font-semibold mt-0.5 ${
                                  active ? 'text-[#FCA5A5]' : 'text-[#059669]'
                                }`}
                              >
                                Save {tier.savingsPct}%
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Physical Specs & DFM Pre-Flight Check */}
                  <div className="rounded-2xl bg-[#F8FAFC] border border-[#E4E6EB] p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[#52525B] block text-xs">Dimensions</span>
                        <span className="font-semibold text-[#111111] tabular-nums mt-0.5 block whitespace-nowrap">
                          {quote.dimsText}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#52525B] block text-xs">Est. Weight</span>
                        <span className="font-semibold text-[#111111] tabular-nums mt-0.5 block">
                          {quote.totalWeightGrams} g
                        </span>
                      </div>
                      <div>
                        <span className="text-[#52525B] block text-xs">Print Time</span>
                        <span className="font-semibold text-[#111111] tabular-nums mt-0.5 block">
                          {quote.totalHours} hrs
                        </span>
                      </div>
                      <div>
                        <span className="text-[#52525B] block text-xs">Est. Dispatch</span>
                        <span className="font-semibold text-[#111111] tabular-nums mt-0.5 block">
                          {quote.leadDays} {quote.leadDays === 1 ? 'Day' : 'Days'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#E4E6EB] flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{quote.watertight ? 'Watertight OK' : 'Auto-Repair Ready'}</span>
                      </span>
                      <span className="text-[#D4D6DC]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`font-semibold ${quote.fits ? 'text-[#111111]' : 'text-[#C83E2B]'}`}
                      >
                        {quote.fits ? 'Fits 256 mm Bed' : 'Exceeds Bed'}
                      </span>
                      <span className="text-[#D4D6DC]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#52525B]">≥1.2 mm min wall</span>
                    </div>
                  </div>

                  {/* Live Total Price + Minimum Order Status */}
                  <div className="pt-3 border-t border-[#EAECEE] space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="font-bold text-base text-[#111111] block">
                          Estimated total{' '}
                          <span className="font-normal text-xs text-[#52525B]">(incl. GST)</span>
                        </span>
                        <span className="text-xs font-medium text-[#C83E2B] block tabular-nums">
                          {quote.isUnderMinimum
                            ? `Order subtotal: ₹${quote.calculatedSubtotal.toLocaleString('en-IN')} (₹299 minimum order applies)`
                            : `${quantity} ${quantity === 1 ? 'piece' : 'pieces'} · ${quote.platesNeeded} ${quote.platesNeeded === 1 ? 'plate' : 'plates'}`}
                        </span>
                      </div>
                      <span
                        data-testid="quote-total-price"
                        className="font-bold text-3xl text-[#111111] tabular-nums"
                      >
                        ₹{quote.totalQuoteINR.toLocaleString('en-IN')}
                      </span>
                    </div>

                    {quote.isUnderMinimum && quote.suggestedMinQty > 1 && (
                      <button
                        type="button"
                        onClick={() => onSetQuantity(quote.suggestedMinQty)}
                        className="w-full py-3 px-4 min-h-[42px] rounded-xl bg-[#C83E2B]/5 hover:bg-[#C83E2B]/12 border border-[#C83E2B] text-xs sm:text-sm font-semibold text-[#C83E2B] text-center transition-colors tabular-nums"
                      >
                        Set Qty to {quote.suggestedMinQty} pcs (₹
                        {quote.suggestedMinTotalINR.toLocaleString('en-IN')}) to maximize ₹299 minimum
                      </button>
                    )}

                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E4E6EB] px-3.5 py-2.5 text-xs text-[#52525B] tabular-nums">
                      {quote.shippingNote}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <p
                    role="status"
                    className={`text-xs ${quote.fits ? 'text-[#52525B]' : 'font-semibold text-[#C83E2B]'}`}
                  >
                    {quote.fits
                      ? 'Fits within 256 mm build envelope · final printability review required'
                      : 'Part exceeds 256 mm build envelope. Adjust scale or file units.'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <button
                      type="button"
                      disabled={!quote.fits || uploadPending}
                      onClick={onAddPrintToBag}
                      className="fynd-btn-primary sm:col-span-8 py-4 px-6 min-h-[54px] rounded-full bg-[#C83E2B] hover:bg-[#A93221] text-white text-sm sm:text-base font-semibold whitespace-nowrap"
                    >
                      Add Custom 3D Print to Bag
                    </button>
                    <button
                      type="button"
                      disabled={!quote.fits || uploadPending}
                      onClick={onSaveQuote}
                      className="fynd-btn-secondary sm:col-span-4 py-4 px-5 min-h-[54px] rounded-full bg-white hover:bg-[#F5F6F8] border border-[#D4D6DC] text-[#111111] text-sm font-semibold whitespace-nowrap"
                    >
                      Save Quote
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Compatibility & Studio Capabilities Strip */}
          <div className="mt-8 pt-6 border-t border-[#EAECEE] flex flex-wrap items-center justify-center sm:justify-between gap-4 text-xs sm:text-sm text-[#52525B]">
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <span className="font-semibold text-[#111111]">Slicer &amp; CAD Ready:</span>
              <span>Bambu Studio</span>
              <span>OrcaSlicer</span>
              <span>PrusaSlicer</span>
              <span>UltiMaker Cura</span>
            </div>
            <span className="text-xs sm:text-sm tabular-nums font-semibold text-[#111111]">
              Calibrated 256 × 256 × 256 mm Beds · Gwalior
            </span>
          </div>
        </div>
      </section>

      {/* Pure White Tabbed Solutions Grid with Crisp Icons */}
      <section className="py-14 sm:py-20 bg-white border-b border-[#EAECEE]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C83E2B] mb-2">
              Studio Capabilities
            </p>
            <h2 className="font-bold text-3xl sm:text-[40px] leading-tight tracking-tight text-[#111111] [text-wrap:balance]">
              Power every step of your custom build
            </h2>
          </div>

          {/* Horizontal Category Tabs with Crisp Icons */}
          <div
            className="grid grid-cols-1 sm:grid-cols-3 border-b border-[#EAECEE] mb-8"
            role="tablist"
            aria-label="Studio capabilities"
          >
            {(
              [
                ['fabrication', 'Custom 3D fabrication', Box],
                ['polymers', 'Engineering polymers', Cpu],
                ['prints', 'Original art prints', Frame],
              ] as [SolutionTab, string, typeof Box][]
            ).map(([tabKey, label, IconComp]) => {
              const active = solutionTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSolutionTab(tabKey)}
                  className={`py-4 px-5 min-h-[56px] inline-flex items-center justify-center gap-3 text-sm sm:text-base transition-colors border-b-2 -mb-px ${
                    active
                      ? 'font-semibold text-[#111111] border-[#111111] bg-white'
                      : 'font-medium text-[#52525B] border-transparent hover:text-[#111111] hover:bg-[#FAFAFB]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-[#111111] border-[#111111] text-white'
                        : 'bg-white border-[#E4E6EB] text-[#52525B]'
                    }`}
                  >
                    <IconComp className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Fynd Monochrome-to-Color Isometric Hover Cards Grid */}
          {solutionTab === 'fabrication' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={() => {
                  onSelectPreset('tsuba');
                  scrollToWorkbench();
                }}
                className="fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] hover:bg-gradient-to-br hover:from-white hover:to-[#EFF6FF] hover:border-[#93C5FD] p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-bold text-xl text-[#111111]">
                      STL, OBJ &amp; 3MF Inspection
                    </h3>
                    <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    Instant watertight mesh audit, Z-section slice preview, and live volume pricing
                    in the browser.
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] group-hover:text-[#2563EB] transition-colors pb-1 whitespace-nowrap">
                    Launch in 3D →
                  </span>
                  <FyndIsoIcon variant="mesh-cube" className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPreset('drone');
                  scrollToWorkbench();
                }}
                className="fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] hover:bg-gradient-to-br hover:from-white hover:to-[#FFF5F3] hover:border-[#FCA5A5] p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-bold text-xl text-[#111111]">
                      Functional Prototypes &amp; Drones
                    </h3>
                    <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    Multi-arm UAV frames, camera brackets, and mechanical jigs printed up to 100%
                    solid infill.
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] group-hover:text-[#C83E2B] transition-colors pb-1 whitespace-nowrap">
                    Inspect FPV Frame →
                  </span>
                  <FyndIsoIcon variant="drone-frame" className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPreset('enclosure');
                  scrollToWorkbench();
                }}
                className="fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] hover:bg-gradient-to-br hover:from-white hover:to-[#ECFDF5] hover:border-[#86EFAC] p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-bold text-xl text-[#111111]">
                      Custom Box &amp; Batch Nesting
                    </h3>
                    <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    Enter manual X/Y/Z enclosure dimensions, scale up to 100 units, and nest across
                    256 mm beds.
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] group-hover:text-[#059669] transition-colors pb-1 whitespace-nowrap">
                    Configure Box →
                  </span>
                  <FyndIsoIcon variant="nested-boxes" className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                </div>
              </button>
            </div>
          )}

          {solutionTab === 'polymers' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(
                [
                  {
                    mat: 'pla' as MaterialKey,
                    title: 'Numakers Matte PLA',
                    desc: 'Crisp surface definition for architectural models, displays, figurines, and studio enclosures.',
                    icon: 'filament-spool' as const,
                    hoverCls:
                      'hover:bg-gradient-to-br hover:from-white hover:to-[#EFF6FF] hover:border-[#93C5FD]',
                    linkCls: 'group-hover:text-[#2563EB]',
                  },
                  {
                    mat: 'petg' as MaterialKey,
                    title: 'Structural PETG',
                    desc: 'Impact-resistant and weatherproof polymer with glossy clearcoat finish for brackets and mounts.',
                    icon: 'petg-bracket' as const,
                    hoverCls:
                      'hover:bg-gradient-to-br hover:from-white hover:to-[#ECFDF5] hover:border-[#86EFAC]',
                    linkCls: 'group-hover:text-[#059669]',
                  },
                  {
                    mat: 'abs' as MaterialKey,
                    title: 'High-Temp ABS / TPU 95A',
                    desc: 'Thermal stability up to 95°C or flexible Shore 95A shock bumpers for rugged field robotics.',
                    icon: 'hotend-nozzle' as const,
                    hoverCls:
                      'hover:bg-gradient-to-br hover:from-white hover:to-[#FFFBEB] hover:border-[#FCD34D]',
                    linkCls: 'group-hover:text-[#D97706]',
                  },
                ]
              ).map((item) => (
                <button
                  key={item.mat}
                  type="button"
                  onClick={() => {
                    onSetMaterial(item.mat);
                    scrollToWorkbench();
                  }}
                  className={`fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] ${item.hoverCls} p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="font-bold text-xl text-[#111111]">{item.title}</h3>
                      <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                    </div>
                    <p className="text-sm text-[#52525B] leading-relaxed">{item.desc}</p>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-2">
                    <span
                      className={`text-xs font-semibold text-[#111111] ${item.linkCls} transition-colors pb-1 whitespace-nowrap`}
                    >
                      Apply {MATERIAL_SPECS[item.mat].label} →
                    </span>
                    <FyndIsoIcon variant={item.icon} className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {solutionTab === 'prints' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={onExplorePosters}
                className="fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] hover:bg-gradient-to-br hover:from-white hover:to-[#FFF5F3] hover:border-[#FCA5A5] p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-bold text-xl text-[#111111]">Katana Blueprint Archive</h3>
                    <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    Technical schematic drawings of Honjo Masamune and Muramasa on 300 GSM archival
                    matte stock.
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] group-hover:text-[#C83E2B] transition-colors pb-1 whitespace-nowrap">
                    Browse Katana Series →
                  </span>
                  <FyndIsoIcon variant="katana-scroll" className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => featuredPoster && onInspectPoster(featuredPoster.id)}
                className="fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] hover:bg-gradient-to-br hover:from-white hover:to-[#FFFBEB] hover:border-[#FCD34D] p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-bold text-xl text-[#111111]">
                      Matte Black Gallery Framing
                    </h3>
                    <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    Preview straight-on print sheets, mounted gallery wall scale in A4/A3/A2, and
                    300 GSM paper grain.
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] group-hover:text-[#D97706] transition-colors pb-1 whitespace-nowrap">
                    Open Frame Inspector →
                  </span>
                  <FyndIsoIcon variant="gallery-frame" className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                </div>
              </button>

              <button
                type="button"
                onClick={onExplorePosters}
                className="fynd-card group text-left rounded-2xl bg-white border-[#E5E7EB] hover:bg-gradient-to-br hover:from-white hover:to-[#EFF6FF] hover:border-[#93C5FD] p-7 sm:p-8 flex flex-col justify-between min-h-[280px] overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-bold text-xl text-[#111111]">
                      Rigid Tube Pan-India Dispatch
                    </h3>
                    <ArrowUpRight className="w-5 h-5 text-[#111111] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    ₹49 local MP shipping, ₹99 tracked courier across India, free delivery above
                    ₹999, and 7-day replacement.
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111] group-hover:text-[#0284C7] transition-colors pb-1 whitespace-nowrap">
                    Shop All Prints →
                  </span>
                  <FyndIsoIcon variant="dispatch-truck" className="w-36 h-24 shrink-0 -mr-2 -mb-3" />
                </div>
              </button>
            </div>
          )}
        </div>
      </section>


      {/* Fynd-Style Alternating Case-Study Feature Rows */}
      <section className="py-16 sm:py-20 bg-white border-b border-[#EAECEE]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C83E2B] mb-2">
              Studio Standards
            </p>
            <h2 className="font-bold text-3xl sm:text-[40px] leading-tight tracking-tight text-[#111111] [text-wrap:balance]">
              Crafted for real-world strength &amp; museum print detail
            </h2>
          </div>

          {/* Alternating Row 1: CAD Verification */}
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl bg-white overflow-hidden border border-[#E5E7EB] transition-shadow hover:shadow-[0_20px_44px_-20px_rgba(17,17,17,0.12)]">
            <div className="lg:col-span-6 bg-[#13151C] min-h-[300px] sm:min-h-[360px] flex items-center justify-center overflow-hidden">
              {thumbnails.enclosure ? (
                <img
                  src={thumbnails.enclosure}
                  alt="Watertight 3D sensor enclosure inspection render"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-[#A1A1AA]">3D Studio Inspection Preview</span>
              )}
            </div>

            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-8">
              <div>
                <h3 className="font-bold text-2xl sm:text-[28px] leading-snug text-[#111111]">
                  Automatic watertight topology &amp; wall-thickness verification before slicing
                </h3>

                <div className="mt-7 grid grid-cols-3 gap-6">
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      {quote.watertight ? 'PASS' : 'CHECK'}
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Manifold geometry check</p>
                  </div>
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      {quote.solidVolumeCm3.toFixed(1)} cm³
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Measured solid volume</p>
                  </div>
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      1.2 mm
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Calibrated min wall rule</p>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPreset('enclosure');
                    scrollToWorkbench();
                  }}
                  className="fynd-btn-secondary group inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] rounded-full bg-white hover:bg-[#111111] hover:text-white border border-[#111111] text-[#111111] text-sm font-semibold"
                >
                  <span>Inspect Enclosure in 3D</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Alternating Row 2: Samurai Art Prints */}
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl bg-white overflow-hidden border border-[#E5E7EB] transition-shadow hover:shadow-[0_20px_44px_-20px_rgba(17,17,17,0.12)]">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-8 order-2 lg:order-1">
              <div>
                <h3 className="font-bold text-2xl sm:text-[28px] leading-snug text-[#111111]">
                  Original Katana schematics &amp; samurai prints on 300 GSM archival matte paper
                </h3>

                <div className="mt-7 grid grid-cols-3 gap-6">
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      300 GSM
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Heavyweight non-glare stock</p>
                  </div>
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      A4 → A2
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Unframed or gallery framed</p>
                  </div>
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      ₹999+
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Free pan-India courier</p>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={onExplorePosters}
                  className="fynd-btn-primary group inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-sm font-semibold"
                >
                  <span>Explore Poster Archive</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 wall-daylight-stage min-h-[300px] sm:min-h-[360px] p-8 flex items-center justify-center order-1 lg:order-2">
              <div className="gallery-frame-black h-[240px] sm:h-[290px] aspect-[5/7] overflow-hidden hover:scale-[1.03]">
                {featuredPosterArt ? (
                  <img
                    src={featuredPosterArt}
                    alt={featuredPoster?.title || 'Katana blueprint poster'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-white" />
                )}
              </div>
            </div>
          </div>

          {/* Alternating Row 3: Authentic Gwalior Workshop & Enclosed CoreXY Fleet */}
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl bg-white overflow-hidden border border-[#E5E7EB] transition-shadow hover:shadow-[0_20px_44px_-20px_rgba(17,17,17,0.12)]">
            <div className="lg:col-span-6 min-h-[300px] sm:min-h-[360px] overflow-hidden bg-white">
              <img
                src={fyndAtelierHeroImg}
                alt="PosterPop Gwalior studio setup with enclosed CoreXY 3D printer, carbon drone frames, katana tsuba, and rolled samurai posters"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-8">
              <div>
                <h3 className="font-bold text-2xl sm:text-[28px] leading-snug text-[#111111]">
                  Enclosed 256 mm CoreXY production &amp; archival framing in Thatipur, Gwalior
                </h3>

                <div className="mt-7 grid grid-cols-3 gap-6">
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      0.12 mm
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Fine cosmetic detail</p>
                  </div>
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      4 Polymers
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">PLA, PETG, ABS &amp; TPU</p>
                  </div>
                  <div>
                    <p className="font-bold text-2xl sm:text-3xl text-[#111111] tabular-nums">
                      2–4 Days
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Average dispatch speed</p>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPreset('stand');
                    scrollToWorkbench();
                    window.setTimeout(() => boxXInputRef.current?.focus(), 350);
                  }}
                  className="fynd-btn-secondary group inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] rounded-full bg-white hover:bg-[#111111] hover:text-white border border-[#111111] text-[#111111] text-sm font-semibold"
                >
                  <span>Configure Custom Dimensions</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Visual Showcase Grid */}
      <section className="py-16 sm:py-20 border-b border-[#EAECEE] bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C83E2B] mb-2">
                Studio Gallery
              </p>
              <h2 className="font-bold text-2xl sm:text-4xl tracking-tight text-[#111111]">
                See what we&rsquo;re crafting in Gwalior
              </h2>
              <p className="text-sm sm:text-base text-[#52525B] mt-2">
                Select any 3D part to inspect geometry live on the PEI build plate, or open framed
                samurai prints.
              </p>
            </div>
            <button
              type="button"
              onClick={onExplorePosters}
              className="fynd-btn-primary self-start sm:self-auto px-6 py-3.5 min-h-[48px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-sm font-semibold whitespace-nowrap"
            >
              Explore All Posters →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STUDIO_SHOWCASE_ITEMS.map((item) => {
              if (item.kind === 'poster' && item.posterId) {
                const poster = posters.find((p) => p.id === item.posterId) || posters[0];
                const artUrl = posterArtMap[poster.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onInspectPoster(poster.id)}
                    className="atelier-showcase-card text-left flex flex-col justify-between group"
                  >
                    <div className="relative aspect-[4/3] w-full bg-white border-b border-[#EAECEE] p-5 flex items-center justify-center overflow-hidden">
                      <div className="gallery-frame-black h-full aspect-[5/7] overflow-hidden transition-transform duration-300 group-hover:scale-105">
                        {artUrl ? (
                          <img
                            src={artUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-white" />
                        )}
                      </div>
                    </div>
                    <div className="p-4 w-full flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-[#111111] truncate">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#52525B] truncate mt-0.5">{item.tag}</p>
                      </div>
                      <span className="font-bold text-xs text-[#C83E2B] shrink-0 tabular-nums">
                        {item.priceHint}
                      </span>
                    </div>
                  </button>
                );
              }

              const modelKey = item.modelKey || 'tsuba';
              const thumbSrc = thumbnails[modelKey];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectPreset(modelKey);
                    scrollToWorkbench();
                  }}
                  className="atelier-showcase-card text-left flex flex-col justify-between group"
                >
                  <div className="relative aspect-[4/3] w-full bg-[#13151C] border-b border-[#EAECEE] overflow-hidden flex items-center justify-center">
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-[#A1A1AA]">{item.title}</span>
                    )}
                  </div>
                  <div className="p-4 w-full flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-[#111111] truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#52525B] truncate mt-0.5">
                        {item.formatBadge} · {item.tag}
                      </p>
                    </div>
                    <span className="font-bold text-xs text-[#111111] shrink-0 tabular-nums">
                      {item.priceHint}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pure White Studio Process Video + 3-Step Workflow */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C83E2B] mb-2">
              Inside Our Studio
            </p>
            <h2 className="font-bold text-2xl sm:text-4xl tracking-tight text-[#111111]">
              Watch how custom 3D printing works
            </h2>
            <p className="text-sm sm:text-base text-[#52525B] mt-2">
              From watertight mesh verification to 0.12 mm CoreXY extrusion and quality-checked
              dispatch in Gwalior.
            </p>
          </div>

          <ProcessVideoShowcase />
        </div>
      </section>
    </div>
  );
}
