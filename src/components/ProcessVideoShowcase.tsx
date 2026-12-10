import { useEffect, useRef, useState } from 'react';
import { Cpu, PackageCheck, Pause, Play, RotateCcw, Upload } from 'lucide-react';

interface ProcessStage {
  id: number;
  stepNum: string;
  label: string;
  title: string;
  description: string;
  durationSec: number;
  specBadge: string;
  icon: typeof Upload;
}

const STAGES: ProcessStage[] = [
  {
    id: 0,
    stepNum: '01',
    label: 'Mesh Audit & Slicing',
    title: 'Upload & check price',
    description:
      'Drop your .STL, .OBJ, or .3MF file to verify manifold geometry, pick PLA/PETG/ABS/TPU, and lock an instant INR quote.',
    durationSec: 8,
    specBadge: 'Watertight check · 1.2 mm min wall rule',
    icon: Upload,
  },
  {
    id: 1,
    stepNum: '02',
    label: 'CoreXY Layer Build',
    title: 'Printed in Gwalior',
    description:
      'Our engineers calibrate support placement and slice precision toolpaths on enclosed 256 mm CoreXY machines in Thatipur.',
    durationSec: 8,
    specBadge: 'Nozzle 215°C · Textured PEI bed 60°C · 0.12 mm',
    icon: Cpu,
  },
  {
    id: 2,
    stepNum: '03',
    label: 'QC & Doorstep Dispatch',
    title: 'Tracked doorstep delivery',
    description:
      'Supports are cleanly removed, dimensional tolerances checked with digital calipers, and parts dispatched across MP and India.',
    durationSec: 8,
    specBadge: 'Rigid box cushioning · ₹49 MP / ₹99 India',
    icon: PackageCheck,
  },
];

const TOTAL_SEC = STAGES.reduce((sum, s) => sum + s.durationSec, 0);

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function ProcessVideoShowcase() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [progressSec, setProgressSec] = useState(2.2);
  const progressRef = useRef(progressSec);
  const playingRef = useRef(playing);

  progressRef.current = progressSec;
  playingRef.current = playing;

  const activeStageIndex = progressSec < 8 ? 0 : progressSec < 16 ? 1 : 2;
  const activeStage = STAGES[activeStageIndex];
  const stageLocalPct =
    activeStageIndex === 0
      ? progressSec / 8
      : activeStageIndex === 1
        ? (progressSec - 8) / 8
        : (progressSec - 16) / 8;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPlaying(false);
    }

    let rafId = 0;
    let lastTs = performance.now();
    let lastDrawTs = 0;
    let lastUiTs = 0;

    const drawFrame = (sec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 720;
      const cssH = canvas.clientHeight || 310;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const W = cssW;
      const H = cssH;

      // Dark studio enclosure chamber background
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.4, 24, W * 0.5, H * 0.5, W * 0.65);
      bgGrad.addColorStop(0, '#1C202B');
      bgGrad.addColorStop(1, '#0F1117');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Perspective CoreXY Chamber Rails
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 48; gx < W; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 48; gy < H; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      const cx = W * 0.5;
      const bedY = H * 0.7;
      const bedW = Math.min(340, W * 0.52);
      const bedH = 42;

      // Heated PEI Spring-Steel Build Plate
      ctx.fillStyle = '#252834';
      ctx.strokeStyle = '#3E4356';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - bedW * 0.58, bedY);
      ctx.lineTo(cx + bedW * 0.58, bedY);
      ctx.lineTo(cx + bedW * 0.7, bedY + bedH);
      ctx.lineTo(cx - bedW * 0.7, bedY + bedH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vermilion calibration border on PEI sheet
      ctx.strokeStyle = 'rgba(200, 62, 43, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - bedW * 0.48, bedY + 8);
      ctx.lineTo(cx + bedW * 0.48, bedY + 8);
      ctx.lineTo(cx + bedW * 0.57, bedY + bedH - 8);
      ctx.lineTo(cx - bedW * 0.57, bedY + bedH - 8);
      ctx.closePath();
      ctx.stroke();

      const stageIdx = sec < 8 ? 0 : sec < 16 ? 1 : 2;
      const t = stageIdx === 0 ? sec / 8 : stageIdx === 1 ? (sec - 8) / 8 : (sec - 16) / 8;

      if (stageIdx === 0) {
        // STAGE 01: Wireframe Mesh Scan & Wall Audit
        const compact = W < 540;
        const partW = compact ? 110 : 148;
        const partH = compact ? 74 : 92;
        const wireCx = compact ? cx - 56 : cx;
        const partTop = bedY - partH + 14;

        // Wireframe silhouette
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.4;
        for (let r = 0; r <= 6; r++) {
          const yy = partTop + (partH / 6) * r;
          ctx.beginPath();
          ctx.moveTo(wireCx - partW * 0.5, yy);
          ctx.lineTo(wireCx + partW * 0.5, yy);
          ctx.stroke();
        }
        for (let c = 0; c <= 8; c++) {
          const xx = wireCx - partW * 0.5 + (partW / 8) * c;
          ctx.beginPath();
          ctx.moveTo(xx, partTop);
          ctx.lineTo(xx, bedY + 14);
          ctx.stroke();
        }

        // Laser audit beam sweeping down
        const scanY = partTop + ((Math.sin(t * Math.PI * 2 - Math.PI / 2) + 1) / 2) * partH;
        const glowGrad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 14);
        glowGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
        glowGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.42)');
        glowGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(wireCx - partW * 0.62, scanY - 14, partW * 1.24, 28);

        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wireCx - partW * 0.62, scanY);
        ctx.lineTo(wireCx + partW * 0.62, scanY);
        ctx.stroke();

        // Dimension callouts
        const calloutX = wireCx + partW * 0.66;
        ctx.fillStyle = '#34D399';
        ctx.font = compact ? '600 10px Inter, sans-serif' : '600 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('MANIFOLD MESH: OK', calloutX, partTop + 18);
        ctx.fillStyle = '#E4E4E7';
        ctx.fillText('MIN WALL: 1.8 MM', calloutX, partTop + 36);
        ctx.fillText('256 MM ENVELOPE: FIT', calloutX, partTop + 54);
      } else if (stageIdx === 1) {
        // STAGE 02: CoreXY Gantry & Progressive Layer Printing
        const totalLayers = 22;
        const builtLayers = Math.max(2, Math.floor(t * totalLayers));
        const partW = Math.min(160, W * 0.42);
        const layerH = H < 270 ? 3.5 : 4.2;

        // Draw deposited FDM layers
        for (let l = 0; l < builtLayers; l++) {
          const ly = bedY + 12 - l * layerH;
          const taper = l > 15 ? (l - 15) * 4 : 0;
          const lw = partW - taper;
          ctx.fillStyle = l % 2 === 0 ? '#D4D4D8' : '#A1A1AA';
          ctx.fillRect(cx - lw / 2, ly - layerH + 1, lw, layerH - 1.2);
          if (l >= totalLayers - 4) {
            ctx.fillStyle = '#C83E2B';
            ctx.fillRect(cx - lw / 2, ly - layerH + 1, lw, layerH - 1.2);
          }
        }

        // Nozzle X-sweep across top active layer
        const activeY = bedY + 12 - builtLayers * layerH;
        const sweep = Math.sin(t * Math.PI * 12);
        const nozzleX = cx + sweep * (partW * 0.36);

        // Linear X carbon rail bar
        ctx.fillStyle = '#323646';
        ctx.fillRect(36, activeY - 46, W - 72, 10);
        ctx.fillStyle = '#525870';
        ctx.fillRect(36, activeY - 46, W - 72, 2);

        // Printhead carriage
        ctx.fillStyle = '#181A22';
        ctx.strokeStyle = '#6B7280';
        ctx.lineWidth = 1.2;
        ctx.fillRect(nozzleX - 20, activeY - 54, 40, 34);
        ctx.strokeRect(nozzleX - 20, activeY - 54, 40, 34);

        // Cooling fan shroud accent
        ctx.fillStyle = '#C83E2B';
        ctx.fillRect(nozzleX - 12, activeY - 48, 24, 14);

        // Brass nozzle tip + glowing molten filament bead
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(nozzleX - 6, activeY - 20);
        ctx.lineTo(nozzleX + 6, activeY - 20);
        ctx.lineTo(nozzleX, activeY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(251, 146, 60, 0.9)';
        ctx.beginPath();
        ctx.arc(nozzleX, activeY, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Live slicer telemetry text
        ctx.fillStyle = '#F4F4F5';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`LAYER ${builtLayers} / ${totalLayers} · 0.12 MM`, 20, H - 18);
      } else {
        // STAGE 03: Caliper Inspection & Rigid Box Packaging
        const slideOffset = Math.min(1, t * 1.4);
        const partW = Math.min(140, W * 0.36);
        const partH = H < 270 ? 74 : 88;
        const partY = bedY + 12 - partH;

        // Completed finished part
        ctx.fillStyle = '#E4E4E7';
        ctx.fillRect(cx - partW / 2, partY, partW, partH);
        ctx.fillStyle = '#C83E2B';
        ctx.fillRect(cx - partW / 2, partY, partW, 14);

        // Crisp tolerance check frame around part
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + 0.5 * slideOffset})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - partW / 2 - 12, partY - 12, partW + 24, partH + 24);

        // Dynamic-width inspection badge fitted to measured text width
        const badgeText = 'QC PASSED · ±0.15 MM · DISPATCH';
        ctx.font = '600 11px Inter, sans-serif';
        const measuredTextWidth = ctx.measureText(badgeText).width;
        const pillW = Math.min(W - 32, Math.ceil(measuredTextWidth) + 28);
        const pillH = 26;
        const pillY = Math.max(40, partY - 48);

        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx - pillW / 2, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#34D399';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, cx, pillY + pillH / 2 + 0.5);
        ctx.textBaseline = 'alphabetic';
      }

      // Top-left live camera watermark
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`GWALIOR COREXY BAY · STEP ${STAGES[stageIdx].stepNum}`, 20, 28);

      ctx.restore();
    };

    let lastDrawnSec = -1;
    const loop = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      if (playingRef.current) {
        const next = (progressRef.current + dt) % TOTAL_SEC;
        progressRef.current = next;
        if (now - lastUiTs >= 200) {
          lastUiTs = now;
          setProgressSec(next);
        }
        if (now - lastDrawTs >= 40) {
          lastDrawTs = now;
          lastDrawnSec = next;
          drawFrame(progressRef.current);
        }
      } else if (lastDrawnSec !== progressRef.current) {
        lastDrawnSec = progressRef.current;
        drawFrame(progressRef.current);
      }

      rafId = requestAnimationFrame(loop);
    };

    drawFrame(progressRef.current);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  const jumpToStage = (stageIndex: number) => {
    const startSec = stageIndex === 0 ? 0.5 : stageIndex === 1 ? 8.5 : 16.5;
    progressRef.current = startSec;
    setProgressSec(startSec);
    setPlaying(true);
  };

  return (
    <div className="space-y-6">
      {/* Interactive CoreXY Process Video Player */}
      <div className="rounded-3xl border border-[#E4E6EB] bg-[#13151C] overflow-hidden shadow-[0_22px_50px_-20px_rgba(17,17,17,0.14)]">
        <div className="relative h-[250px] sm:h-[310px] bg-[#0F1117]">
          <canvas
            ref={canvasRef}
            aria-label="Interactive simulation video of the custom 3D printing process in Gwalior"
            className="w-full h-full block"
          />

          {/* Top-right Spec Badge */}
          <div className="hidden sm:block absolute top-3.5 right-3.5 rounded-full bg-[#13151C]/90 border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold text-white">
            {activeStage.specBadge}
          </div>
        </div>

        {/* Dedicated Docked Player Controls Bar (Zero Canvas Overlap) */}
        <div className="border-t border-white/10 bg-[#13151C] px-4 sm:px-6 py-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setPlaying((prev) => !prev)}
                aria-label={playing ? 'Pause process video' : 'Play process video'}
                className="w-9 h-9 rounded-full bg-[#C83E2B] hover:bg-[#A93221] text-white flex items-center justify-center shrink-0 transition-colors"
              >
                {playing ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                )}
              </button>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-white truncate">
                  {activeStage.stepNum}. {activeStage.label}
                </p>
                <p className="text-[11px] text-[#9CA3AF] tabular-nums">
                  {formatTimer(progressSec)} / {formatTimer(TOTAL_SEC)} · Studio Fabrication Reel
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => jumpToStage(0)}
              aria-label="Replay process video from step 1"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 text-[11px] font-semibold text-[#E4E4E7] hover:text-white hover:border-white/35 transition-colors shrink-0"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Replay</span>
            </button>
          </div>

          {/* 3-Chapter Clickable Progress Track */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {STAGES.map((stage, idx) => {
              const fill =
                idx < activeStageIndex ? 100 : idx > activeStageIndex ? 0 : stageLocalPct * 100;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  aria-label={`Jump video to step ${stage.stepNum}: ${stage.label}`}
                  className="group text-left space-y-1.5 focus:outline-none"
                >
                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, fill))}%` }}
                      className="h-full bg-[#C83E2B] transition-[width] duration-75"
                    />
                  </div>
                  <span
                    className={`block text-[10px] sm:text-[11px] font-medium truncate transition-colors ${
                      idx === activeStageIndex
                        ? 'text-white font-semibold'
                        : 'text-[#9CA3AF] group-hover:text-white'
                    }`}
                  >
                    {stage.stepNum}. {stage.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Synchronized 3-Step Workflow Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {STAGES.map((stage, idx) => {
          const IconComp = stage.icon;
          const active = idx === activeStageIndex;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => jumpToStage(idx)}
              className={`group text-left rounded-2xl border p-8 transition-all duration-200 hover:-translate-y-1 ${
                active
                  ? 'bg-white border-[#111111] shadow-[0_18px_36px_-18px_rgba(17,17,17,0.16)]'
                  : 'bg-white border-[#E4E6EB] hover:border-[#C83E2B]'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-bold text-sm text-[#C83E2B] tabular-nums">
                  {stage.stepNum}
                </span>
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all duration-200 ${
                    active
                      ? 'bg-[#C83E2B] border-[#C83E2B] text-white'
                      : 'bg-[#F4F5F7] border-[#E4E6EB] text-[#6B7280] group-hover:bg-[#C83E2B] group-hover:border-[#C83E2B] group-hover:text-white'
                  }`}
                >
                  <IconComp className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <h3 className="font-bold text-lg text-[#111111]">{stage.title}</h3>
              <p className="text-sm text-[#52525B] mt-2.5 leading-relaxed">{stage.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
