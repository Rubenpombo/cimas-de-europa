import type { FallReport, SummitReport } from '../types/game';
import type { MountainDefinition } from '../types/mountain';
import { clamp, lerp } from '../core/physics';
import { blendHex, hexWithAlpha } from './mountainArt';

const CARD_WIDTH = 720;
const CARD_HEIGHT = 1020;

function formatTimeSec(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const wholeSec = Math.floor(rem);
  const tenths = Math.floor((rem - wholeSec) * 10);
  return `${mins}:${String(wholeSec).padStart(2, '0')}.${tenths}`;
}

function formatDateSpanish(dateIso: string): string {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return dateIso.slice(0, 10);
  try {
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).toUpperCase();
  } catch {
    return dateIso.slice(0, 10);
  }
}

function sampleProfile(profile: number[], u: number): number {
  if (profile.length === 0) return 0.5;
  if (profile.length === 1) return profile[0];
  const scaled = clamp(u, 0, 1) * (profile.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(profile.length - 1, i0 + 1);
  return lerp(profile[i0], profile[i1], scaled - i0);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const candidate = current ? `${current} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function createOffscreenCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function drawPaperBase(ctx: CanvasRenderingContext2D): void {
  // Warm archival European postcard stock
  ctx.fillStyle = '#F6F0E4';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle tactile paper fiber lines
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.045)';
  ctx.lineWidth = 1;
  for (let y = 12; y < CARD_HEIGHT; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CARD_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp vintage editorial double border
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, CARD_WIDTH - 40, CARD_HEIGHT - 40);

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(28, 28, CARD_WIDTH - 56, CARD_HEIGHT - 56);
}

function drawMountainArtworkPanel(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  x: number,
  y: number,
  w: number,
  h: number,
  mood: 'summit' | 'fall',
  flagColors?: [string, string, string]
): { peakX: number; peakY: number; baseY: number } {
  const { palette, silhouetteProfile } = mountain;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // 1. Multi-stop poster sky gradient
  const skyGrad = ctx.createLinearGradient(0, y, 0, y + h);
  if (mood === 'summit') {
    skyGrad.addColorStop(0, palette.skyTop);
    skyGrad.addColorStop(0.55, palette.skyMid);
    skyGrad.addColorStop(1, palette.skyBottom);
  } else {
    skyGrad.addColorStop(0, blendHex(palette.skyTop, '#0F172A', 0.42));
    skyGrad.addColorStop(0.55, blendHex(palette.skyMid, '#1E293B', 0.34));
    skyGrad.addColorStop(1, blendHex(palette.skyBottom, '#334155', 0.25));
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle sun / moon with concentric poster rings
  const celX = mood === 'summit' ? x + w * 0.26 : x + w * 0.78;
  const celY = y + h * 0.25;
  for (let ring = 3; ring >= 1; ring--) {
    ctx.fillStyle = hexWithAlpha(palette.sunOrMoon, 0.08 + (4 - ring) * 0.05);
    ctx.beginPath();
    ctx.arc(celX, celY, 34 + ring * 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = palette.sunOrMoon;
  ctx.beginPath();
  ctx.arc(celX, celY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Stylized flat-vector alpine clouds
  ctx.fillStyle = hexWithAlpha(palette.snowOrDust, 0.24);
  ctx.beginPath();
  ctx.roundRect(x + 48, y + 148, 170, 18, 9);
  ctx.roundRect(x + 88, y + 137, 90, 16, 8);
  ctx.roundRect(x + w - 210, y + 195, 160, 16, 8);
  ctx.fill();

  // 2. Distant mountain silhouette layer
  const drawLayer = (
    baseY: number,
    amp: number,
    color: string,
    phase: number,
    mirror: boolean
  ) => {
    const steps = 40;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + h + 10);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sampleU = mirror ? 1 - t : t;
      const val = sampleProfile(silhouetteProfile, (sampleU + phase) % 1);
      ctx.lineTo(x + t * w, baseY - val * amp);
    }
    ctx.lineTo(x + w, y + h + 10);
    ctx.closePath();
    ctx.fill();
  };

  drawLayer(y + h * 0.84, h * 0.34, blendHex(palette.distantRange, palette.skyBottom, 0.22), 0.14, true);
  drawLayer(y + h * 0.90, h * 0.42, palette.midSilhouette, 0.05, false);

  // 3. Hero Main Mountain Silhouette (exact silhouetteProfile!)
  const heroBaseY = y + h * 0.96;
  const heroAmp = h * 0.58;
  const heroSteps = 48;
  const heroPts: Array<{ px: number; py: number; hVal: number }> = [];
  let peakX = x + w * 0.5;
  let peakY = heroBaseY;
  let bestVal = -1;

  for (let i = 0; i <= heroSteps; i++) {
    const t = i / heroSteps;
    const val = sampleProfile(silhouetteProfile, t);
    const px = x + t * w;
    const py = heroBaseY - val * heroAmp;
    heroPts.push({ px, py, hVal: val });
    if (val > bestVal) {
      bestVal = val;
      peakX = px;
      peakY = py;
    }
  }

  // Hero rock mass
  const rockGrad = ctx.createLinearGradient(x, peakY, x + w, heroBaseY);
  rockGrad.addColorStop(0, palette.rockHighlight);
  rockGrad.addColorStop(0.42, palette.rockBase);
  rockGrad.addColorStop(1, palette.rockShadow);
  ctx.fillStyle = rockGrad;
  ctx.beginPath();
  ctx.moveTo(x, y + h + 10);
  for (let i = 0; i < heroPts.length; i++) {
    ctx.lineTo(heroPts[i].px, heroPts[i].py);
  }
  ctx.lineTo(x + w, y + h + 10);
  ctx.closePath();
  ctx.fill();

  // Geometric sunlit snow/highlight slope on left side of main peak
  ctx.fillStyle = hexWithAlpha(palette.snowOrDust, 0.68);
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.lineTo(peakX - w * 0.17, peakY + heroAmp * 0.34);
  ctx.lineTo(peakX - w * 0.06, peakY + heroAmp * 0.26);
  ctx.lineTo(peakX - w * 0.01, peakY + heroAmp * 0.38);
  ctx.lineTo(peakX + w * 0.04, peakY + heroAmp * 0.16);
  ctx.closePath();
  ctx.fill();

  // Crisp shadowed right-flank facet
  ctx.fillStyle = hexWithAlpha(palette.rockShadow, 0.45);
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.lineTo(peakX + w * 0.24, heroBaseY);
  ctx.lineTo(peakX + w * 0.02, heroBaseY);
  ctx.closePath();
  ctx.fill();

  // Planted summit flag on Summit Postcard
  if (mood === 'summit' && flagColors) {
    const poleTop = peakY - 46;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY + 2);
    ctx.lineTo(peakX, poleTop);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY + 2);
    ctx.lineTo(peakX, poleTop);
    ctx.stroke();

    const fw = 38;
    const sh = 7;
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = flagColors[s];
      ctx.beginPath();
      ctx.moveTo(peakX, poleTop + s * sh);
      ctx.quadraticCurveTo(peakX + fw * 0.5, poleTop + s * sh - 4, peakX + fw, poleTop + s * sh + 2);
      ctx.lineTo(peakX + fw, poleTop + (s + 1) * sh + 2);
      ctx.quadraticCurveTo(peakX + fw * 0.5, poleTop + (s + 1) * sh - 4, peakX, poleTop + (s + 1) * sh);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle foreground valley mist gradient along bottom edge of artwork
  const mist = ctx.createLinearGradient(0, y + h - 75, 0, y + h);
  mist.addColorStop(0, hexWithAlpha(palette.fogTint, 0));
  mist.addColorStop(1, hexWithAlpha(palette.fogTint, 0.48));
  ctx.fillStyle = mist;
  ctx.fillRect(x, y + h - 75, w, 75);

  ctx.restore();

  // Artwork crisp inner frame
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);

  return { peakX, peakY, baseY: heroBaseY };
}

function drawSummitStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  elevationM: number,
  coords: string,
  accentColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.19);

  // Postal cancellation wavy lines to left of stamp
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.58)';
  ctx.lineWidth = 2;
  for (let row = -1; row <= 1; row++) {
    ctx.beginPath();
    for (let dx = -128; dx <= -64; dx += 4) {
      const wy = row * 12 + Math.sin(dx * 0.18) * 3.5;
      if (dx === -128) ctx.moveTo(dx, wy);
      else ctx.lineTo(dx, wy);
    }
    ctx.stroke();
  }

  // Translucent dark alpine stamp backing
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();

  // Concentric stamp rings
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = accentColor;
  ctx.font = '800 11px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ CUMBRE ★', 0, -24);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Inter", system-ui, sans-serif';
  ctx.fillText(`${elevationM.toLocaleString('es-ES')} m`, 0, 1);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.font = '600 8.5px "Inter", system-ui, sans-serif';
  ctx.fillText(coords.slice(0, 19), 0, 24);

  ctx.restore();
}

function drawStatBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  accentColor: string
): void {
  ctx.save();
  ctx.fillStyle = '#EFE7D6';
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.fillRect(x + 14, y + 8, 26, 3);

  ctx.fillStyle = '#475569';
  ctx.font = '700 11px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label, x + 14, y + 16);

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 25px "Inter", system-ui, sans-serif';
  ctx.fillText(value, x + 14, y + 32);
  ctx.restore();
}

function drawCimasFooter(
  ctx: CanvasRenderingContext2D,
  leftText: string,
  rightText: string
): void {
  const y = CARD_HEIGHT - 56;
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(42, y - 20);
  ctx.lineTo(CARD_WIDTH - 42, y - 20);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '700 12px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(leftText, 42, y + 4);

  // Miniature CIMAS alpine crest icon + wordmark on right
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 16px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(rightText, CARD_WIDTH - 42, y + 4);
  ctx.restore();
}

/**
 * Generates a 720×1020 vintage-modern European Alpine Summit Postcard PNG Data URL.
 */
export function generateSummitPostcardDataUrl(
  mountain: MountainDefinition,
  report: SummitReport,
  flagColors?: [string, string, string]
): string {
  const created = createOffscreenCanvas();
  if (!created) return '';
  const { canvas, ctx } = created;

  const activeFlag = flagColors ?? mountain.summitReward.flagColors;

  drawPaperBase(ctx);

  // Artwork window
  drawMountainArtworkPanel(ctx, mountain, 42, 42, CARD_WIDTH - 84, 520, 'summit', activeFlag);

  // Vintage circular summit stamp
  drawSummitStamp(
    ctx,
    CARD_WIDTH - 122,
    126,
    report.summitElevationM,
    mountain.coordinates,
    '#FBBF24'
  );

  // Optional "NUEVO RÉCORD" alpine gold ribbon
  if (report.isNewRecord) {
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(58, 60, 178, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 13px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ NUEVO RÉCORD ★', 58 + 89, 77);
    ctx.restore();
  }

  // Editorial typography header
  ctx.fillStyle = mountain.palette.accent;
  ctx.font = '800 13px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `${mountain.country.toUpperCase()}  ·  ${mountain.region.toUpperCase()}  ·  ${mountain.range.toUpperCase()}`,
    42,
    584
  );

  // Monumental mountain title
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 46px "Inter", system-ui, sans-serif';
  ctx.fillText(mountain.name.toUpperCase(), 42, 606);

  if (mountain.localName) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 16px "Inter", system-ui, sans-serif';
    ctx.fillText(`«${mountain.localName}»  ·  ${mountain.summitReward.postcardTitle}`, 42, 660);
  } else {
    ctx.fillStyle = '#475569';
    ctx.font = '600 16px "Inter", system-ui, sans-serif';
    ctx.fillText(mountain.summitReward.postcardTitle, 42, 660);
  }

  // 3 Telemetry stat badges
  const badgeY = 696;
  const badgeW = 200;
  const badgeH = 72;
  const gap = 18;
  drawStatBadge(ctx, 42, badgeY, badgeW, badgeH, 'TIEMPO', formatTimeSec(report.timeSec), '#0284C7');
  drawStatBadge(
    ctx,
    42 + badgeW + gap,
    badgeY,
    badgeW,
    badgeH,
    report.falls === 0 ? 'CAÍDAS · LIMPIA' : 'CAÍDAS',
    String(report.falls),
    report.falls === 0 ? '#10B981' : '#F59E0B'
  );
  drawStatBadge(
    ctx,
    42 + (badgeW + gap) * 2,
    badgeY,
    badgeW,
    badgeH,
    'AGARRES PERFECTOS',
    String(report.perfectGrabs),
    '#F59E0B'
  );

  // Cultural / alpine quote in refined italic serif
  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.font = 'italic 600 18px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const quoteLines = wrapText(ctx, `“${mountain.summitReward.postcardQuote}”`, CARD_WIDTH - 92, 3);
  for (let i = 0; i < quoteLines.length; i++) {
    ctx.fillText(quoteLines[i], 44, 796 + i * 28);
  }
  ctx.restore();

  // Protected area note
  ctx.fillStyle = '#64748B';
  ctx.font = '600 12.5px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(mountain.protectedArea, 44, 898);

  drawCimasFooter(
    ctx,
    `${formatDateSpanish(report.dateIso)}  ·  ${report.isDaily ? 'RETO DIARIO' : 'ASCENSIÓN'}`,
    '▲ CIMAS · EUROPA'
  );

  return canvas.toDataURL('image/png');
}

function getFallStampText(cause: FallReport['cause']): string {
  switch (cause) {
    case 'stamina':
      return 'BRAZOS SIN PILA';
    case 'loose':
      return 'ROCA TRAIDORA';
    case 'ice_slip':
      return 'PATINAJE ALPINO';
    case 'hazard':
      return '¡PIEDRA VA!';
    case 'missed_grab':
      return '¡POR UN PELO!';
  }
}

function getFallHeadline(progressPct: number): string {
  if (progressPct >= 85) return '¡Casi en la cima!';
  if (progressPct >= 60) return '¡Tan cerca de las nubes!';
  if (progressPct >= 30) return 'La pared avisó esta vez';
  return 'Calentamiento en la base';
}

/**
 * Generates a 720×1020 shareable dramatic/playful Fall Card PNG Data URL.
 */
export function generateFallCardDataUrl(
  mountain: MountainDefinition,
  report: FallReport
): string {
  const created = createOffscreenCanvas();
  if (!created) return '';
  const { canvas, ctx } = created;

  drawPaperBase(ctx);

  // Artwork window with darker moody alpine tone
  const artX = 42;
  const artY = 42;
  const artW = CARD_WIDTH - 84;
  const artH = 510;
  const { peakX, peakY, baseY } = drawMountainArtworkPanel(
    ctx,
    mountain,
    artX,
    artY,
    artW,
    artH,
    'fall'
  );

  // Dramatic elevation progress track + glowing coral-red X fall marker on the slope!
  const frac = clamp(report.progressPct / 100, 0.05, 0.98);
  const fallY = lerp(baseY - 22, peakY + 12, frac);
  const fallX = lerp(artX + artW * 0.22, peakX, frac);

  ctx.save();
  // Vertical dashed altitude ruler line
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.52)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(artX + 28, fallY);
  ctx.lineTo(artX + artW - 28, fallY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Dashed climb route trace from base up to fall point
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(artX + artW * 0.22, baseY - 12);
  ctx.quadraticCurveTo(lerp(artX + artW * 0.22, fallX, 0.5) - 24, lerp(baseY, fallY, 0.5), fallX, fallY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Dramatic coral-red X impact pin
  ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.beginPath();
  ctx.arc(fallX, fallY, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E11D48';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(fallX, fallY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fallX - 5.5, fallY - 5.5);
  ctx.lineTo(fallX + 5.5, fallY + 5.5);
  ctx.moveTo(fallX + 5.5, fallY - 5.5);
  ctx.lineTo(fallX - 5.5, fallY + 5.5);
  ctx.stroke();

  // Altitude pill right beside marker
  const altPill = `${report.altitudeM.toLocaleString('es-ES')} m`;
  ctx.font = '900 15px "Inter", system-ui, sans-serif';
  const pillW = ctx.measureText(altPill).width + 22;
  const pillX = clamp(fallX + 22, artX + 16, artX + artW - pillW - 16);
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(pillX, fallY - 15, pillW, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(altPill, pillX + pillW * 0.5, fallY + 0.5);
  ctx.restore();

  // Playful tilted comedic/dramatic alpine rubber stamp!
  ctx.save();
  ctx.translate(CARD_WIDTH - 175, 118);
  ctx.rotate(0.14);
  const stampText = getFallStampText(report.cause);
  ctx.fillStyle = 'rgba(225, 29, 72, 0.88)';
  ctx.strokeStyle = '#FFE4E6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-114, -26, 228, 52, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 17px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stampText, 0, 1);
  ctx.restore();

  // Dramatic headline & altitude subtitle
  ctx.fillStyle = '#E11D48';
  ctx.font = '800 14px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `${mountain.name.toUpperCase()}  ·  SECTOR ${report.sectionName.toUpperCase()}`,
    42,
    576
  );

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 34px "Inter", system-ui, sans-serif';
  ctx.fillText(
    `Caída a ${report.altitudeM.toLocaleString('es-ES')} m`,
    42,
    602
  );

  ctx.fillStyle = '#334155';
  ctx.font = '800 24px "Inter", system-ui, sans-serif';
  ctx.fillText(`— ${getFallHeadline(report.progressPct)}`, 42, 646);

  // Progress bar toward real summit elevation
  const barX = 42;
  const barY = 696;
  const barW = CARD_WIDTH - 84;
  ctx.fillStyle = '#E2DDD0';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 16, 8);
  ctx.fill();

  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(16, barW * frac), 16, 8);
  ctx.fill();

  ctx.fillStyle = '#475569';
  ctx.font = '700 12.5px "Inter", system-ui, sans-serif';
  ctx.fillText(`${Math.round(report.progressPct)}% de la pared completada`, barX, barY + 24);
  ctx.textAlign = 'right';
  ctx.fillText(`Cumbre: ${report.summitElevationM.toLocaleString('es-ES')} m`, barX + barW, barY + 24);

  // 3 compact run stats
  const badgeY = 758;
  const badgeW = 200;
  const badgeH = 72;
  const gap = 18;
  drawStatBadge(ctx, 42, badgeY, badgeW, badgeH, 'TIEMPO', formatTimeSec(report.timeSec), '#0284C7');
  drawStatBadge(ctx, 42 + badgeW + gap, badgeY, badgeW, badgeH, 'SALTOS', String(report.jumps), '#64748B');
  drawStatBadge(
    ctx,
    42 + (badgeW + gap) * 2,
    badgeY,
    badgeW,
    badgeH,
    'PERFECTOS',
    String(report.perfectGrabs),
    '#F59E0B'
  );

  // Shareable playful challenge line
  ctx.fillStyle = '#334155';
  ctx.font = 'italic 600 18px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `«La montaña sigue ahí arriba. ¿Llegas más alto que ${report.altitudeM.toLocaleString('es-ES')} m?»`,
    44,
    862
  );

  drawCimasFooter(
    ctx,
    `${mountain.country.toUpperCase()} · ${mountain.region.toUpperCase()}`,
    '▲ CIMAS · EUROPA'
  );

  return canvas.toDataURL('image/png');
}
