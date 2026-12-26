import type { MountainDefinition } from '../types/mountain';
import {
  getSummitPanorama,
  type HorizonFeatureKind,
  type PeakShapeKind,
  type SummitOutcropKind,
  type SurroundingPeak,
} from '../mountains/summitViews';
import { clamp, lerp } from '../core/physics';
import { blendHex, hexWithAlpha } from './mountainArt';
import type { Lang } from '../i18n/strings';

interface ProjectedPeakPoint {
  peak: SurroundingPeak;
  cx: number;
  tipY: number;
  baseY: number;
}

function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function formatElevation(m: number, lang: Lang): string {
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  return `${Math.round(m).toLocaleString(locale)} m`;
}

function getPeakVertices(
  shape: PeakShapeKind,
  cx: number,
  baseY: number,
  halfW: number,
  peakH: number
): { outline: Array<[number, number]>; tipX: number; tipY: number; ridgeSplit: Array<[number, number]> } {
  const topY = baseY - peakH;
  switch (shape) {
    case 'spire':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.42, baseY - peakH * 0.46],
          [cx - halfW * 0.14, baseY - peakH * 0.86],
          [cx, topY],
          [cx + halfW * 0.18, baseY - peakH * 0.78],
          [cx + halfW * 0.46, baseY - peakH * 0.4],
          [cx + halfW, baseY],
        ],
        tipX: cx,
        tipY: topY,
        ridgeSplit: [
          [cx, topY],
          [cx - halfW * 0.06, baseY - peakH * 0.56],
          [cx + halfW * 0.08, baseY - peakH * 0.25],
          [cx + halfW * 0.04, baseY],
        ],
      };

    case 'horn':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.55, baseY - peakH * 0.34],
          [cx - halfW * 0.22, baseY - peakH * 0.72],
          [cx + halfW * 0.08, topY],
          [cx + halfW * 0.22, baseY - peakH * 0.68],
          [cx + halfW * 0.58, baseY - peakH * 0.32],
          [cx + halfW, baseY],
        ],
        tipX: cx + halfW * 0.08,
        tipY: topY,
        ridgeSplit: [
          [cx + halfW * 0.08, topY],
          [cx - halfW * 0.04, baseY - peakH * 0.58],
          [cx + halfW * 0.05, baseY - peakH * 0.28],
          [cx - halfW * 0.02, baseY],
        ],
      };

    case 'dome':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.68, baseY - peakH * 0.56],
          [cx - halfW * 0.36, baseY - peakH * 0.90],
          [cx, topY],
          [cx + halfW * 0.34, baseY - peakH * 0.92],
          [cx + halfW * 0.70, baseY - peakH * 0.52],
          [cx + halfW, baseY],
        ],
        tipX: cx,
        tipY: topY,
        ridgeSplit: [
          [cx, topY],
          [cx + halfW * 0.08, baseY - peakH * 0.55],
          [cx + halfW * 0.16, baseY],
        ],
      };

    case 'crater':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.64, baseY - peakH * 0.48],
          [cx - halfW * 0.26, topY + peakH * 0.04],
          [cx - halfW * 0.04, topY + peakH * 0.17],
          [cx + halfW * 0.22, topY],
          [cx + halfW * 0.58, baseY - peakH * 0.44],
          [cx + halfW, baseY],
        ],
        tipX: cx + halfW * 0.22,
        tipY: topY,
        ridgeSplit: [
          [cx - halfW * 0.04, topY + peakH * 0.17],
          [cx + halfW * 0.08, baseY - peakH * 0.45],
          [cx + halfW * 0.14, baseY],
        ],
      };

    case 'twin':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.66, baseY - peakH * 0.52],
          [cx - halfW * 0.34, topY + peakH * 0.05],
          [cx - halfW * 0.02, baseY - peakH * 0.58],
          [cx + halfW * 0.32, topY],
          [cx + halfW * 0.66, baseY - peakH * 0.46],
          [cx + halfW, baseY],
        ],
        tipX: cx + halfW * 0.32,
        tipY: topY,
        ridgeSplit: [
          [cx - halfW * 0.02, baseY - peakH * 0.58],
          [cx + halfW * 0.06, baseY - peakH * 0.28],
          [cx + halfW * 0.02, baseY],
        ],
      };

    case 'wall':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.72, baseY - peakH * 0.76],
          [cx - halfW * 0.42, topY + peakH * 0.06],
          [cx - halfW * 0.10, topY],
          [cx + halfW * 0.28, topY + peakH * 0.05],
          [cx + halfW * 0.62, baseY - peakH * 0.80],
          [cx + halfW, baseY],
        ],
        tipX: cx - halfW * 0.10,
        tipY: topY,
        ridgeSplit: [
          [cx + halfW * 0.06, topY + peakH * 0.03],
          [cx + halfW * 0.16, baseY - peakH * 0.42],
          [cx + halfW * 0.26, baseY],
        ],
      };

    case 'ridge':
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.64, baseY - peakH * 0.55],
          [cx - halfW * 0.28, baseY - peakH * 0.82],
          [cx + halfW * 0.06, topY],
          [cx + halfW * 0.38, baseY - peakH * 0.86],
          [cx + halfW * 0.72, baseY - peakH * 0.48],
          [cx + halfW, baseY],
        ],
        tipX: cx + halfW * 0.06,
        tipY: topY,
        ridgeSplit: [
          [cx + halfW * 0.06, topY],
          [cx + halfW * 0.12, baseY - peakH * 0.45],
          [cx + halfW * 0.08, baseY],
        ],
      };

    case 'pyramid':
    default:
      return {
        outline: [
          [cx - halfW, baseY],
          [cx - halfW * 0.48, baseY - peakH * 0.50],
          [cx, topY],
          [cx + halfW * 0.44, baseY - peakH * 0.52],
          [cx + halfW, baseY],
        ],
        tipX: cx,
        tipY: topY,
        ridgeSplit: [
          [cx, topY],
          [cx + halfW * 0.04, baseY - peakH * 0.48],
          [cx + halfW * 0.10, baseY],
        ],
      };
  }
}

function drawSkyAndSun(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  viewWidth: number,
  viewHeight: number,
  elapsedSec: number,
  sunXRatio: number,
  sunYRatio: number
): void {
  const { palette } = mountain;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewHeight * 0.76);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.52, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Faint upper atmospheric glow
  const sunX = viewWidth * sunXRatio;
  const sunY = viewHeight * sunYRatio;
  const breathe = 1 + Math.sin(elapsedSec * 0.9) * 0.05;

  const halo = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, viewWidth * 0.62 * breathe);
  halo.addColorStop(0, hexWithAlpha(palette.sunOrMoon, 0.34));
  halo.addColorStop(0.42, hexWithAlpha(palette.accent, 0.14));
  halo.addColorStop(1, hexWithAlpha(palette.sunOrMoon, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, viewWidth, viewHeight * 0.8);

  // Gentle diagonal poster sunbeams
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(elapsedSec * 0.4 + i * 1.9) * 14;
    const beamAlpha = 0.045 + 0.018 * Math.sin(elapsedSec * 0.7 + i * 2.1);
    ctx.fillStyle = hexWithAlpha(palette.sunOrMoon, beamAlpha);
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    const leftBase = viewWidth * (0.04 + i * 0.28) + sway;
    ctx.lineTo(leftBase, viewHeight * 0.70);
    ctx.lineTo(leftBase + viewWidth * 0.14, viewHeight * 0.70);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Luminous solar/lunar disc with soft atmospheric bloom
  const coreR = 22;
  const sunDisc = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, coreR * 2.6 * breathe);
  sunDisc.addColorStop(0, '#ffffff');
  sunDisc.addColorStop(0.32, palette.sunOrMoon);
  sunDisc.addColorStop(0.65, hexWithAlpha(palette.sunOrMoon, 0.28));
  sunDisc.addColorStop(1, hexWithAlpha(palette.sunOrMoon, 0));
  ctx.fillStyle = sunDisc;
  ctx.beginPath();
  ctx.arc(sunX, sunY, coreR * 2.6 * breathe, 0, Math.PI * 2);
  ctx.fill();

  // Layered volumetric high-altitude clouds drifting lazily across summit sky
  ctx.save();
  const drawVolumetricCloud = (cx: number, cy: number, cw: number, ch: number, alpha: number) => {
    ctx.fillStyle = hexWithAlpha(palette.fogTint, alpha * 0.78);
    ctx.beginPath();
    ctx.ellipse(cx, cy + ch * 0.35, cw * 0.48, ch * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexWithAlpha(palette.snowOrDust, alpha);
    ctx.beginPath();
    ctx.ellipse(cx - cw * 0.22, cy + ch * 0.1, cw * 0.26, ch * 0.48, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.04, cy - ch * 0.14, cw * 0.30, ch * 0.62, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.28, cy + ch * 0.12, cw * 0.22, ch * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const driftA = ((elapsedSec * 4.5) % (viewWidth + 200)) - 100;
  const driftB = ((elapsedSec * 3.1 + viewWidth * 0.55) % (viewWidth + 180)) - 90;
  drawVolumetricCloud(driftA, viewHeight * 0.17, 118, 16, 0.24);
  drawVolumetricCloud(driftB, viewHeight * 0.23, 96, 13, 0.20);
  ctx.restore();
}

function drawContinuousRidgeBase(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  baseY: number,
  amp: number,
  fillColor: string,
  panPx: number,
  seed: number
): void {
  const steps = 28;
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(-40, viewHeight + 10);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lerp(-40, viewWidth + 40, t);
    const wave =
      Math.sin(t * 7.2 + seed + panPx * 0.008) * 0.45 +
      Math.cos(t * 13.7 + seed * 1.7 + panPx * 0.011) * 0.30 +
      Math.sin(t * 21.3 + seed * 0.6) * 0.15;
    const y = baseY - (0.35 + wave * 0.28) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(viewWidth + 40, viewHeight + 10);
  ctx.closePath();
  ctx.fill();
}

function drawPeakMass(
  ctx: CanvasRenderingContext2D,
  peak: SurroundingPeak,
  cx: number,
  baseY: number,
  halfW: number,
  peakH: number,
  baseColor: string,
  litColor: string,
  shadowColor: string,
  snowColor: string,
  rimAlpha: number
): { tipX: number; tipY: number } {
  const { outline, tipX, tipY, ridgeSplit } = getPeakVertices(peak.shape, cx, baseY, halfW, peakH);

  // Main body polygon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i < outline.length; i++) {
    ctx.lineTo(outline[i][0], outline[i][1]);
  }
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(cx - halfW, tipY, cx + halfW, baseY);
  bodyGrad.addColorStop(0, litColor);
  bodyGrad.addColorStop(0.52, baseColor);
  bodyGrad.addColorStop(1, shadowColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Clip interior for sharp sunlit/shadow facets and snow cap
  ctx.clip();

  // Shadowed right-hand alpine facet along ridge split
  ctx.fillStyle = hexWithAlpha('#0f172a', 0.26);
  ctx.beginPath();
  ctx.moveTo(ridgeSplit[0][0], ridgeSplit[0][1]);
  for (let i = 1; i < ridgeSplit.length; i++) {
    ctx.lineTo(ridgeSplit[i][0], ridgeSplit[i][1]);
  }
  ctx.lineTo(cx + halfW + 10, baseY + 4);
  ctx.lineTo(cx + halfW + 10, tipY - 8);
  ctx.closePath();
  ctx.fill();

  // Snow cap polygon on high/snowy peaks
  if (peak.snowCap) {
    const capH = peakH * (peak.layer === 0 ? 0.34 : peak.layer === 1 ? 0.30 : 0.26);
    ctx.fillStyle = hexWithAlpha(snowColor, peak.layer === 0 ? 0.56 : 0.72);
    ctx.beginPath();
    ctx.moveTo(cx - halfW, tipY - 4);
    ctx.lineTo(cx + halfW, tipY - 4);
    ctx.lineTo(cx + halfW * 0.42, tipY + capH * 0.96);
    ctx.lineTo(cx + halfW * 0.16, tipY + capH * 0.62);
    ctx.lineTo(cx - halfW * 0.06, tipY + capH * 1.15);
    ctx.lineTo(cx - halfW * 0.28, tipY + capH * 0.72);
    ctx.lineTo(cx - halfW * 0.56, tipY + capH * 1.04);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Delicate crisp sunlit rim along left slope for alpine poster separation
  if (rimAlpha > 0.02) {
    ctx.save();
    ctx.strokeStyle = hexWithAlpha(litColor, rimAlpha);
    ctx.lineWidth = peak.layer === 2 ? 1.5 : 1.0;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(outline[0][0], outline[0][1]);
    const midIdx = Math.ceil(outline.length * 0.5);
    for (let i = 1; i <= midIdx; i++) {
      ctx.lineTo(outline[i][0], outline[i][1]);
    }
    ctx.stroke();
    ctx.restore();
  }

  return { tipX, tipY };
}

function drawHorizonFeature(
  ctx: CanvasRenderingContext2D,
  feature: HorizonFeatureKind,
  mountain: MountainDefinition,
  viewWidth: number,
  viewHeight: number,
  elapsedSec: number
): void {
  const { palette } = mountain;
  ctx.save();

  switch (feature) {
    case 'cloud_sea':
    case 'cloud_sea_ocean': {
      if (feature === 'cloud_sea_ocean') {
        const seaY = viewHeight * 0.43;
        const seaGrad = ctx.createLinearGradient(0, seaY, 0, seaY + 52);
        seaGrad.addColorStop(0, hexWithAlpha('#38bdf8', 0.22));
        seaGrad.addColorStop(1, hexWithAlpha('#0c4a6e', 0.34));
        ctx.fillStyle = seaGrad;
        ctx.fillRect(0, seaY, viewWidth, 52);
      }
      // Drifting Canary / alpine cloud billows
      for (let i = 0; i < 6; i++) {
        const speed = 9 + (i % 3) * 4;
        const dir = i % 2 === 0 ? 1 : -0.7;
        const cx = ((i * 98 + elapsedSec * speed * dir) % (viewWidth + 160) + (viewWidth + 160)) % (viewWidth + 160) - 80;
        const cy = viewHeight * (0.46 + (i % 2) * 0.03);
        const rx = 68 + (i % 3) * 20;
        const ry = 18 + (i % 2) * 7;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
        cg.addColorStop(0, hexWithAlpha(palette.snowOrDust, 0.34));
        cg.addColorStop(0.55, hexWithAlpha(palette.fogTint, 0.16));
        cg.addColorStop(1, hexWithAlpha(palette.fogTint, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mediterranean_sea':
    case 'volcanic_sea': {
      const seaY = viewHeight * 0.445;
      const seaColor = feature === 'volcanic_sea' ? '#0ea5e9' : '#38bdf8';
      const seaGrad = ctx.createLinearGradient(0, seaY, 0, seaY + 46);
      seaGrad.addColorStop(0, hexWithAlpha(seaColor, 0.28));
      seaGrad.addColorStop(0.55, hexWithAlpha('#1e3a5f', 0.26));
      seaGrad.addColorStop(1, hexWithAlpha(palette.fogTint, 0.12));
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, seaY, viewWidth, 46);

      // Subtle shimmering water glints
      ctx.strokeStyle = hexWithAlpha(palette.sunOrMoon, 0.38);
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const gx = 32 + ((i * 68 + Math.sin(elapsedSec * 0.8 + i) * 10) % (viewWidth - 64));
        const gy = seaY + 7 + (i % 3) * 7;
        const half = 8 + Math.max(0, Math.sin(elapsedSec * 2.2 + i * 1.4)) * 10;
        ctx.beginPath();
        ctx.moveTo(gx - half, gy);
        ctx.lineTo(gx + half, gy);
        ctx.stroke();
      }
      break;
    }

    case 'glacier_basin': {
      const iceY = viewHeight * 0.45;
      const iceGrad = ctx.createLinearGradient(0, iceY, 0, viewHeight * 0.58);
      iceGrad.addColorStop(0, hexWithAlpha('#bae6fd', 0.34));
      iceGrad.addColorStop(0.55, hexWithAlpha(palette.snowOrDust, 0.26));
      iceGrad.addColorStop(1, hexWithAlpha(palette.fogTint, 0.08));
      ctx.fillStyle = iceGrad;
      ctx.beginPath();
      ctx.moveTo(0, iceY + 14);
      ctx.quadraticCurveTo(viewWidth * 0.3, iceY - 8, viewWidth * 0.56, iceY + 8);
      ctx.quadraticCurveTo(viewWidth * 0.82, iceY + 20, viewWidth, iceY + 2);
      ctx.lineTo(viewWidth, viewHeight * 0.58);
      ctx.lineTo(0, viewHeight * 0.58);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'glacial_lagoons':
    case 'loch_glint': {
      const waterY = viewHeight * 0.465;
      const wg = ctx.createLinearGradient(0, waterY, 0, waterY + 34);
      wg.addColorStop(0, hexWithAlpha('#7dd3fc', 0.26));
      wg.addColorStop(1, hexWithAlpha(palette.fogTint, 0.08));
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(viewWidth * 0.5, waterY + 10, viewWidth * 0.36, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hexWithAlpha('#e0f2fe', 0.35);
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 4; i++) {
        const ry = waterY + 5 + i * 5;
        const rw = 26 + i * 16 + Math.sin(elapsedSec * 1.8 + i) * 6;
        ctx.beginPath();
        ctx.moveTo(viewWidth * 0.5 - rw, ry);
        ctx.lineTo(viewWidth * 0.5 + rw, ry);
        ctx.stroke();
      }
      break;
    }

    case 'dolomite_towers':
    case 'karst_sea':
    case 'limestone_wall':
    default: {
      // Soft valley alpenglow mist band
      const mistY = viewHeight * 0.45;
      const glowColor = feature === 'dolomite_towers' ? blendHex(palette.accent, '#f9a8d4', 0.4) : palette.fogTint;
      const mg = ctx.createLinearGradient(0, mistY - 12, 0, mistY + 58);
      mg.addColorStop(0, hexWithAlpha(glowColor, 0));
      mg.addColorStop(0.5, hexWithAlpha(glowColor, 0.26));
      mg.addColorStop(1, hexWithAlpha(palette.fogTint, 0.08));
      ctx.fillStyle = mg;
      ctx.fillRect(0, mistY - 12, viewWidth, 70);
      break;
    }
  }

  ctx.restore();
}

function drawSummitOutcropAndFlag(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  outcrop: SummitOutcropKind,
  viewWidth: number,
  viewHeight: number,
  elapsedSec: number,
  flagColors: [string, string, string]
): void {
  const { palette } = mountain;
  const ridgeBaseY = viewHeight * 0.545;
  const crestLeftY = ridgeBaseY + 12;
  const crestPeakX = viewWidth * 0.5;
  const crestPeakY = ridgeBaseY - 14;
  const crestRightY = ridgeBaseY + 14;

  // Color shift tailored to geology
  const rockMain =
    outcrop === 'snow_cornice'
      ? blendHex(palette.snowOrDust, palette.rockBase, 0.26)
      : outcrop === 'volcanic'
        ? blendHex(palette.rockShadow, '#1c1917', 0.35)
        : outcrop === 'dolomite'
          ? blendHex(palette.rockBase, '#d6b49d', 0.22)
          : palette.rockBase;
  const rockDark =
    outcrop === 'snow_cornice'
      ? blendHex(palette.midSilhouette, '#334155', 0.45)
      : blendHex(palette.rockShadow, '#0b121e', 0.38);

  // Foreground summit ridge crest
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-10, viewHeight + 10);
  ctx.lineTo(-10, crestLeftY + 12);
  ctx.lineTo(viewWidth * 0.14, crestLeftY);
  ctx.lineTo(viewWidth * 0.31, ridgeBaseY - 6);
  ctx.lineTo(crestPeakX - 28, crestPeakY + 4);
  ctx.lineTo(crestPeakX, crestPeakY);
  ctx.lineTo(crestPeakX + 34, crestPeakY + 6);
  ctx.lineTo(viewWidth * 0.72, ridgeBaseY - 2);
  ctx.lineTo(viewWidth * 0.88, crestRightY);
  ctx.lineTo(viewWidth + 10, crestRightY + 10);
  ctx.lineTo(viewWidth + 10, viewHeight + 10);
  ctx.closePath();

  const outcropGrad = ctx.createLinearGradient(0, crestPeakY, 0, viewHeight);
  outcropGrad.addColorStop(0, rockMain);
  outcropGrad.addColorStop(0.28, rockDark);
  outcropGrad.addColorStop(1, '#09101c');
  ctx.fillStyle = outcropGrad;
  ctx.fill();

  // Crisp sunlit bevel along ridge rim
  ctx.strokeStyle =
    outcrop === 'snow_cornice'
      ? hexWithAlpha('#f8fafc', 0.78)
      : hexWithAlpha(palette.rockHighlight, 0.56);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, crestLeftY + 12);
  ctx.lineTo(viewWidth * 0.14, crestLeftY);
  ctx.lineTo(viewWidth * 0.31, ridgeBaseY - 6);
  ctx.lineTo(crestPeakX - 28, crestPeakY + 4);
  ctx.lineTo(crestPeakX, crestPeakY);
  ctx.lineTo(crestPeakX + 34, crestPeakY + 6);
  ctx.lineTo(viewWidth * 0.72, ridgeBaseY - 2);
  ctx.lineTo(viewWidth * 0.88, crestRightY);
  ctx.lineTo(viewWidth + 4, crestRightY + 10);
  ctx.stroke();

  // Shadowed right-side rock facet on outcrop
  ctx.fillStyle = 'rgba(7, 12, 22, 0.38)';
  ctx.beginPath();
  ctx.moveTo(crestPeakX, crestPeakY);
  ctx.lineTo(crestPeakX + 34, crestPeakY + 6);
  ctx.lineTo(viewWidth * 0.72, ridgeBaseY - 2);
  ctx.lineTo(viewWidth + 10, crestRightY + 10);
  ctx.lineTo(viewWidth + 10, viewHeight);
  ctx.lineTo(crestPeakX - 18, viewHeight);
  ctx.closePath();
  ctx.fill();

  // Planted summit flag fluttering steadily in summit wind on the prominent left-center crest
  const poleX = viewWidth * 0.44;
  const poleBaseY = crestPeakY + 4;
  const poleTopY = poleBaseY - 46;

  // Pole shadow stroke + metallic inner stroke
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(poleX, poleBaseY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(poleX, poleBaseY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  // Finial bead
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(poleX, poleTopY, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // 3-band animated waving flag
  const fw = 36;
  const sh = 6.5;
  const wave1 = Math.sin(elapsedSec * 5.2) * 3.8;
  const wave2 = Math.cos(elapsedSec * 5.2 - 0.9) * 3.2;

  for (let s = 0; s < 3; s++) {
    const sy0 = poleTopY + 2 + s * sh;
    const sy1 = sy0 + sh;
    ctx.fillStyle = flagColors[s];
    ctx.beginPath();
    ctx.moveTo(poleX + 1, sy0);
    ctx.quadraticCurveTo(poleX + fw * 0.45, sy0 + wave1, poleX + fw, sy0 + 1.5 + wave2);
    ctx.lineTo(poleX + fw, sy1 + 1.5 + wave2);
    ctx.quadraticCurveTo(poleX + fw * 0.45, sy1 + wave1, poleX + 1, sy1);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawPeakLabels(
  ctx: CanvasRenderingContext2D,
  projected: ProjectedPeakPoint[],
  viewWidth: number,
  elapsedSec: number,
  accentColor: string,
  lang: Lang
): void {
  const fade = clamp((elapsedSec - 0.25) / 0.5, 0, 1);
  if (fade <= 0.01) return;

  // Prefer nearer featured peaks first, sorted left-to-right for deterministic spacing
  const candidates = projected
    .filter((item) => item.peak.featured && item.cx >= 34 && item.cx <= viewWidth - 34)
    .sort((a, b) => a.cx - b.cx);

  const placedXs: number[] = [];
  ctx.save();
  ctx.globalAlpha = fade;

  for (let i = 0; i < candidates.length; i++) {
    const item = candidates[i];
    const { peak, cx, tipY } = item;

    // Enforce minimum horizontal spacing so labels stay crisp and legible
    if (placedXs.some((px) => Math.abs(px - cx) < 92)) continue;
    placedXs.push(cx);

    const dir = lang === 'es' ? peak.directionEs : peak.directionEn;
    const line1 = peak.name;
    const line2 = `${formatElevation(peak.elevationM, lang)} · ${dir}`;

    ctx.font = '700 9.5px "Inter", system-ui, sans-serif';
    const w1 = ctx.measureText(line1).width;
    ctx.font = '600 8px "Inter", system-ui, sans-serif';
    const w2 = ctx.measureText(line2).width;
    const boxW = Math.max(w1, w2) + 12;
    const boxH = 26;

    // Keep label comfortably inside the open viewing band (below header & above outcrop)
    const stemLen = 16 + (i % 2) * 14;
    const boxBottomY = Math.max(122 + boxH, tipY - stemLen);
    const boxTopY = boxBottomY - boxH;
    const boxX = clamp(cx - boxW * 0.5, 10, viewWidth - boxW - 10);

    // Subtle glowing anchor dot on summit tip
    ctx.fillStyle = hexWithAlpha(accentColor, 0.36);
    ctx.beginPath();
    ctx.arc(cx, tipY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, tipY, 2, 0, Math.PI * 2);
    ctx.fill();

    // Delicate vertical hairline pointer
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.52)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, tipY - 3);
    ctx.lineTo(cx, boxBottomY);
    ctx.stroke();

    // Minimal frosted pill backing
    ctx.fillStyle = 'rgba(11, 18, 30, 0.58)';
    ctx.strokeStyle = 'rgba(244, 240, 230, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.roundRect(boxX, boxTopY, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    // Text
    const textCenterX = boxX + boxW * 0.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 9.5px "Inter", system-ui, sans-serif';
    ctx.fillText(line1, textCenterX, boxTopY + 3.5);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = '600 8px "Inter", system-ui, sans-serif';
    ctx.fillText(line2, textCenterX, boxTopY + 14.5);
  }

  ctx.restore();
}

function drawAmbientParticles(
  ctx: CanvasRenderingContext2D,
  motif: 'bird' | 'snow' | 'embers' | 'mist' | 'glint',
  mountain: MountainDefinition,
  viewWidth: number,
  viewHeight: number,
  elapsedSec: number
): void {
  const { palette } = mountain;
  ctx.save();

  switch (motif) {
    case 'bird': {
      // Two subtle soaring alpine birds gliding across the high sky
      for (let b = 0; b < 2; b++) {
        const span = viewWidth + 90;
        const speed = b === 0 ? 18 : 13;
        const bx = ((elapsedSec * speed + b * 210) % span) - 45;
        const by = viewHeight * (0.26 + b * 0.06) + Math.sin(elapsedSec * 0.9 + b * 2) * 10;
        const flap = Math.sin(elapsedSec * (5.8 + b * 1.4) + b) * (b === 0 ? 4.2 : 3.2);
        const wing = b === 0 ? 10 : 7;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = b === 0 ? 1.8 : 1.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - wing, by + flap);
        ctx.quadraticCurveTo(bx - wing * 0.4, by - 3.5, bx, by);
        ctx.quadraticCurveTo(bx + wing * 0.4, by - 3.5, bx + wing, by + flap);
        ctx.stroke();
      }
      break;
    }

    case 'snow': {
      ctx.fillStyle = hexWithAlpha(palette.snowOrDust, 0.62);
      for (let i = 0; i < 14; i++) {
        const x = ((i * 37 + elapsedSec * (11 + (i % 4) * 3) + Math.sin(elapsedSec * 1.3 + i) * 14) % (viewWidth + 20)) - 10;
        const y = ((i * 53 + elapsedSec * (18 + (i % 3) * 8)) % (viewHeight * 0.65));
        const r = 1.2 + (i % 3) * 0.65;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'embers': {
      for (let i = 0; i < 12; i++) {
        const x = ((i * 43 + Math.sin(elapsedSec * 1.8 + i) * 18) % viewWidth + viewWidth) % viewWidth;
        const y = viewHeight * 0.62 - ((elapsedSec * (24 + (i % 3) * 11) + i * 38) % (viewHeight * 0.46));
        const r = 1.3 + (i % 3) * 0.6;
        const glow = 0.45 + 0.35 * Math.sin(elapsedSec * 4 + i * 1.7);
        ctx.fillStyle = i % 2 === 0 ? `rgba(255, 138, 43, ${glow.toFixed(2)})` : `rgba(254, 240, 138, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mist': {
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const mx = ((i * 115 + elapsedSec * 14 * dir) % (viewWidth + 190) + (viewWidth + 190)) % (viewWidth + 190) - 95;
        const my = viewHeight * (0.36 + i * 0.055);
        const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 92);
        mg.addColorStop(0, hexWithAlpha(palette.fogTint, 0.22));
        mg.addColorStop(1, hexWithAlpha(palette.fogTint, 0));
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, my, 92, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'glint':
    default: {
      for (let i = 0; i < 8; i++) {
        const gx = 28 + ((i * 57) % (viewWidth - 56));
        const gy = viewHeight * (0.20 + (i % 4) * 0.09);
        const pulse = Math.max(0, Math.sin(elapsedSec * 2.4 + i * 1.55));
        if (pulse < 0.15) continue;
        const s = 1.6 + pulse * 3.4;
        ctx.fillStyle = hexWithAlpha(palette.sunOrMoon, 0.65 * pulse);
        ctx.beginPath();
        ctx.moveTo(gx, gy - s);
        ctx.lineTo(gx + s * 0.28, gy - s * 0.28);
        ctx.lineTo(gx + s, gy);
        ctx.lineTo(gx + s * 0.28, gy + s * 0.28);
        ctx.lineTo(gx, gy + s);
        ctx.lineTo(gx - s * 0.28, gy + s * 0.28);
        ctx.lineTo(gx - s, gy);
        ctx.lineTo(gx - s * 0.28, gy - s * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
  }

  ctx.restore();
}

/**
 * Renders a lightweight, continuously animated Canvas 2D panoramic vista looking out
 * from the summited mountain toward its real surrounding peaks.
 */
export function drawSummitPanorama(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  viewWidth: number,
  viewHeight: number,
  elapsedSec: number,
  flagColors: [string, string, string],
  lang: Lang
): void {
  const spec = getSummitPanorama(mountain.id);
  const { palette } = mountain;
  const reduced = prefersReducedMotion();
  const safeTime = Math.max(0, elapsedSec);

  // Subtle horizontal breathing sway (camera slowly taking in the 360° alpine horizon)
  const panRatio = reduced ? 0 : Math.sin(safeTime * 0.16) * 0.085;
  const panBasePx = panRatio * viewWidth;

  // 1. Sky gradient, glowing poster sun, beams & drifting high clouds
  drawSkyAndSun(ctx, mountain, viewWidth, viewHeight, safeTime, spec.sunX, spec.sunY);

  // Layer geometry configuration keeping peaks framed cleanly in the open mid-screen band
  const layerConfigs: Array<{
    layer: 0 | 1 | 2;
    baseY: number;
    maxH: number;
    panMult: number;
    baseColor: string;
    litColor: string;
    shadowColor: string;
    rimAlpha: number;
    ridgeSeed: number;
  }> = [
    {
      layer: 0,
      baseY: viewHeight * 0.445,
      maxH: viewHeight * 0.165,
      panMult: 0.35,
      baseColor: blendHex(palette.distantRange, palette.skyBottom, 0.28),
      litColor: blendHex(palette.distantRange, palette.sunOrMoon, 0.20),
      shadowColor: blendHex(palette.distantRange, '#0f172a', 0.18),
      rimAlpha: 0.34,
      ridgeSeed: 1.1,
    },
    {
      layer: 1,
      baseY: viewHeight * 0.49,
      maxH: viewHeight * 0.18,
      panMult: 0.65,
      baseColor: blendHex(palette.midSilhouette, palette.distantRange, 0.24),
      litColor: blendHex(palette.midSilhouette, palette.rockHighlight, 0.28),
      shadowColor: blendHex(palette.midSilhouette, '#0f172a', 0.26),
      rimAlpha: 0.44,
      ridgeSeed: 3.4,
    },
    {
      layer: 2,
      baseY: viewHeight * 0.53,
      maxH: viewHeight * 0.19,
      panMult: 1.0,
      baseColor: blendHex(palette.rockBase, palette.midSilhouette, 0.48),
      litColor: blendHex(palette.rockHighlight, palette.sunOrMoon, 0.16),
      shadowColor: blendHex(palette.rockShadow, '#0f172a', 0.30),
      rimAlpha: 0.56,
      ridgeSeed: 6.2,
    },
  ];

  const projectedPeaks: ProjectedPeakPoint[] = [];

  // 2. Render 3 layered surrounding mountain ranges + horizon feature between mid & far layers
  for (let li = 0; li < layerConfigs.length; li++) {
    const cfg = layerConfigs[li];
    const layerPan = panBasePx * cfg.panMult;

    drawContinuousRidgeBase(
      ctx,
      viewWidth,
      viewHeight,
      cfg.baseY,
      cfg.maxH * 0.52,
      blendHex(cfg.baseColor, palette.fogTint, li === 0 ? 0.24 : li === 1 ? 0.14 : 0.06),
      layerPan,
      cfg.ridgeSeed
    );

    const peaksInLayer = spec.surroundingPeaks.filter((p) => p.layer === cfg.layer);
    for (let pi = 0; pi < peaksInLayer.length; pi++) {
      const peak = peaksInLayer[pi];
      const cx = peak.panX * viewWidth + layerPan;
      const halfW = peak.width * viewWidth;
      const peakH = peak.prominence * cfg.maxH;

      const tip = drawPeakMass(
        ctx,
        peak,
        cx,
        cfg.baseY,
        halfW,
        peakH,
        cfg.baseColor,
        cfg.litColor,
        cfg.shadowColor,
        palette.snowOrDust,
        cfg.rimAlpha
      );

      projectedPeaks.push({
        peak,
        cx: tip.tipX,
        tipY: tip.tipY,
        baseY: cfg.baseY,
      });
    }

    // Soft atmospheric valley veil between depth layers
    if (li === 0 || li === 1) {
      const veilGrad = ctx.createLinearGradient(0, cfg.baseY - 40, 0, cfg.baseY + 26);
      veilGrad.addColorStop(0, hexWithAlpha(palette.fogTint, 0));
      veilGrad.addColorStop(1, hexWithAlpha(palette.fogTint, li === 0 ? 0.28 : 0.18));
      ctx.fillStyle = veilGrad;
      ctx.fillRect(0, cfg.baseY - 40, viewWidth, 66);
    }

    // Draw signature horizon feature cleanly behind the nearest ridge
    if (li === 1) {
      drawHorizonFeature(ctx, spec.horizonFeature, mountain, viewWidth, viewHeight, safeTime);
    }
  }

  // 3. Lightweight ambient motif (soaring birds, snow, embers, mist, or glints)
  drawAmbientParticles(ctx, spec.ambientMotif, mountain, viewWidth, viewHeight, safeTime);

  // 4. Delicate labeled callouts for featured surrounding peaks
  drawPeakLabels(ctx, projectedPeaks, viewWidth, safeTime, palette.accent, lang);

  // 5. Foreground summit outcrop with player's fluttering summit flag
  drawSummitOutcropAndFlag(ctx, mountain, spec.summitOutcrop, viewWidth, viewHeight, safeTime, flagColors);

  // 6. Subtle bottom atmospheric vignette so frosted stats glass reads crisply
  const botVig = ctx.createLinearGradient(0, viewHeight * 0.62, 0, viewHeight);
  botVig.addColorStop(0, 'rgba(8, 13, 22, 0)');
  botVig.addColorStop(0.55, 'rgba(8, 13, 22, 0.36)');
  botVig.addColorStop(1, 'rgba(8, 13, 22, 0.72)');
  ctx.fillStyle = botVig;
  ctx.fillRect(0, viewHeight * 0.62, viewWidth, viewHeight * 0.38);
}
