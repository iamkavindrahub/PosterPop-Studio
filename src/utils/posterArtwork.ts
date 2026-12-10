import type { PosterProduct } from '../types/studio';

const artworkCache = new Map<string, string>();

export function getPosterArtUrl(poster: PosterProduct): string {
  const cached = artworkCache.get(poster.id);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = renderPosterCanvasDataUrl(poster);
  if (url) artworkCache.set(poster.id, url);
  return url;
}

function renderPosterCanvasDataUrl(poster: PosterProduct): string {
  const canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = 980;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const W = canvas.width;
  const H = canvas.height;
  const isBlueprint = poster.category === 'katana';

  ctx.fillStyle = isBlueprint ? '#F7F4EC' : '#18181B';
  if (poster.id === 'crimson-fuji-wave') ctx.fillStyle = '#F4EFE4';
  if (poster.id === 'bushido-crest') ctx.fillStyle = '#FAF8F3';
  ctx.fillRect(0, 0, W, H);

  if (isBlueprint) {
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.065)';
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, H - 40);
      ctx.stroke();
    }
    for (let y = 40; y < H; y += 28) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(W - 40, y);
      ctx.stroke();
    }
  }

  const borderInk = poster.id === 'kitsune-maple' ? '#F5F2EB' : '#18181B';
  ctx.strokeStyle = borderInk;
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, W - 92, H - 92);

  const markLen = 14;
  [
    [36, 36],
    [W - 36, 36],
    [36, H - 36],
    [W - 36, H - 36],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.moveTo(cx - markLen, cy);
    ctx.lineTo(cx + markLen, cy);
    ctx.moveTo(cx, cy - markLen);
    ctx.lineTo(cx, cy + markLen);
    ctx.stroke();
  });

  ctx.fillStyle = borderInk;
  ctx.font = '600 13px "DM Sans", sans-serif';
  ctx.fillText(
    isBlueprint
      ? 'TECHNICAL SCHEMATIC · GWALIOR ATELIER'
      : 'STUDIO WOODBLOCK EDITION · 300 GSM',
    66,
    78,
  );

  ctx.save();
  if (poster.id === 'honjo-masamune') {
    drawKatanaSchematic(ctx, W, H, '#18181B', '#C83E2B', -0.68, false);
  } else if (poster.id === 'muramasa-hamon') {
    drawKatanaSchematic(ctx, W, H, '#18181B', '#B91C1C', -0.62, true);
  } else if (poster.id === 'kogarasu-maru') {
    drawKatanaSchematic(ctx, W, H, '#18181B', '#C83E2B', -0.74, false);
  } else if (poster.id === 'odachi-greatsword') {
    drawOdachiSchematic(ctx, W, H);
  } else if (poster.id === 'iron-tsuba-guard') {
    drawTsubaOrthographic(ctx, W, H);
  } else if (poster.id === 'kitsune-maple') {
    drawKitsuneWoodblock(ctx, W, H);
  } else if (poster.id === 'crimson-fuji-wave') {
    drawCrimsonFujiWave(ctx, W, H);
  } else {
    drawBushidoCrest(ctx, W, H);
  }
  ctx.restore();

  // Vermilion hanko studio stamp
  ctx.fillStyle = '#C83E2B';
  ctx.fillRect(W - 108, H - 122, 42, 42);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 102, H - 116, 30, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('印', W - 95, H - 95);

  ctx.fillStyle = borderInk;
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(poster.title.toUpperCase(), 66, H - 96);

  ctx.font = '500 14px "DM Sans", sans-serif';
  ctx.globalAlpha = 0.78;
  ctx.fillText(poster.subtitle, 66, H - 68);
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/png');
}

function drawKatanaSchematic(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  mainInk: string,
  accentInk: string,
  angleRad: number,
  showHamonWave: boolean,
) {
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.45, 165, 0, Math.PI * 2);
  ctx.fillStyle = accentInk;
  ctx.globalAlpha = 0.14;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = mainInk;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.45, 205, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.translate(W / 2, H * 0.46);
  ctx.rotate(angleRad);

  ctx.fillStyle = mainInk;
  ctx.fillRect(-310, -13, 145, 26);
  ctx.strokeStyle = '#F7F4EC';
  ctx.lineWidth = 2;
  for (let x = -298; x <= -180; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, -11);
    ctx.lineTo(x + 11, 0);
    ctx.lineTo(x, 11);
    ctx.lineTo(x - 11, 0);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.fillStyle = accentInk;
  ctx.fillRect(-165, -34, 11, 68);

  ctx.beginPath();
  ctx.moveTo(-154, -11);
  ctx.quadraticCurveTo(60, -22, 295, -14);
  ctx.lineTo(325, 0);
  ctx.quadraticCurveTo(60, 12, -154, 11);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = mainInk;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-154, -3);
  ctx.quadraticCurveTo(60, -11, 292, -5);
  ctx.strokeStyle = mainInk;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (showHamonWave) {
    ctx.beginPath();
    for (let bx = -145; bx < 285; bx += 14) {
      const wy = 4 + Math.sin(bx * 0.14) * 3.5;
      if (bx === -145) ctx.moveTo(bx, wy);
      else ctx.lineTo(bx, wy);
    }
    ctx.strokeStyle = accentInk;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = mainInk;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(110, 210);
  ctx.lineTo(185, 210);
  ctx.lineTo(220, 265);
  ctx.stroke();
  ctx.fillStyle = mainInk;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('NAGASA: 73.6 CM · TAMAHAGANE', 110, 200);

  ctx.beginPath();
  ctx.moveTo(410, 685);
  ctx.lineTo(480, 625);
  ctx.lineTo(575, 625);
  ctx.stroke();
  ctx.fillText('SORI CURVATURE: 1.9 CM', 415, 615);
}

function drawOdachiSchematic(ctx: CanvasRenderingContext2D, W: number, _H: number) {
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(115, 135);
  ctx.lineTo(115, 785);
  ctx.stroke();
  for (let y = 135; y <= 785; y += 25) {
    ctx.beginPath();
    ctx.moveTo(105, y);
    ctx.lineTo(115, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#18181B';
  ctx.fillRect(W / 2 - 12, 575, 24, 210);
  ctx.fillStyle = '#C83E2B';
  ctx.fillRect(W / 2 - 38, 563, 76, 12);

  ctx.beginPath();
  ctx.moveTo(W / 2 - 10, 563);
  ctx.quadraticCurveTo(W / 2 - 18, 340, W / 2 - 6, 155);
  ctx.lineTo(W / 2 + 5, 130);
  ctx.quadraticCurveTo(W / 2 + 14, 340, W / 2 + 10, 563);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  (
    [
      [525, 280, 'SHINOGI-ZUKURI'],
      [525, 430, 'BO-HI GROOVE'],
      [525, 580, 'NAKAGO TANG'],
    ] as [number, number, string][]
  ).forEach(([cx, cy, label]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.strokeStyle = '#18181B';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx, cy + 28);
    ctx.lineTo(cx - 14, cy);
    ctx.closePath();
    ctx.fillStyle = '#C83E2B';
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(label, cx - 44, cy + 64);
  });
}

function drawTsubaOrthographic(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const cx = W / 2;
  const cy = H * 0.44;
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 156, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68);
    ctx.lineTo(cx + Math.cos(a) * 156, cy + Math.sin(a) * 156);
    ctx.stroke();
  }

  ctx.fillStyle = '#F7F4EC';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 48, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#C83E2B';
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 34);
  ctx.lineTo(cx + 9, cy - 34);
  ctx.lineTo(cx + 12, cy + 34);
  ctx.lineTo(cx - 12, cy + 34);
  ctx.closePath();
  ctx.fill();

  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(cx - 220, cy);
  ctx.lineTo(cx + 220, cy);
  ctx.moveTo(cx, cy - 220);
  ctx.lineTo(cx, cy + 220);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawKitsuneWoodblock(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const cx = W / 2;
  const cy = H * 0.44;

  ctx.beginPath();
  ctx.arc(cx, cy - 20, 175, 0, Math.PI * 2);
  ctx.fillStyle = '#C83E2B';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - 85, cy - 135);
  ctx.lineTo(cx - 115, cy - 225);
  ctx.lineTo(cx - 35, cy - 165);
  ctx.lineTo(cx + 35, cy - 165);
  ctx.lineTo(cx + 115, cy - 225);
  ctx.lineTo(cx + 85, cy - 135);
  ctx.quadraticCurveTo(cx + 125, cy - 20, cx, cy + 135);
  ctx.quadraticCurveTo(cx - 125, cy - 20, cx - 85, cy - 135);
  ctx.closePath();
  ctx.fillStyle = '#FAF8F5';
  ctx.fill();
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = '#C83E2B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 68, cy - 38);
  ctx.lineTo(cx - 24, cy - 18);
  ctx.moveTo(cx + 68, cy - 38);
  ctx.lineTo(cx + 24, cy - 18);
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.ellipse(cx - 46, cy - 16, 18, 7, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 46, cy - 16, 18, 7, -0.25, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrimsonFujiWave(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.beginPath();
  ctx.arc(W * 0.64, H * 0.34, 115, 0, Math.PI * 2);
  ctx.fillStyle = '#C83E2B';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(140, 610);
  ctx.quadraticCurveTo(310, 460, 355, 360);
  ctx.lineTo(405, 360);
  ctx.quadraticCurveTo(455, 460, 615, 610);
  ctx.closePath();
  ctx.fillStyle = '#18181B';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(355, 360);
  ctx.lineTo(405, 360);
  ctx.lineTo(432, 425);
  ctx.lineTo(402, 412);
  ctx.lineTo(380, 434);
  ctx.lineTo(356, 410);
  ctx.lineTo(328, 426);
  ctx.closePath();
  ctx.fillStyle = '#FAF8F5';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(46, 610);
  ctx.bezierCurveTo(180, 470, 320, 520, 345, 620);
  ctx.bezierCurveTo(440, 560, 560, 580, W - 46, 635);
  ctx.lineTo(W - 46, 780);
  ctx.lineTo(46, 780);
  ctx.closePath();
  ctx.fillStyle = '#27272A';
  ctx.fill();
}

function drawBushidoCrest(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const cx = W / 2;
  const cy = H * 0.44;
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.arc(cx, cy - 25, 110, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.arc(cx, cy - 55, 95, 0.85 * Math.PI, 0.15 * Math.PI, true);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C83E2B';
  ctx.fillRect(cx - 12, cy - 135, 24, 270);
  ctx.fillStyle = '#18181B';
  ctx.fillRect(cx - 115, cy - 12, 230, 24);
}
