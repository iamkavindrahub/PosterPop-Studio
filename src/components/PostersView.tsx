import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Eye, Frame, Layers, Sparkles } from 'lucide-react';
import { SIZE_SPECS } from '../data/catalog';
import type {
  CatalogOverrideRecord,
  CatalogueDisplayMode,
  PosterAngle,
  PosterCategoryFilter,
  PosterProduct,
  PosterSize,
} from '../types/studio';
import { getPosterPrice } from '../utils/pricing';

interface PostersViewProps {
  posters: PosterProduct[];
  posterArtMap: Record<string, string>;
  catalogOverrides?: Record<string, CatalogOverrideRecord>;
  onSelectCardSize: (posterId: string, size: PosterSize) => void;
  onSelectCardFrame: (posterId: string, withFrame: boolean) => void;
  onSetAllSize: (size: PosterSize) => void;
  onSetAllFrame: (withFrame: boolean) => void;
  onAddToBag: (posterId: string) => void;
  onInspectPoster: (posterId: string) => void;
}

export function PostersView({
  posters,
  posterArtMap,
  catalogOverrides = {},
  onSelectCardSize,
  onSelectCardFrame,
  onSetAllSize,
  onSetAllFrame,
  onAddToBag,
  onInspectPoster,
}: PostersViewProps) {
  const [heroPosterId, setHeroPosterId] = useState<string>(posters[0]?.id || 'honjo-masamune');
  const [heroAngle, setHeroAngle] = useState<PosterAngle>('straight');
  const [categoryFilter, setCategoryFilter] = useState<PosterCategoryFilter>('all');
  const [displayMode, setDisplayMode] = useState<CatalogueDisplayMode>('card');
  const [globalFrame, setGlobalFrame] = useState<boolean>(false);
  const [mobileShowAll, setMobileShowAll] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const heroPoster = posters.find((p) => p.id === heroPosterId) || posters[0];
  const heroArtUrl = posterArtMap[heroPoster.id] || '';

  const filteredPosters = posters.filter((p) =>
    categoryFilter === 'all' ? true : p.category === categoryFilter,
  );
  const limitMobile = isMobile && !mobileShowAll && filteredPosters.length > 4;
  const visiblePosters = limitMobile ? filteredPosters.slice(0, 4) : filteredPosters;

  const katanaCount = posters.filter((p) => p.category === 'katana').length;
  const samuraiCount = posters.filter((p) => p.category === 'samurai').length;

  return (
    <div className="bg-white">
      {/* Centered Editorial Hero + Centered 3-Angle Photo Inspector on Pure White */}
      <section className="border-b border-[#EAECEE] bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-18">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="flex justify-center">
              <p className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#D4D6DC] text-xs font-semibold uppercase tracking-wider text-[#52525B] shadow-2xs">
                <Frame className="w-3.5 h-3.5 text-[#C83E2B] shrink-0" aria-hidden="true" />
                <span>
                  300 GSM Matte Paper <span aria-hidden="true">·</span> Gwalior Print Studio
                </span>
              </p>
            </div>

            <h1 className="font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.06] tracking-[-0.03em] text-[#111111] [text-wrap:balance]">
              Original <span className="text-[#C83E2B]">Katana Blueprints</span> &amp; Samurai Art
              Prints
            </h1>

            <p className="text-base sm:text-lg text-[#52525B] leading-relaxed max-w-2xl mx-auto">
              Printed to order on heavy{' '}
              <span className="font-semibold text-[#111111]">300 GSM matte art paper</span> in
              Gwalior. Available unframed or ready to hang in a{' '}
              <span className="font-semibold text-[#111111]">solid matte black gallery frame</span>.
            </p>

            {/* Centered Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href="#poster-catalogue"
                className="fynd-btn-primary group inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[52px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-sm sm:text-base font-semibold whitespace-nowrap"
              >
                <span>Browse Posters</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </a>
              <button
                type="button"
                onClick={() => onInspectPoster(heroPoster.id)}
                className="fynd-btn-secondary inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] rounded-full bg-white hover:bg-[#F5F6F8] text-[#111111] border border-[#D4D6DC] text-sm sm:text-base font-semibold whitespace-nowrap"
              >
                <Eye className="w-4 h-4 text-[#52525B]" aria-hidden="true" />
                <span>Inspect Print &amp; Frame</span>
              </button>
            </div>

            {/* Centered 3-Column Metrics */}
            <div className="max-w-2xl mx-auto pt-7 border-t border-[#E5E7EB] grid grid-cols-3 gap-6 text-center text-xs sm:text-sm">
              <div>
                <span className="font-bold text-xl sm:text-2xl text-[#111111] block tabular-nums">
                  300 GSM
                </span>
                <span className="text-[#52525B]">Thick non-glare stock</span>
              </div>
              <div>
                <span className="font-bold text-xl sm:text-2xl text-[#111111] block tabular-nums">
                  ₹49 / ₹99
                </span>
                <span className="text-[#52525B]">Free shipping ₹999+</span>
              </div>
              <div>
                <span className="font-bold text-xl sm:text-2xl text-[#111111] block">
                  UPI &amp; COD
                </span>
                <span className="text-[#52525B]">7-day damage replacement</span>
              </div>
            </div>
          </div>

          {/* Centered 3-Angle Photo Inspector Card */}
          <div className="max-w-4xl mx-auto mt-10">
            <div className="rounded-3xl bg-white border border-[#E4E6EB] p-5 sm:p-7 shadow-[0_24px_56px_-18px_rgba(17,17,17,0.09)]">
              <div
                className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-[#E4E6EB] bg-[#F6F7F9] p-1 gap-1 mb-4"
                role="tablist"
                aria-label="Inspection angles"
              >
                {(
                  [
                    ['straight', 'Straight-On Print', Layers],
                    ['wall', 'Framed on Wall', Frame],
                    ['closeup', '300 GSM Close-Up', Sparkles],
                  ] as [PosterAngle, string, typeof Layers][]
                ).map(([angle, label, IconComp]) => (
                  <button
                    key={angle}
                    type="button"
                    role="tab"
                    aria-selected={heroAngle === angle}
                    onClick={() => setHeroAngle(angle)}
                    className={`py-2.5 px-3 min-h-[42px] rounded-lg text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all ${
                      heroAngle === angle
                        ? 'font-semibold bg-[#111111] text-white shadow-xs'
                        : 'font-medium text-[#52525B] hover:text-[#111111] hover:bg-white/60'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Stage Container */}
              <div
                className={`relative h-[340px] sm:h-[400px] rounded-2xl border border-[#E4E6EB] flex items-center justify-center overflow-hidden p-5 transition-colors ${
                  heroAngle === 'wall' ? 'wall-daylight-stage' : 'bg-white'
                }`}
              >
                {heroAngle === 'straight' && (
                  <div className="h-full flex items-center justify-center">
                    <div className="gallery-print-only h-full aspect-[5/7] overflow-hidden bg-white hover:scale-[1.02]">
                      {heroArtUrl && (
                        <img
                          src={heroArtUrl}
                          alt={`${heroPoster.title} straight-on print`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  </div>
                )}

                {heroAngle === 'wall' && (
                  <div className="w-full h-full flex flex-col items-center justify-between py-2">
                    <div className="flex-1 flex items-center justify-center w-full">
                      <div className="gallery-frame-black h-[230px] sm:h-[270px] aspect-[5/7] overflow-hidden hover:scale-[1.02]">
                        {heroArtUrl && (
                          <img
                            src={heroArtUrl}
                            alt={`${heroPoster.title} framed on gallery wall`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                    </div>
                    <div className="w-4/5 max-w-xs pt-3">
                      <div className="h-2 rounded-full bg-[#D6C7B2] border-t border-[#BFA98E]" />
                      <p className="text-[11px] text-[#52525B] text-center mt-1.5 tabular-nums">
                        A3 size (297 × 420 mm) in matte black frame
                      </p>
                    </div>
                  </div>
                )}

                {heroAngle === 'closeup' && (
                  <div className="relative w-full h-full rounded-xl overflow-hidden border border-[#E4E6EB] bg-white">
                    {heroArtUrl && (
                      <img
                        src={heroArtUrl}
                        alt={`${heroPoster.title} 300 GSM paper texture close-up`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-[2.15] origin-center"
                      />
                    )}
                    <div className="paper-grain-overlay absolute inset-0 pointer-events-none" />
                    <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 border border-[#E4E6EB] px-3.5 py-2 text-xs text-[#111111]">
                      <span className="font-semibold">Macro Detail:</span> 300 GSM matte paper &amp;
                      crisp linework
                    </div>
                  </div>
                )}
              </div>

              {/* 4 Artwork Thumbnails + Real Photo Test Button */}
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {posters.slice(0, 4).map((item) => {
                    const active = item.id === heroPoster.id;
                    const url = posterArtMap[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setHeroPosterId(item.id)}
                        aria-label={`Preview ${item.title}`}
                        className={`w-12 h-16 rounded-xl overflow-hidden border-2 transition-all duration-150 ${
                          active
                            ? 'border-[#C83E2B] scale-105 shadow-xs'
                            : 'border-[#E4E6EB] opacity-75 hover:opacity-100 hover:-translate-y-0.5'
                        }`}
                      >
                        {url && (
                          <img
                            src={url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span className="text-xs sm:text-sm font-semibold text-[#111111] truncate max-w-[200px]">
                    {heroPoster.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectPoster(heroPoster.id)}
                    className="fynd-btn-secondary group inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-full bg-[#F6F7F9] hover:bg-[#111111] hover:text-white border border-[#111111] text-xs sm:text-sm font-semibold text-[#111111] whitespace-nowrap shrink-0"
                  >
                    <span>Test Real Photo</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Poster Catalogue Section */}
      <section id="poster-catalogue" className="py-14 sm:py-18 bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#EAECEE]">
            <div>
              <h2 className="font-bold text-2xl sm:text-4xl tracking-tight text-[#111111]">
                Poster Catalogue
              </h2>
              <p className="text-sm sm:text-base text-[#52525B] mt-1">
                Pick your size and choose between{' '}
                <span className="font-semibold text-[#111111]">Print only</span> or{' '}
                <span className="font-semibold text-[#111111]">With black frame</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex rounded-xl border border-[#E4E6EB] bg-[#F6F7F9] p-1 gap-1"
                role="group"
                aria-label="Catalogue display mode"
              >
                <button
                  type="button"
                  onClick={() => setDisplayMode('card')}
                  className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm whitespace-nowrap transition-all ${
                    displayMode === 'card'
                      ? 'font-semibold bg-white text-[#111111] shadow-xs'
                      : 'font-medium text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  Card View
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('wall')}
                  className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm whitespace-nowrap transition-all ${
                    displayMode === 'wall'
                      ? 'font-semibold bg-white text-[#111111] shadow-xs'
                      : 'font-medium text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  Room Wall Scale
                </button>
              </div>

              <div
                className="inline-flex rounded-xl border border-[#E4E6EB] bg-[#F6F7F9] p-1 gap-1"
                role="group"
                aria-label="Set frame option for all posters"
              >
                <button
                  type="button"
                  onClick={() => {
                    setGlobalFrame(false);
                    onSetAllFrame(false);
                  }}
                  className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm whitespace-nowrap transition-all ${
                    !globalFrame
                      ? 'font-semibold bg-white text-[#111111] shadow-xs'
                      : 'font-medium text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  All: Print only
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGlobalFrame(true);
                    onSetAllFrame(true);
                  }}
                  className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm whitespace-nowrap transition-all ${
                    globalFrame
                      ? 'font-semibold bg-white text-[#111111] shadow-xs'
                      : 'font-medium text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  All: With black frame
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter + Global Size Switcher */}
          <div className="pt-6 pb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {(
                [
                  ['all', `All Prints (${posters.length})`, Layers],
                  ['katana', `Katana Blueprints (${katanaCount})`, Sparkles],
                  ['samurai', `Samurai Art (${samuraiCount})`, Frame],
                ] as [PosterCategoryFilter, string, typeof Layers][]
              ).map(([cat, label, IconComp]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setMobileShowAll(false);
                  }}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-full text-xs sm:text-sm border whitespace-nowrap transition-all ${
                    categoryFilter === cat
                      ? 'font-semibold bg-[#111111] text-white border-[#111111] shadow-xs'
                      : 'font-medium bg-white text-[#52525B] border-[#E4E6EB] hover:border-[#111111] hover:text-[#111111]'
                  }`}
                >
                  <IconComp
                    className={`w-4 h-4 shrink-0 ${
                      categoryFilter === cat ? 'text-[#C83E2B]' : 'text-[#52525B]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <span className="text-[#52525B] font-medium">Set all sizes:</span>
              <div className="inline-flex rounded-xl border border-[#E4E6EB] bg-[#F6F7F9] p-1 gap-1">
                {(['A4', 'A3', 'A2'] as PosterSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onSetAllSize(sz)}
                    className="px-3.5 py-1.5 min-h-[36px] rounded-lg font-semibold text-[#111111] hover:bg-white transition-colors"
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Poster Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visiblePosters.map((poster) => {
              const spec = SIZE_SPECS[poster.selectedSize] || SIZE_SPECS.A3;
              const price = getPosterPrice(poster.selectedSize, poster.withFrame);
              const artUrl = posterArtMap[poster.id];
              const frameClass = poster.withFrame ? 'gallery-frame-black' : 'gallery-print-only';

              return (
                <article
                  key={poster.id}
                  className="atelier-showcase-card group flex flex-col justify-between"
                >
                  <div>
                    {displayMode === 'wall' ? (
                      <div className="wall-daylight-stage relative h-72 border-b border-[#EAECEE] p-4 flex flex-col items-center justify-between overflow-hidden">
                        <div className="flex-1 flex items-center justify-center w-full">
                          <div
                            style={{ transform: `scale(${spec.wallScale})` }}
                            className={`${frameClass} h-48 aspect-[5/7] overflow-hidden origin-center group-hover:scale-[1.03]`}
                          >
                            {artUrl && (
                              <img
                                src={artUrl}
                                alt={poster.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                        </div>
                        <div className="w-full pt-2">
                          <div className="h-1.5 rounded-full bg-[#D6C7B2] border-t border-[#BFA98E]" />
                          <div className="flex items-center justify-between text-xs text-[#52525B] mt-1.5">
                            <span>Wall scale: {spec.label}</span>
                            <button
                              type="button"
                              onClick={() => onInspectPoster(poster.id)}
                              className="font-semibold text-[#111111] hover:text-[#C83E2B] underline"
                            >
                              Inspect
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative h-72 bg-[#F6F7F9] border-b border-[#EAECEE] p-5 flex items-center justify-center overflow-hidden">
                        <div
                          className={`${frameClass} h-full aspect-[5/7] overflow-hidden transition-transform duration-300 group-hover:scale-[1.04]`}
                        >
                          {artUrl && (
                            <img
                              src={artUrl}
                              alt={poster.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectPoster(poster.id)}
                          aria-label={`Inspect ${poster.title}`}
                          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-4 py-2 min-h-[36px] rounded-full bg-white hover:bg-[#111111] hover:text-white border border-[#D4D6DC] text-xs font-semibold text-[#111111] transition-colors shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    )}

                    <div className="p-4 space-y-3">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#52525B]">
                          {poster.categoryLabel}
                        </span>
                        <h3 className="font-bold text-base text-[#111111] leading-snug mt-0.5">
                          {poster.title}
                        </h3>
                        <p className="text-xs text-[#52525B] mt-0.5 tabular-nums">
                          {spec.dims} · 300 GSM Matte
                        </p>
                      </div>

                      <div className="grid grid-cols-3 rounded-xl border border-[#E4E6EB] bg-[#F6F7F9] p-1 gap-1">
                        {(['A4', 'A3', 'A2'] as PosterSize[]).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            aria-label={`${poster.title} size ${sz}`}
                            onClick={() => onSelectCardSize(poster.id, sz)}
                            className={`py-2 min-h-[38px] rounded-lg text-xs sm:text-sm tabular-nums transition-colors ${
                              poster.selectedSize === sz
                                ? 'font-semibold bg-[#111111] text-white'
                                : 'font-medium text-[#52525B] hover:text-[#111111]'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 rounded-xl border border-[#E4E6EB] bg-[#F6F7F9] p-1 gap-1">
                        <button
                          type="button"
                          aria-label={`${poster.title} print only`}
                          onClick={() => onSelectCardFrame(poster.id, false)}
                          className={`py-2 px-2 min-h-[38px] rounded-lg text-xs whitespace-nowrap transition-colors ${
                            !poster.withFrame
                              ? 'font-semibold bg-[#111111] text-white'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          Print only
                        </button>
                        <button
                          type="button"
                          aria-label={`${poster.title} with black frame`}
                          onClick={() => onSelectCardFrame(poster.id, true)}
                          className={`py-2 px-2 min-h-[38px] rounded-lg text-xs whitespace-nowrap transition-colors ${
                            poster.withFrame
                              ? 'font-semibold bg-[#111111] text-white'
                              : 'font-medium text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          With black frame
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-[#EAECEE] space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-xl text-[#111111] tabular-nums">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-medium text-[#52525B]">
                        {catalogOverrides[poster.id]?.inStock === false
                          ? 'Out of stock'
                          : poster.withFrame
                            ? 'With black frame'
                            : 'Print only'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={catalogOverrides[poster.id]?.inStock === false}
                      onClick={() => onAddToBag(poster.id)}
                      className="fynd-btn-primary w-full py-3.5 px-5 min-h-[46px] rounded-full bg-[#C83E2B] hover:bg-[#A93221] text-white text-sm font-semibold tabular-nums"
                    >
                      {catalogOverrides[poster.id]?.inStock === false
                        ? 'Temporarily Out of Stock'
                        : `Add ${poster.title.split(' ')[0]} · ₹${price.toLocaleString('en-IN')}`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {isMobile && filteredPosters.length > 4 && (
            <div className="mt-8 text-center md:hidden">
              <button
                type="button"
                onClick={() => setMobileShowAll((prev) => !prev)}
                className="w-full sm:w-auto px-6 py-4 min-h-[48px] rounded-full bg-white hover:bg-[#F5F6F8] border border-[#111111] text-sm font-semibold text-[#111111] transition-colors"
              >
                {mobileShowAll
                  ? 'Show fewer posters'
                  : `See all ${filteredPosters.length} posters`}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
