import type { Hold, HoldRuntimeState } from '../types/game';
import type {
  AltitudeSection,
  MountainDefinition,
  MountainFauna,
  MountainLandmark,
  WallFissure,
} from '../types/mountain';
import {
  GRAB_APPROACH_RADIUS,
  GRAB_NEARMISS_RADIUS,
  GRAB_PERFECT_RADIUS,
  WORLD_WIDTH,
  clamp,
  lerp,
  worldYToElevationM,
} from '../core/physics';
import { getRockTextureSet } from './rockTextures';

export interface SkyWeatherState {
  windX?: number;
  fogAlpha?: number;
  sunGlare?: number;
  squallIntensity?: number;
  tremorIntensity?: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0,
    };
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return { r: 30, g: 41, b: 59 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function blendHex(hexA: string, hexB: string, t: number): string {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const k = clamp(t, 0, 1);
  const r = Math.round(lerp(a.r, b.r, k));
  const g = Math.round(lerp(a.g, b.g, k));
  const bl = Math.round(lerp(a.b, b.b, k));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function sampleProfile(profile: number[], u: number): number {
  if (profile.length === 0) return 0.5;
  if (profile.length === 1) return profile[0];
  const clampedU = clamp(u, 0, 1);
  const scaled = clampedU * (profile.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(profile.length - 1, i0 + 1);
  const frac = scaled - i0;
  return lerp(profile[i0], profile[i1], frac);
}

function getActiveSection(mountain: MountainDefinition, worldY: number): AltitudeSection | null {
  if (mountain.sections.length === 0) return null;
  for (let i = 0; i < mountain.sections.length; i++) {
    const s = mountain.sections[i];
    if (worldY >= s.startY && worldY <= s.endY) return s;
  }
  return worldY < mountain.sections[0].startY
    ? mountain.sections[0]
    : mountain.sections[mountain.sections.length - 1];
}

function drawParallaxRidge(
  ctx: CanvasRenderingContext2D,
  profile: number[],
  width: number,
  height: number,
  baseY: number,
  amplitude: number,
  fillColor: string,
  litColor: string,
  hazeColor: string,
  snowColor: string,
  phaseOffset: number,
  mirror: boolean,
  snowThreshold: number,
  showTreeline = false
): void {
  const steps = 48;
  const pts: Array<{ x: number; y: number; h: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const sampleU = mirror ? 1 - t : t;
    const shifted = clamp((sampleU + phaseOffset) % 1, 0, 1);
    const baseH = sampleProfile(profile, shifted);
    const microCrag =
      Math.sin(t * 29 + phaseOffset * 17) * 0.022 +
      Math.cos(t * 53 + phaseOffset * 9) * 0.011;
    const h = clamp(baseH + microCrag, 0.04, 1.04);
    pts.push({
      x: t * width,
      y: baseY - h * amplitude,
      h,
    });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height + 20);
  for (let i = 0; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.lineTo(width, height + 20);
  ctx.closePath();

  // Vertical aerial perspective gradient: crisp peaks fading gently into valley mist below
  const ridgeGrad = ctx.createLinearGradient(0, baseY - amplitude, 0, Math.min(height + 20, baseY + amplitude * 0.45));
  ridgeGrad.addColorStop(0, fillColor);
  ridgeGrad.addColorStop(0.68, fillColor);
  ridgeGrad.addColorStop(1, blendHex(fillColor, hazeColor, 0.58));
  ctx.fillStyle = ridgeGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Sculpted sunlit left slopes & cool shadowed right arête faces descending from local peaks
  for (let i = 2; i < pts.length - 2; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    if (curr.y <= prev.y && curr.y <= next.y && curr.h > 0.32) {
      const ridgeDrop = amplitude * 0.62;
      const spineX = curr.x + (next.x - prev.x) * 0.35;

      // Sunlit left face facet
      ctx.fillStyle = hexWithAlpha(litColor, 0.16);
      ctx.beginPath();
      ctx.moveTo(curr.x, curr.y);
      ctx.lineTo(spineX, curr.y + ridgeDrop);
      ctx.lineTo(curr.x - amplitude * 0.42, curr.y + ridgeDrop * 0.85);
      ctx.closePath();
      ctx.fill();

      // Deep shadowed right flank facet
      ctx.fillStyle = 'rgba(7, 13, 28, 0.24)';
      ctx.beginPath();
      ctx.moveTo(curr.x, curr.y);
      ctx.lineTo(curr.x + amplitude * 0.52, curr.y + ridgeDrop * 0.9);
      ctx.lineTo(spineX, curr.y + ridgeDrop);
      ctx.closePath();
      ctx.fill();

      // Sunlit snow caps & diagonal snow couloirs on high peaks
      if (snowThreshold < 0.99 && curr.h >= snowThreshold) {
        const drop = amplitude * 0.28;
        ctx.fillStyle = snowColor;
        ctx.beginPath();
        ctx.moveTo(curr.x, curr.y);
        ctx.lineTo(lerp(curr.x, next.x, 1.35), lerp(curr.y, next.y, 1.35) + drop * 0.26);
        ctx.lineTo(curr.x + (next.x - curr.x) * 0.45, curr.y + drop * 0.72);
        ctx.lineTo(curr.x - (next.x - prev.x) * 0.15, curr.y + drop * 1.06);
        ctx.lineTo(lerp(curr.x, prev.x, 1.25), lerp(curr.y, prev.y, 1.25) + drop * 0.38);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Subtle distant alpine conifer treeline along lower near-valley slopes
  if (showTreeline) {
    ctx.fillStyle = 'rgba(8, 17, 24, 0.42)';
    const treeStep = 7;
    for (let x = 0; x < width; x += treeStep) {
      const idx = clamp(Math.floor((x / width) * steps), 0, steps);
      const ridgeY = pts[idx].y;
      const treeBase = Math.max(ridgeY + 18, baseY - amplitude * 0.28);
      if (treeBase > height + 10) continue;
      const treeH = 5 + (hashString(`pine:${x}`) * 7);
      ctx.beginPath();
      ctx.moveTo(x, treeBase - treeH);
      ctx.lineTo(x + 3.4, treeBase + 3);
      ctx.lineTo(x - 3.4, treeBase + 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();

  // Delicate atmospheric rim light along ridge crest
  ctx.strokeStyle = hexWithAlpha(litColor, 0.28);
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  ctx.restore();
}

function drawCliffColumn(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  width: number,
  height: number,
  cameraY: number
): void {
  const { palette, summitY } = mountain;
  const rockTex = getRockTextureSet(ctx, mountain);
  const stepWorld = 24;
  const startWorld = Math.floor((cameraY - 96) / stepWorld) * stepWorld;
  const endWorld = cameraY + height + 128;

  // Deterministic craggy cliff edges with natural rock steps, overhangs & summit taper
  const leftEdge = (wy: number): number => {
    const summitTaper = clamp((wy - (summitY - 240)) / 340, 0, 1);
    const macro =
      Math.sin(wy * 0.0105 + 0.7) * 9.5 +
      Math.cos(wy * 0.0049) * 5.5;
    const micro =
      Math.sin(wy * 0.029) * 4.2 +
      Math.cos(wy * 0.067 + 1.1) * 2.4 +
      (hashString(`${mountain.id}:le:${wy}`) - 0.5) * 4.0;
    return clamp(29 + macro + micro + summitTaper * 46, 14, 134);
  };

  const rightEdge = (wy: number): number => {
    const summitTaper = clamp((wy - (summitY - 240)) / 340, 0, 1);
    const macro =
      Math.cos(wy * 0.0125 + 1.4) * 9.5 +
      Math.sin(wy * 0.0058) * 5.5;
    const micro =
      Math.sin(wy * 0.025 + 2.1) * 4.2 +
      Math.cos(wy * 0.061 + 0.4) * 2.4 +
      (hashString(`${mountain.id}:re:${wy}`) - 0.5) * 4.0;
    return clamp(width - 29 - macro - micro - summitTaper * 46, width - 134, width - 14);
  };

  const toScreenY = (wy: number) => height - (wy - cameraY);

  const leftPts: Array<{ x: number; y: number; wy: number }> = [];
  const rightPts: Array<{ x: number; y: number; wy: number }> = [];

  for (let wy = startWorld; wy <= endWorld; wy += stepWorld) {
    if (wy > summitY + 56) break;
    const sy = toScreenY(wy);
    leftPts.push({ x: leftEdge(wy), y: sy, wy });
    rightPts.push({ x: rightEdge(wy), y: sy, wy });
  }

  if (leftPts.length < 2) return;

  const summitCapY = toScreenY(summitY + 34);
  const hasSummitCap = endWorld >= summitY;

  const traceCliffOutline = (): void => {
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) {
      ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    if (hasSummitCap) {
      const lastL = leftPts[leftPts.length - 1];
      const lastR = rightPts[rightPts.length - 1];
      const peakX = (lastL.x + lastR.x) * 0.5;
      ctx.lineTo(peakX - 58, summitCapY + 18);
      ctx.lineTo(peakX - 24, summitCapY + 5);
      ctx.lineTo(peakX, summitCapY - 2);
      ctx.lineTo(peakX + 26, summitCapY + 7);
      ctx.lineTo(peakX + 60, summitCapY + 18);
    }
    for (let i = rightPts.length - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();
  };

  ctx.save();

  // 0. Subtle atmospheric drop-off halo separating foreground cliff from deep alpine valley
  ctx.save();
  traceCliffOutline();
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.34)';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // 1. Primary sculpted cliff fill with sunlit west edge, rich mid-face & cool shaded east flank
  traceCliffOutline();
  const cliffGrad = ctx.createLinearGradient(22, 0, width - 22, 0);
  cliffGrad.addColorStop(0, blendHex(palette.rockHighlight, palette.snowOrDust, 0.14));
  cliffGrad.addColorStop(0.09, palette.rockHighlight);
  cliffGrad.addColorStop(0.24, palette.rockBase);
  cliffGrad.addColorStop(0.66, blendHex(palette.rockBase, palette.rockShadow, 0.32));
  cliffGrad.addColorStop(0.92, blendHex(palette.rockShadow, '#0b1220', 0.28));
  cliffGrad.addColorStop(1, blendHex(palette.rockShadow, palette.skyMid, 0.18)); // Subtle cool sky bounce on far edge
  ctx.fillStyle = cliffGrad;
  ctx.fill();

  // Clip interior for geological strata, dihedrals, procedural mineral texture & altitude weathering
  ctx.save();
  ctx.clip();

  // 2. Sculpted 3D side-buttress bevel strips along left & right cliff edges (gives tangible depth!)
  ctx.fillStyle = hexWithAlpha(palette.rockHighlight, 0.24);
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    ctx.lineTo(leftPts[i].x, leftPts[i].y);
  }
  for (let i = leftPts.length - 1; i >= 0; i--) {
    const bevelW = 14 + Math.sin(leftPts[i].wy * 0.017) * 5;
    ctx.lineTo(leftPts[i].x + bevelW, leftPts[i].y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
  ctx.beginPath();
  ctx.moveTo(rightPts[0].x, rightPts[0].y);
  for (let i = 1; i < rightPts.length; i++) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  for (let i = rightPts.length - 1; i >= 0; i--) {
    const bevelW = 18 + Math.cos(rightPts[i].wy * 0.019) * 6;
    ctx.lineTo(rightPts[i].x - bevelW, rightPts[i].y);
  }
  ctx.closePath();
  ctx.fill();

  // 3. Large vertical rock buttress / dihedral light-shadow planes with soft edge-faded gradients
  const dihedralStep = 320;
  const firstDihedral = Math.floor((cameraY - 200) / dihedralStep) * dihedralStep;
  for (let wy = firstDihedral; wy <= endWorld + dihedralStep; wy += dihedralStep) {
    const sy = toScreenY(wy);
    const seedA = hashString(`${mountain.id}:dhA:${wy}`);
    const seedB = hashString(`${mountain.id}:dhB:${wy}`);
    const ridgeX = 95 + seedA * (width - 190);
    const spanH = 210 + seedB * 160;
    const wingL = 56 + seedB * 64;
    const wingR = 60 + (1 - seedA) * 68;
    const drift = (seedB - 0.5) * 28;
    const midX = ridgeX + drift * 0.5 + (seedA - 0.5) * 8;

    // Sunlit left dihedral plane (fades softly away from the rock arête)
    const litGrad = ctx.createLinearGradient(ridgeX, sy, ridgeX - wingL, sy);
    litGrad.addColorStop(0, hexWithAlpha(palette.rockHighlight, 0.16));
    litGrad.addColorStop(1, hexWithAlpha(palette.rockHighlight, 0));
    ctx.fillStyle = litGrad;
    ctx.beginPath();
    ctx.moveTo(ridgeX, sy - spanH * 0.55);
    ctx.lineTo(midX, sy);
    ctx.lineTo(ridgeX + drift, sy + spanH * 0.55);
    ctx.lineTo(ridgeX + drift - wingL, sy + spanH * 0.35);
    ctx.lineTo(ridgeX - wingL * 0.85, sy - spanH * 0.35);
    ctx.closePath();
    ctx.fill();

    // Shadowed right dihedral plane (fades softly into ambient rock face)
    const shGrad = ctx.createLinearGradient(ridgeX, sy, ridgeX + wingR, sy);
    shGrad.addColorStop(0, hexWithAlpha(palette.rockShadow, 0.28));
    shGrad.addColorStop(1, hexWithAlpha(palette.rockShadow, 0));
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.moveTo(ridgeX, sy - spanH * 0.55);
    ctx.lineTo(ridgeX + wingR * 0.85, sy - spanH * 0.3);
    ctx.lineTo(ridgeX + drift + wingR, sy + spanH * 0.42);
    ctx.lineTo(ridgeX + drift, sy + spanH * 0.55);
    ctx.lineTo(midX, sy);
    ctx.closePath();
    ctx.fill();

    // Crisp arête ridge catchlight between lit and shaded rock face
    ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.22);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(ridgeX, sy - spanH * 0.52);
    ctx.lineTo(midX, sy);
    ctx.lineTo(ridgeX + drift, sy + spanH * 0.52);
    ctx.stroke();
  }

  // 4. Layered geological rock strata bands with stepped fracture profiles
  const strataSpacing = rockTex.geology === 'limestone' || rockTex.geology === 'schist' ? 104 : 128;
  const firstStrata = Math.floor((cameraY - 140) / strataSpacing) * strataSpacing;
  for (let wy = firstStrata; wy <= endWorld + strataSpacing; wy += strataSpacing) {
    const sy = toScreenY(wy);
    const seed = hashString(`${mountain.id}:st:${wy}`);
    const tilt = (rockTex.geology === 'schist' ? 32 : 18) * Math.sin(wy * 0.007 + seed * 3);
    const bandH = 18 + Math.round(seed * 24);
    const midDip = (seed - 0.5) * 14;

    ctx.fillStyle = hexWithAlpha(palette.rockShadow, 0.17);
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(width * 0.35, sy + tilt * 0.35 + midDip);
    ctx.lineTo(width * 0.68, sy + tilt * 0.72 - midDip * 0.6);
    ctx.lineTo(width, sy + tilt);
    ctx.lineTo(width, sy + tilt + bandH);
    ctx.lineTo(width * 0.68, sy + tilt * 0.72 - midDip * 0.6 + bandH * 0.9);
    ctx.lineTo(width * 0.35, sy + tilt * 0.35 + midDip + bandH * 1.05);
    ctx.lineTo(0, sy + bandH);
    ctx.closePath();
    ctx.fill();

    // Undercut micro-shadow directly beneath strata shelf + sunlit top catchlight
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, sy + 1.5);
    ctx.lineTo(width * 0.35, sy + tilt * 0.35 + midDip + 1.5);
    ctx.lineTo(width * 0.68, sy + tilt * 0.72 - midDip * 0.6 + 1.5);
    ctx.lineTo(width, sy + tilt + 1.5);
    ctx.stroke();

    ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.2);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(width * 0.35, sy + tilt * 0.35 + midDip);
    ctx.lineTo(width * 0.68, sy + tilt * 0.72 - midDip * 0.6);
    ctx.lineTo(width, sy + tilt);
    ctx.stroke();
  }

  // 5. Fractured rock blocks, recessed crevices & tapered vertical water-seepage streaks
  const facetSpacing = 152;
  const firstFacet = Math.floor((cameraY - 160) / facetSpacing) * facetSpacing;
  for (let wy = firstFacet; wy <= endWorld + facetSpacing; wy += facetSpacing) {
    const sy = toScreenY(wy);
    const seed = hashString(`${mountain.id}:f:${wy}`);
    const seed2 = hashString(`${mountain.id}:f2:${wy}`);
    const fx = 60 + seed * (width - 120);
    const fw = 52 + seed2 * 64;
    const fh = 64 + (1 - seed) * 72;

    // Stepped angular rock face
    ctx.fillStyle = seed > 0.48
      ? hexWithAlpha(palette.rockShadow, 0.18)
      : hexWithAlpha(palette.rockHighlight, 0.09);
    ctx.beginPath();
    ctx.moveTo(fx, sy - fh * 0.5);
    ctx.lineTo(fx + fw * 0.42, sy - fh * 0.28);
    ctx.lineTo(fx + fw * 0.62, sy + fh * 0.28);
    ctx.lineTo(fx - fw * 0.08, sy + fh * 0.46);
    ctx.lineTo(fx - fw * 0.46, sy + fh * 0.16);
    ctx.closePath();
    ctx.fill();

    // Jagged multi-segment hairline rock crack with subtle lit edge
    const c1x = fx + (seed - 0.5) * 16;
    const c1y = sy - fh * 0.08;
    const c2x = fx + (seed2 - 0.5) * 20;
    const c2y = sy + fh * 0.24;
    const c3x = fx + (seed - 0.5) * 12;
    const c3y = sy + fh * 0.48;

    ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.16);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(fx + 1.1, sy - fh * 0.44);
    ctx.lineTo(c1x + 1.1, c1y);
    ctx.lineTo(c2x + 1.1, c2y);
    ctx.lineTo(c3x + 1.1, c3y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(2, 6, 23, 0.40)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(fx, sy - fh * 0.44);
    ctx.lineTo(c1x, c1y);
    ctx.lineTo(c2x, c2y);
    ctx.lineTo(c3x, c3y);
    ctx.stroke();

    // Tapered organic damp water-seepage streak on wet/alpine limestone & schist faces
    if (
      (rockTex.geology === 'limestone' || rockTex.geology === 'schist' || rockTex.geology === 'granite') &&
      seed2 > 0.56
    ) {
      const seepX = 68 + seed2 * (width - 136);
      const seepH = 95 + seed * 110;
      const seepW = 3 + seed * 4.5;
      const seepGrad = ctx.createLinearGradient(seepX, sy - 20, seepX, sy + seepH);
      seepGrad.addColorStop(0, 'rgba(2, 6, 23, 0)');
      seepGrad.addColorStop(0.22, 'rgba(2, 6, 23, 0.18)');
      seepGrad.addColorStop(0.68, 'rgba(2, 6, 23, 0.09)');
      seepGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = seepGrad;
      ctx.beginPath();
      ctx.ellipse(seepX, sy + seepH * 0.4, seepW, seepH * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. World-anchored procedural micro-mineral texture overlay (zero-swim scrolling)
  if (rockTex.pattern) {
    ctx.save();
    const scrollY = ((cameraY % rockTex.tileSize) + rockTex.tileSize) % rockTex.tileSize;
    ctx.translate(0, scrollY);
    ctx.fillStyle = rockTex.pattern;
    ctx.fillRect(0, -rockTex.tileSize, width, height + rockTex.tileSize * 2);
    ctx.restore();
  }

  // 7. Subtle readability vignette across center climbing corridor so holds stay razor-clear
  const wash = ctx.createLinearGradient(0, 0, width, 0);
  wash.addColorStop(0, 'rgba(15, 23, 42, 0.04)');
  wash.addColorStop(0.45, 'rgba(15, 23, 42, 0.14)');
  wash.addColorStop(0.82, 'rgba(15, 23, 42, 0.22)');
  wash.addColorStop(1, 'rgba(15, 23, 42, 0.30)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  // 8. Lower-altitude alpine moss, yellow-green map lichen & tiny rock-crevice tufts
  const floraMaxY = summitY * 0.44;
  if (startWorld < floraMaxY && rockTex.geology !== 'volcanic') {
    const floraStep = 136;
    const firstFlora = Math.max(0, Math.floor(startWorld / floraStep) * floraStep);
    for (let wy = firstFlora; wy <= Math.min(endWorld, floraMaxY); wy += floraStep) {
      const fade = clamp(1 - wy / Math.max(1, floraMaxY), 0, 1);
      const sy = toScreenY(wy);
      const s1 = hashString(`${mountain.id}:fl:${wy}`);
      const s2 = hashString(`${mountain.id}:fl2:${wy}`);
      const fx = 52 + s1 * (width - 104);
      const fw = 18 + s2 * 24;

      // Alpine crustose lichen patch (subtle olive/chartreuse rock patina)
      ctx.fillStyle = `rgba(132, 168, 92, ${(0.14 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(fx, sy, fw * 0.5, 4.5 + s1 * 4, (s2 - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Occasional tiny grass/cushion-plant tuft nestled in a rock crack
      if (s2 > 0.58) {
        ctx.strokeStyle = `rgba(74, 124, 72, ${(0.38 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, sy);
        ctx.quadraticCurveTo(fx - 3, sy - 6, fx - 5, sy - 9);
        ctx.moveTo(fx, sy);
        ctx.quadraticCurveTo(fx + 1, sy - 7, fx + 1.5, sy - 11);
        ctx.moveTo(fx, sy);
        ctx.quadraticCurveTo(fx + 4, sy - 5, fx + 6, sy - 8);
        ctx.stroke();
      }
    }
  }

  // 9. High-altitude wind-packed snowdrifts, frost rime veins & shadowed snow shelves
  const snowStart = summitY * 0.52;
  if (endWorld > snowStart) {
    const snowStep = 112;
    const firstSnow = Math.max(snowStart, Math.floor(cameraY / snowStep) * snowStep);
    for (let wy = firstSnow; wy <= Math.min(endWorld, summitY + 26); wy += snowStep) {
      const altFactor = clamp((wy - snowStart) / Math.max(1, summitY - snowStart), 0, 1);
      const sy = toScreenY(wy);
      const s1 = hashString(`${mountain.id}:s:${wy}`);
      const s2 = hashString(`${mountain.id}:s2:${wy}`);
      const sx = 46 + s1 * (width - 134);
      const sw = 38 + altFactor * 56 + s2 * 18;

      // Cool blue-slate cast shadow beneath snow patch
      ctx.fillStyle = `rgba(15, 23, 42, ${(0.14 + altFactor * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(sx + 2, sy + 4);
      ctx.quadraticCurveTo(sx + sw * 0.5, sy + 12, sx + sw - 2, sy + 6);
      ctx.lineTo(sx + sw * 0.8, sy + 13);
      ctx.lineTo(sx + sw * 0.18, sy + 11);
      ctx.closePath();
      ctx.fill();

      // Sculpted sunlit snow vein hugging horizontal rock seam
      ctx.fillStyle = hexWithAlpha(palette.snowOrDust, 0.22 + altFactor * 0.36);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 1);
      ctx.quadraticCurveTo(sx + sw * 0.35, sy - 6.5, sx + sw * 0.72, sy - 2.5);
      ctx.quadraticCurveTo(sx + sw * 0.9, sy - 1, sx + sw, sy + 3);
      ctx.lineTo(sx + sw * 0.84, sy + 8.5);
      ctx.quadraticCurveTo(sx + sw * 0.45, sy + 4.5, sx + sw * 0.14, sy + 7.5);
      ctx.closePath();
      ctx.fill();

      // Bright crisp snow top catchlight
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.22 + altFactor * 0.32).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx + 4, sy);
      ctx.quadraticCurveTo(sx + sw * 0.35, sy - 5.5, sx + sw * 0.72, sy - 2);
      ctx.stroke();
    }
  }

  ctx.restore();

  // 10. Crisp sunlit left cliff rim (double-bevel highlight) & shadowed right rim
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.78);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    ctx.lineTo(leftPts[i].x, leftPts[i].y);
  }
  ctx.stroke();

  ctx.strokeStyle = hexWithAlpha(palette.snowOrDust, 0.34);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x + 1.2, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    ctx.lineTo(leftPts[i].x + 1.2, leftPts[i].y);
  }
  ctx.stroke();

  ctx.strokeStyle = blendHex(palette.rockShadow, '#020617', 0.45);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(rightPts[0].x, rightPts[0].y);
  for (let i = 1; i < rightPts.length; i++) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders the multi-stop altitude-responsive sky gradient, celestial halo,
 * drifting alpine clouds, 3 parallax mountain silhouettes derived from
 * `mountain.silhouetteProfile`, and the sculpted central cliff face column.
 */
export function drawSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  width: number,
  height: number,
  cameraY: number,
  timeSec: number,
  weather: SkyWeatherState = {}
): void {
  const { palette, summitY, silhouetteProfile } = mountain;
  const progress = clamp(cameraY / Math.max(1, summitY), 0, 1);
  const activeSection = getActiveSection(mountain, cameraY + height * 0.45);
  const sectionShift = activeSection?.skyShift ?? palette.skyMid;

  // 1. Multi-stop Rayleigh-inspired sky gradient deepening naturally with altitude
  const topColor = blendHex(
    blendHex(palette.skyTop, sectionShift, 0.16 + progress * 0.14),
    '#071126',
    progress * 0.24
  );
  const midColor = blendHex(palette.skyMid, sectionShift, 0.24);
  const horizonGlow = blendHex(palette.skyBottom, palette.sunOrMoon, 0.14);
  const botColor = blendHex(palette.skyBottom, palette.fogTint, 0.22 + (weather.fogAlpha ?? 0) * 0.35);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, topColor);
  skyGrad.addColorStop(0.38, midColor);
  skyGrad.addColorStop(0.72, horizonGlow);
  skyGrad.addColorStop(1, botColor);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle high-altitude alpine stars peeking in thin stratospheric sky
  if (progress > 0.42) {
    const starAlpha = clamp((progress - 0.42) / 0.58, 0, 1) * 0.62;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 24; i++) {
      const sx = hashString(`starX:${i}`) * width;
      const sy = hashString(`starY:${i}`) * height * 0.34;
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * (1.6 + (i % 4) * 0.7) + i);
      ctx.globalAlpha = starAlpha * twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.45 : 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 1b. High wispy cirrus streaks drifting slowly across upper atmosphere
  const windDrift = (weather.windX ?? 0) * 0.18;
  ctx.save();
  ctx.lineCap = 'round';
  for (let c = 0; c < 4; c++) {
    const cx = ((c * 138 + timeSec * (2.2 + c * 0.7)) % (width + 200)) - 100;
    const cy = height * (0.08 + c * 0.065);
    const len = 85 + (c % 2) * 55;
    const cGrad = ctx.createLinearGradient(cx, cy, cx + len, cy - 6);
    cGrad.addColorStop(0, hexWithAlpha(palette.snowOrDust, 0));
    cGrad.addColorStop(0.5, hexWithAlpha(palette.snowOrDust, 0.14));
    cGrad.addColorStop(1, hexWithAlpha(palette.snowOrDust, 0));
    ctx.strokeStyle = cGrad;
    ctx.lineWidth = 2.2 + (c % 2) * 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + len * 0.5, cy - 5, cx + len, cy - 2);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Atmospheric solar/lunar glow, soft bloom & subtle crepuscular sun shafts
  const sunX = width * 0.78 - progress * 24;
  const sunY = height * 0.17 + progress * 28;
  const glareBoost = 1 + (weather.sunGlare ?? 0) * 0.65;
  const sunRadius = 21 * glareBoost;

  ctx.save();
  // Broad atmospheric scatter bloom
  const bloom = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.5, sunX, sunY, sunRadius * 6.5);
  bloom.addColorStop(0, hexWithAlpha(palette.sunOrMoon, 0.42));
  bloom.addColorStop(0.28, hexWithAlpha(palette.sunOrMoon, 0.18));
  bloom.addColorStop(0.62, hexWithAlpha(palette.accent, 0.06));
  bloom.addColorStop(1, hexWithAlpha(palette.sunOrMoon, 0));
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius * 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Delicate diagonal crepuscular light rays filtering past mountain flanks
  for (let b = 0; b < 3; b++) {
    const rayAlpha = (0.045 + (weather.sunGlare ?? 0) * 0.05) * (0.8 + 0.2 * Math.sin(timeSec * 0.6 + b * 2));
    ctx.fillStyle = hexWithAlpha(palette.sunOrMoon, rayAlpha);
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX - width * (0.35 + b * 0.28), height * 0.76);
    ctx.lineTo(sunX - width * (0.21 + b * 0.28), height * 0.76);
    ctx.closePath();
    ctx.fill();
  }

  // Luminous core disc with soft corona
  const discGrad = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunRadius * 1.45);
  discGrad.addColorStop(0, '#FFFFFF');
  discGrad.addColorStop(0.55, palette.sunOrMoon);
  discGrad.addColorStop(1, hexWithAlpha(palette.sunOrMoon, 0));
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Layered volumetric alpine clouds (warm sunlit upper puffs + cool shaded bellies)
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const speed = 3.8 + i * 1.9 + windDrift * 0.25;
    const rawX = (((i * 108 + timeSec * speed) % (width + 210)) + (width + 210)) % (width + 210) - 105;
    const cloudY = height * (0.13 + i * 0.095) + ((cameraY * 0.035) % 85);
    const cw = 64 + (i % 3) * 32;
    const ch = 13 + (i % 2) * 5;
    const alpha = 0.22 + (i % 2) * 0.08;

    // Cool cloud underside belly
    ctx.fillStyle = hexWithAlpha(palette.fogTint, alpha * 0.85);
    ctx.beginPath();
    ctx.ellipse(rawX + cw * 0.5, cloudY + ch * 0.45, cw * 0.48, ch * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit billowing cumulus puffs
    ctx.fillStyle = hexWithAlpha(palette.snowOrDust, alpha);
    ctx.beginPath();
    ctx.ellipse(rawX + cw * 0.28, cloudY + ch * 0.15, cw * 0.25, ch * 0.48, 0, 0, Math.PI * 2);
    ctx.ellipse(rawX + cw * 0.52, cloudY - ch * 0.12, cw * 0.28, ch * 0.62, 0, 0, Math.PI * 2);
    ctx.ellipse(rawX + cw * 0.76, cloudY + ch * 0.2, cw * 0.22, ch * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm sunlit top crown rim
    ctx.fillStyle = hexWithAlpha(palette.sunOrMoon, alpha * 0.32);
    ctx.beginPath();
    ctx.ellipse(rawX + cw * 0.52, cloudY - ch * 0.28, cw * 0.2, ch * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Three atmospheric parallax mountain range layers derived from `mountain.silhouetteProfile`
  const farBaseY = height * 0.66 + progress * 108;
  drawParallaxRidge(
    ctx,
    silhouetteProfile,
    width,
    height,
    farBaseY,
    height * 0.25,
    blendHex(palette.distantRange, palette.skyBottom, 0.30),
    palette.sunOrMoon,
    palette.fogTint,
    hexWithAlpha(palette.snowOrDust, 0.26),
    0.0,
    false,
    0.68,
    false
  );

  // Subtle aerial mist layer separating far range from mid range
  const midMist = ctx.createLinearGradient(0, farBaseY - 40, 0, farBaseY + 60);
  midMist.addColorStop(0, hexWithAlpha(palette.fogTint, 0));
  midMist.addColorStop(0.55, hexWithAlpha(palette.fogTint, 0.22));
  midMist.addColorStop(1, hexWithAlpha(palette.fogTint, 0));
  ctx.fillStyle = midMist;
  ctx.fillRect(0, farBaseY - 40, width, 100);

  const midBaseY = height * 0.78 + progress * 155;
  drawParallaxRidge(
    ctx,
    silhouetteProfile,
    width,
    height,
    midBaseY,
    height * 0.28,
    palette.midSilhouette,
    palette.rockHighlight,
    palette.fogTint,
    hexWithAlpha(palette.snowOrDust, 0.4),
    0.18,
    true,
    0.62,
    false
  );

  // High-altitude drifting "mar de nubes" (sea of clouds) in the valley below when climbing high
  if (progress > 0.32) {
    const seaAlpha = clamp((progress - 0.32) / 0.45, 0, 1) * 0.44;
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const cx = (((i * 86 + timeSec * (6 + (i % 3) * 3)) % (width + 180)) + (width + 180)) % (width + 180) - 90;
      const cy = height * (0.76 + (i % 3) * 0.065);
      const rx = 68 + (i % 3) * 26;
      const ry = 18 + (i % 2) * 7;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      cg.addColorStop(0, hexWithAlpha(palette.snowOrDust, seaAlpha));
      cg.addColorStop(0.6, hexWithAlpha(palette.fogTint, seaAlpha * 0.45));
      cg.addColorStop(1, hexWithAlpha(palette.fogTint, 0));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Near valley flanking ridges (frames the dizzying alpine drop on either side of the cliff)
  const nearBaseY = height * 0.91 + progress * 200;
  drawParallaxRidge(
    ctx,
    silhouetteProfile,
    width,
    height,
    nearBaseY,
    height * 0.23,
    blendHex(palette.rockShadow, palette.midSilhouette, 0.45),
    palette.rockHighlight,
    palette.fogTint,
    hexWithAlpha(palette.snowOrDust, 0.22),
    0.42,
    false,
    0.8,
    progress < 0.48
  );

  // Atmospheric valley haze veil at bottom of screen
  const hazeGrad = ctx.createLinearGradient(0, height * 0.66, 0, height);
  hazeGrad.addColorStop(0, hexWithAlpha(palette.fogTint, 0));
  hazeGrad.addColorStop(1, hexWithAlpha(palette.fogTint, 0.42 + (weather.fogAlpha ?? 0) * 0.26));
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, height * 0.66, width, height * 0.34);

  // 5. Main sculpted climbing cliff face column
  drawCliffColumn(ctx, mountain, width, height, cameraY);
}

function drawLandmarkIcon(
  ctx: CanvasRenderingContext2D,
  kind: MountainLandmark['kind'],
  x: number,
  y: number,
  mountain: MountainDefinition,
  timeSec: number
): void {
  const { palette } = mountain;
  ctx.save();
  ctx.translate(x, y);

  const dark = blendHex(palette.rockShadow, '#0F172A', 0.45);
  const light = palette.snowOrDust;
  const accent = palette.accent;

  switch (kind) {
    case 'cable_car': {
      // Diagonal cable line + swinging gondola cabin
      ctx.strokeStyle = hexWithAlpha(dark, 0.75);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-36, -18);
      ctx.lineTo(36, 12);
      ctx.stroke();

      const swing = Math.sin(timeSec * 1.9) * 0.08;
      ctx.rotate(swing);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 7);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-10, 7, 20, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(-7, 9.5, 5, 4.5);
      ctx.fillRect(2, 9.5, 5, 4.5);
      break;
    }
    case 'volcano_cone': {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-22, 14);
      ctx.lineTo(-6, -8);
      ctx.lineTo(6, -8);
      ctx.lineTo(22, 14);
      ctx.closePath();
      ctx.fill();
      // Rising fumarole wisps
      for (let i = 0; i < 3; i++) {
        const p = (timeSec * 0.45 + i * 0.33) % 1;
        ctx.fillStyle = hexWithAlpha(light, (1 - p) * 0.42);
        ctx.beginPath();
        ctx.arc(Math.sin(timeSec * 1.8 + i) * 5, -10 - p * 22, 3 + p * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'shelter':
    case 'ridge_hut': {
      // Iconic A-frame alpine shelter with warm glowing window
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-14, 12);
      ctx.lineTo(0, -10);
      ctx.lineTo(14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-15, 12);
      ctx.lineTo(0, -11);
      ctx.lineTo(15, 12);
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(-3.5, 1, 7, 6);
      break;
    }
    case 'refuge': {
      // Stone mountain refuge with pitched roof & chimney smoke
      ctx.fillStyle = dark;
      ctx.fillRect(-14, -2, 28, 14);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-17, -1);
      ctx.lineTo(0, -13);
      ctx.lineTo(17, -1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(-8, 2, 5, 5);
      ctx.fillRect(3, 2, 5, 5);
      // Chimney wisp
      const puff = (timeSec * 0.5) % 1;
      ctx.fillStyle = hexWithAlpha(light, (1 - puff) * 0.45);
      ctx.beginPath();
      ctx.arc(9 + puff * 6, -13 - puff * 14, 2.5 + puff * 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cross': {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -14);
      ctx.moveTo(-9, -6);
      ctx.lineTo(9, -6);
      ctx.stroke();
      ctx.strokeStyle = light;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -14);
      ctx.moveTo(-9, -6);
      ctx.lineTo(9, -6);
      ctx.stroke();
      break;
    }
    case 'monastery': {
      ctx.fillStyle = dark;
      ctx.fillRect(-18, -2, 36, 14);
      ctx.fillRect(-10, -12, 8, 12);
      ctx.fillRect(4, -10, 9, 10);
      // Arched bell windows
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(-6, -6, 2.2, Math.PI, 0);
      ctx.fillRect(-8.2, -6, 4.4, 3);
      ctx.fill();
      ctx.fillRect(-14, 4, 4, 5);
      ctx.fillRect(-2, 4, 4, 5);
      ctx.fillRect(10, 4, 4, 5);
      break;
    }
    case 'twin_peak': {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-24, 14);
      ctx.lineTo(-10, -12);
      ctx.lineTo(0, 2);
      ctx.lineTo(11, -10);
      ctx.lineTo(24, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hexWithAlpha(light, 0.55);
      ctx.beginPath();
      ctx.moveTo(-10, -12);
      ctx.lineTo(-5, -3);
      ctx.lineTo(-14, -4);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'glacier': {
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(-22, 12);
      ctx.lineTo(-12, -8);
      ctx.lineTo(-2, -3);
      ctx.lineTo(8, -11);
      ctx.lineTo(22, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.lineTo(-4, 4);
      ctx.lineTo(-16, 6);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'spire': {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-10, 14);
      ctx.lineTo(-2, -18);
      ctx.lineTo(3, -15);
      ctx.lineTo(11, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hexWithAlpha(light, 0.35);
      ctx.beginPath();
      ctx.moveTo(-2, -18);
      ctx.lineTo(2, 14);
      ctx.lineTo(-6, 14);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'tower': {
      ctx.fillStyle = dark;
      ctx.fillRect(-7, -12, 14, 26);
      ctx.fillRect(-10, -16, 20, 5);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -16, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ruins': {
      ctx.fillStyle = dark;
      ctx.fillRect(-16, -2, 8, 14);
      ctx.fillRect(-4, -8, 10, 20);
      ctx.fillRect(9, 2, 7, 10);
      ctx.fillStyle = hexWithAlpha(light, 0.45);
      ctx.fillRect(-1, -3, 4, 6);
      break;
    }
    case 'crater': {
      const glow = 0.45 + 0.25 * Math.sin(timeSec * 3.2);
      ctx.fillStyle = `rgba(249, 115, 22, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, -2, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-22, 12);
      ctx.lineTo(-14, -4);
      ctx.lineTo(0, 1);
      ctx.lineTo(14, -4);
      ctx.lineTo(22, 12);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bridge': {
      // Narrow iconic snow/rock alpine bridge arch (Puente de Mahoma style)
      ctx.strokeStyle = light;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.quadraticCurveTo(0, -9, 22, 6);
      ctx.stroke();
      ctx.strokeStyle = hexWithAlpha(dark, 0.7);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-22, 9);
      ctx.quadraticCurveTo(0, -5, 22, 9);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/**
 * Renders recognizable stylized landmarks along the mountain wall & flanks
 * with subtle vintage alpine elevation labels.
 */
export function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  cameraY: number,
  viewHeight: number,
  worldToScreenY: (worldY: number) => number,
  timeSec: number,
  showLabels = true
): void {
  void cameraY;
  const { landmarks, summitY, baseElevationM, summitElevationM } = mountain;

  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const sy = worldToScreenY(lm.y);
    if (sy < -120 || sy > viewHeight + 120) continue;

    const anchorX =
      lm.side === 'left' ? 32 : lm.side === 'right' ? WORLD_WIDTH - 32 : WORLD_WIDTH * 0.5;
    const elevM = worldYToElevationM(lm.y, summitY, baseElevationM, summitElevationM);

    ctx.save();
    ctx.globalAlpha = lm.side === 'center' ? 0.52 : 0.88;
    drawLandmarkIcon(ctx, lm.kind, anchorX, sy, mountain, timeSec);
    ctx.restore();

    if (!showLabels || sy < 94 || sy > viewHeight - 36) continue;

    // Compact dark translucent pill tucked cleanly along outer left/right cliff margin
    // (capped in width so it never intrudes into the center climbing corridor or overlaps holds/climber)
    ctx.save();
    ctx.font = '600 9px "Inter", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const hasElevInName = /\d\s*m\)/i.test(lm.name);
    const fullLabel = hasElevInName
      ? lm.name
      : `${lm.name} · ${elevM.toLocaleString('es-ES')} m`;
    const padX = 6.5;
    const pillH = 16;
    const maxPillW = 132;
    let labelText = fullLabel;
    while (labelText.length > 6 && ctx.measureText(labelText).width + padX * 2 > maxPillW) {
      labelText = `${labelText.slice(0, -2).trimEnd()}…`;
    }
    const measuredW = ctx.measureText(labelText).width;
    const pillW = Math.min(maxPillW, Math.ceil(measuredW + padX * 2));

    const alignLeft = lm.side === 'left' || (lm.side === 'center' && i % 2 === 0);
    const pillX = alignLeft ? 8 : WORLD_WIDTH - 8 - pillW;
    const pillY = (lm.side === 'center' ? sy : sy + 20) - pillH * 0.5;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, pillH * 0.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.textAlign = alignLeft ? 'left' : 'right';
    const textX = alignLeft ? pillX + padX : pillX + pillW - padX;
    ctx.fillText(labelText, textX, pillY + pillH * 0.5 + 0.5, pillW - padX * 2);
    ctx.restore();
  }
}

function drawSoaringBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'bird' | 'eagle' | 'raven',
  dir: number,
  timeSec: number,
  phase: number
): void {
  const span = kind === 'eagle' ? 21 : kind === 'raven' ? 14 : 11;
  const flapFreq = kind === 'eagle' ? 2.4 : kind === 'raven' ? 4.8 : 6.6;
  const flap = Math.sin(timeSec * flapFreq + phase);
  const glideAmp = kind === 'eagle' ? 4.8 : 4.2;
  const wingTipY = -2.5 + flap * glideAmp;
  const bankTilt = Math.sin(timeSec * 1.1 + phase) * 0.14;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(bankTilt);

  const primaryColor = kind === 'raven' ? '#090D16' : kind === 'eagle' ? '#291D14' : '#334155';
  const covertsColor = kind === 'raven' ? '#1E293B' : kind === 'eagle' ? '#5C4028' : '#64748B';

  // Soft distant banking shadow silhouette beneath wings
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 7, span * 0.65, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wedge/fan tail feathers
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.moveTo(-2, 0.5);
  ctx.lineTo(-span * 0.44, 3.6);
  ctx.lineTo(-span * 0.34, 0.2);
  ctx.lineTo(-span * 0.44, -2.0);
  ctx.closePath();
  ctx.fill();

  // Sculpted tapered wings with feathered trailing edge
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.moveTo(-span, wingTipY);
  ctx.quadraticCurveTo(-span * 0.55, -6.5 + flap * 1.8, -1, -1.2);
  ctx.lineTo(3, -1.0);
  ctx.quadraticCurveTo(span * 0.52, -6.2 + flap * 1.6, span, wingTipY);
  ctx.quadraticCurveTo(span * 0.48, -0.4 + flap * 1.4, 2, 1.8);
  ctx.lineTo(-2, 1.8);
  ctx.quadraticCurveTo(-span * 0.48, -0.4 + flap * 1.4, -span, wingTipY);
  ctx.closePath();
  ctx.fill();

  // Sunlit wing covert highlight band
  ctx.strokeStyle = covertsColor;
  ctx.lineWidth = kind === 'eagle' ? 1.8 : 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-span * 0.8, wingTipY * 0.72 - 1.2);
  ctx.quadraticCurveTo(-span * 0.4, -4.6 + flap * 1.4, 0, -0.4);
  ctx.quadraticCurveTo(span * 0.4, -4.6 + flap * 1.4, span * 0.8, wingTipY * 0.72 - 1.2);
  ctx.stroke();

  // Slotted primary wingtip feathers on eagles & ravens
  if (kind === 'eagle' || kind === 'raven') {
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.0;
    for (let f = 0; f < 3; f++) {
      const fy = wingTipY + (f - 1) * 1.3;
      ctx.beginPath();
      ctx.moveTo(span * 0.88, fy);
      ctx.lineTo(span + 2.8 - f * 0.6, fy - 0.8 + f * 0.8);
      ctx.moveTo(-span * 0.88, fy);
      ctx.lineTo(-span - 2.8 + f * 0.6, fy - 0.8 + f * 0.8);
      ctx.stroke();
    }
  }

  // Head & beak silhouette
  ctx.fillStyle = kind === 'eagle' ? '#D97706' : primaryColor;
  ctx.beginPath();
  ctx.ellipse(4.2, 0.2, kind === 'eagle' ? 2.5 : 1.8, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beak (bright yellow on alpine chough/raven, hooked gold on eagle)
  ctx.fillStyle = kind === 'raven' ? '#FACC15' : '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(6.0, -0.3);
  ctx.lineTo(8.3, 0.4);
  ctx.lineTo(6.0, 1.1);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawPerchedFauna(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: MountainFauna['iconKind'],
  facing: number,
  timeSec: number,
  phase: number
): void {
  const headNod = Math.sin(timeSec * 1.9 + phase) * 1.1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Natural sculpted rock perch jutting from cliff edge
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 7.2, 13.5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-13, 5.5);
  ctx.lineTo(-9, 3.8);
  ctx.lineTo(9, 4.2);
  ctx.lineTo(13, 6.2);
  ctx.lineTo(8, 8.8);
  ctx.lineTo(-10, 8.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  switch (kind) {
    case 'ibex':
    case 'chamois':
    case 'deer': {
      const coatMain = kind === 'ibex' ? '#574C43' : kind === 'chamois' ? '#6B523E' : '#7C4A2D';
      const coatLight = kind === 'ibex' ? '#8A7B6D' : kind === 'chamois' ? '#A08064' : '#B0744C';
      const legDark = '#1E293B';

      // Four slender agile legs with hooves on perch
      ctx.strokeStyle = legDark;
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.8, 0.5);
      ctx.lineTo(-6.4, 5.2);
      ctx.moveTo(-3.4, 0.8);
      ctx.lineTo(-3.8, 5.2);
      ctx.moveTo(3.2, 0.6);
      ctx.lineTo(3.0, 5.2);
      ctx.moveTo(5.2, 0.5);
      ctx.lineTo(5.8, 5.2);
      ctx.stroke();

      // Muscular torso with sunlit dorsal back & pale belly
      ctx.fillStyle = coatMain;
      ctx.beginPath();
      ctx.ellipse(-0.5, -1.6, 7.6, 3.6, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coatLight;
      ctx.beginPath();
      ctx.ellipse(-0.8, -2.6, 6.2, 1.8, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Short tail
      ctx.strokeStyle = legDark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7.6, -2.2);
      ctx.lineTo(-9.2, -0.6);
      ctx.stroke();

      // Arched neck & sculpted head
      const hy = -9.8 + headNod * 0.45;
      ctx.fillStyle = coatMain;
      ctx.beginPath();
      ctx.moveTo(2.4, -2.8);
      ctx.lineTo(5.2, hy + 1.5);
      ctx.lineTo(7.4, hy + 2.2);
      ctx.lineTo(6.2, -0.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(7.2, hy, 3.5, 2.2, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Chamois iconic pale cheek mask / ibex beard
      if (kind === 'chamois') {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.ellipse(7.6, hy + 0.4, 2.1, 1.1, 0.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'ibex') {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.moveTo(8.5, hy + 1.6);
        ctx.lineTo(9.4, hy + 4.1);
        ctx.lineTo(7.6, hy + 2.2);
        ctx.closePath();
        ctx.fill();
      }

      // Signature sweeping ridged horns (ibex scimitar, chamois hook, deer branched antlers)
      ctx.strokeStyle = kind === 'ibex' ? '#CBD5E1' : kind === 'deer' ? '#D6B892' : '#1E293B';
      ctx.lineWidth = kind === 'ibex' ? 1.85 : 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (kind === 'ibex') {
        ctx.moveTo(5.6, hy - 1.5);
        ctx.quadraticCurveTo(0.2, hy - 8.6, -5.8, hy - 0.8);
      } else if (kind === 'deer') {
        ctx.moveTo(5.8, hy - 1.5);
        ctx.lineTo(3.8, hy - 7.2);
        ctx.moveTo(4.7, hy - 4.4);
        ctx.lineTo(7.2, hy - 6.0);
        ctx.moveTo(4.3, hy - 5.8);
        ctx.lineTo(2.0, hy - 7.8);
      } else {
        ctx.moveTo(5.8, hy - 1.4);
        ctx.lineTo(5.2, hy - 5.8);
        ctx.quadraticCurveTo(4.6, hy - 7.2, 3.0, hy - 5.4);
      }
      ctx.stroke();
      break;
    }
    case 'marmot': {
      // Standing alert alpine marmot with round ears, paws & bushy tail
      const alertBob = Math.max(0, Math.sin(timeSec * 2.2 + phase)) * 1.9;
      ctx.fillStyle = '#78350F';
      // Bushy tail resting on ledge
      ctx.beginPath();
      ctx.ellipse(-4.8, 3.2, 4.2, 1.8, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Plump body
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.ellipse(0, 0.2 - alertBob, 4.8, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cream chest fur
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.ellipse(1.6, 1.0 - alertBob, 2.3, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head, dark cap & tiny ear
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(1.1, -6.2 - alertBob, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-1.2, -8.5 - alertBob, 1.2, 0, Math.PI * 2);
      ctx.fill();
      // Eye glint
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(2.6, -6.5 - alertBob, 0.75, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fox': {
      // Alpine red fox with pointed ears, slender dark legs & white-tipped brush tail
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4.5, 1);
      ctx.lineTo(-5.0, 5.0);
      ctx.moveTo(3.5, 1);
      ctx.lineTo(4.0, 5.0);
      ctx.stroke();

      // Bushy tail with white tip
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-5.5, -0.5);
      ctx.quadraticCurveTo(-11.5, -3.5 + headNod, -14.2, 1.2);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(-14.2, 1.4, 2.4, 1.6, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Sleek russet body & white chest
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.ellipse(0, -1.2, 6.4, 3.0, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.ellipse(4.4, -0.6, 2.4, 1.8, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Pointed fox head & ears
      const fy = -5.4 + headNod * 0.4;
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(3.5, fy + 1.5);
      ctx.lineTo(6.2, fy - 2.2);
      ctx.lineTo(10.6, fy + 0.5);
      ctx.lineTo(6.2, fy + 2.2);
      ctx.closePath();
      ctx.fill();
      // Pointed ears
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.moveTo(4.8, fy - 1.5);
      ctx.lineTo(4.2, fy - 4.8);
      ctx.lineTo(6.4, fy - 2.0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'lizard': {
      const wiggle = Math.sin(timeSec * 5 + phase) * 2.2;
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, 3.2 + wiggle * 0.45);
      ctx.quadraticCurveTo(-4.5, 0.6, 1.5, 2.0);
      ctx.lineTo(6.8, 0.8);
      ctx.stroke();

      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6, 1.8);
      ctx.lineTo(5.8, 0.8);
      ctx.stroke();

      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(7.6, 0.8, 2.5, 1.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ptarmigan': {
      // High-altitude snow ptarmigan with winter white plumage, black tail & crimson eye-comb
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(-5, 1);
      ctx.lineTo(-9.2, 2.6);
      ctx.lineTo(-5.8, 3.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(0, 1.0, 5.8, 3.8, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.ellipse(-0.6, 1.6, 4.2, 2.1, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(4.8, -2.3 + headNod * 0.3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(4.3, -4.8 + headNod * 0.3, 2.2, 1.2);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(7.1, -2.5 + headNod * 0.3);
      ctx.lineTo(8.8, -1.9 + headNod * 0.3);
      ctx.lineTo(7.0, -1.4 + headNod * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }

  ctx.restore();
}

/**
 * Renders animated local European alpine fauna in their authentic altitude ranges.
 */
export function drawFauna(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  cameraY: number,
  viewHeight: number,
  worldToScreenY: (worldY: number) => number,
  timeSec: number
): void {
  const { fauna } = mountain;

  for (let i = 0; i < fauna.length; i++) {
    const f = fauna[i];
    const seed = hashString(`${mountain.id}:${f.id}`);
    const midY = lerp(f.yRange[0], f.yRange[1], 0.35 + seed * 0.3);
    const sy = worldToScreenY(midY);
    if (sy < -100 || sy > viewHeight + 100) continue;

    const isFlying = f.iconKind === 'bird' || f.iconKind === 'eagle' || f.iconKind === 'raven';
    if (isFlying) {
      const cycle = ((timeSec * (0.045 + seed * 0.03) + seed) % 1);
      const dir = i % 2 === 0 ? 1 : -1;
      const fx = dir > 0
        ? lerp(-30, WORLD_WIDTH + 30, cycle)
        : lerp(WORLD_WIDTH + 30, -30, cycle);
      const fy = sy + Math.sin(timeSec * 1.4 + seed * 6) * 18;
      drawSoaringBird(ctx, fx, fy, f.iconKind as 'bird' | 'eagle' | 'raven', dir, timeSec, seed * 10);
    } else {
      const onLeft = seed < 0.5;
      const px = onLeft ? 28 + seed * 14 : WORLD_WIDTH - 28 - (1 - seed) * 14;
      const facing = onLeft ? 1 : -1;
      drawPerchedFauna(ctx, px, sy, f.iconKind, facing, timeSec, seed * 12);
    }
  }
}

function drawHoldSpecialVisuals(
  ctx: CanvasRenderingContext2D,
  hold: Hold,
  runtime: HoldRuntimeState | undefined,
  sx: number,
  sy: number,
  r: number,
  timeSec: number
): void {
  const special = hold.special ?? 'none';

  switch (special) {
    case 'thermal_vent': {
      ctx.save();
      // Subtle sulfur-rimmed fumarole glow around rock vent
      const glow = ctx.createRadialGradient(sx, sy + r * 0.25, 2, sx, sy + r * 0.25, r * 1.15);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
      glow.addColorStop(0.6, 'rgba(249, 115, 22, 0.12)');
      glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy + r * 0.25, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const phase = (timeSec * 1.2 + i * 0.25) % 1;
        const wx = sx + (i - 1.5) * (r * 0.36) + Math.sin(timeSec * 3.8 + i * 2) * 3.2;
        const wy = sy + r * 0.65 - phase * (r * 2.4);
        ctx.strokeStyle = `rgba(253, 224, 71, ${((1 - phase) * 0.56).toFixed(2)})`;
        ctx.lineWidth = 1.6 + (1 - phase) * 0.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wx, wy + 7);
        ctx.quadraticCurveTo(wx + 4, wy, wx, wy - 7);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'iron_peg': {
      // Forged Via Ferrata U-rung steel staple anchored into rock with cast shadow
      ctx.save();
      const span = r * 0.72;
      // Cast shadow on wall below rung
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - span + 1.5, sy + 2.5);
      ctx.lineTo(sx + span + 1.5, sy + 2.5);
      ctx.stroke();

      // Anchor bolt sockets embedded in rock
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(sx + side * span, sy - 2, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.arc(sx + side * span - 0.5, sy - 2.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Forged steel bar body
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(sx - span, sy - 2);
      ctx.lineTo(sx + span, sy - 2);
      ctx.stroke();

      const steelGrad = ctx.createLinearGradient(sx, sy - 4.5, sx, sy + 0.5);
      steelGrad.addColorStop(0, '#F8FAFC');
      steelGrad.addColorStop(0.5, '#CBD5E1');
      steelGrad.addColorStop(1, '#475569');
      ctx.strokeStyle = steelGrad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx - span, sy - 2);
      ctx.lineTo(sx + span, sy - 2);
      ctx.stroke();

      // Grip knurling notches + specular glint
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(sx + k * 3.5, sy - 3.4);
        ctx.lineTo(sx + k * 3.5, sy - 0.6);
        ctx.stroke();
      }

      const glint = 0.5 + 0.5 * Math.sin(timeSec * 5 + hold.y);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.5 + glint * 0.48).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx + r * 0.25, sy - 2.8, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'chimney_wall': {
      // Sculpted vertical rock dihedral cheeks flanking the chimney hold
      ctx.save();
      for (const side of [-1, 1]) {
        const gx = sx + side * (r + 7);
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.45)';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx + side * 1.2, sy - r * 0.78);
        ctx.lineTo(gx + side * 1.2, sy + r * 0.78);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(gx, sy - r * 0.75);
        ctx.lineTo(gx, sy + r * 0.75);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'oxygen_pocket': {
      // Crisp high-altitude breathable air shimmer rings
      ctx.save();
      const pulse = (timeSec * 0.9 + hold.x * 0.01) % 1;
      ctx.strokeStyle = `rgba(125, 211, 252, ${((1 - pulse) * 0.68).toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.9 + pulse * 0.72), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'volcanic_crust': {
      // Molten volcanic magma hairline veins glowing through dark basalt underside
      ctx.save();
      const glow = 0.58 + 0.42 * Math.sin(timeSec * 4.8 + hold.y * 0.04);
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(220, 38, 38, ${(glow * 0.48).toFixed(2)})`;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.56, sy + r * 0.22);
      ctx.lineTo(sx - r * 0.08, sy + r * 0.46);
      ctx.lineTo(sx + r * 0.48, sy + r * 0.16);
      ctx.stroke();

      ctx.strokeStyle = `rgba(251, 146, 60, ${glow.toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = `rgba(254, 240, 138, ${(glow * 0.85).toFixed(2)})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'wet_rock':
    case 'sun_frost': {
      const wetness = runtime?.wetness ?? (special === 'wet_rock' ? 0.6 : 0.35);
      if (wetness > 0.15) {
        ctx.save();
        // Glossy wet specular sheen along upper rock shoulder
        ctx.strokeStyle = `rgba(224, 242, 254, ${(0.32 + wetness * 0.52).toFixed(2)})`;
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(sx, sy - 2, r * 0.72, Math.PI * 1.15, Math.PI * 1.82);
        ctx.stroke();
        // Teardrop water bead sliding & dripping from lower lip
        const dropT = (timeSec * 1.65 + hold.x * 0.03) % 1;
        const dy = sy + r * 0.52 + dropT * dropT * 20;
        ctx.fillStyle = `rgba(186, 230, 253, ${((1 - dropT) * wetness * 0.92).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(sx + r * 0.25, dy - 3.2);
        ctx.quadraticCurveTo(sx + r * 0.25 + 2.1, dy, sx + r * 0.25, dy + 2.2);
        ctx.quadraticCurveTo(sx + r * 0.25 - 2.1, dy, sx + r * 0.25, dy - 3.2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'overhang': {
      // Pronounced undercut shadow roof with chiseled lip
      ctx.save();
      const grad = ctx.createLinearGradient(sx, sy + r * 0.18, sx, sy + r * 0.95);
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.66)');
      grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sx, sy + r * 0.52, r * 0.96, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'cornice': {
      // Sculpted wind-carved overhanging snow crest with cool blue shadow fold
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.85, sy - r * 0.1);
      ctx.quadraticCurveTo(sx, sy - r * 0.35, sx + r * 0.92, sy - r * 0.06);
      ctx.lineTo(sx + r * 0.65, sy + r * 0.14);
      ctx.lineTo(sx - r * 0.72, sy + r * 0.1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.92, sy - r * 0.24);
      ctx.quadraticCurveTo(sx - r * 0.1, sy - r * 0.76, sx + r * 0.98, sy - r * 0.18);
      ctx.lineTo(sx + r * 0.66, sy + r * 0.03);
      ctx.quadraticCurveTo(sx, sy - r * 0.16, sx - r * 0.72, sy + r * 0.01);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }
    default:
      break;
  }
}

function drawSummitBeacon(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  flagColors: [string, string, string],
  timeSec: number
): void {
  ctx.save();

  // Golden summit halo
  const pulse = 1 + Math.sin(timeSec * 3.8) * 0.12;
  const grad = ctx.createRadialGradient(sx, sy - 6, 4, sx, sy - 6, r * 2.15 * pulse);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.44)');
  grad.addColorStop(0.6, 'rgba(251, 191, 36, 0.14)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy - 6, r * 2.15 * pulse, 0, Math.PI * 2);
  ctx.fill();

  const poleX = sx + r * 0.34;
  const poleBaseY = sy - r * 0.2;
  const poleTopY = poleBaseY - 40;

  // Small summit stone cairn anchoring the flagpole base
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(poleX, poleBaseY + 1, 7.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.ellipse(poleX - 1.2, poleBaseY - 2.2, 4.8, 2.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flagpole with metallic highlight
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(poleX, poleBaseY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(poleX, poleBaseY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  // Waving 3-stripe alpine pennant flag with subtle cloth fold shading
  const wave1 = Math.sin(timeSec * 7.2) * 3.5;
  const wave2 = Math.sin(timeSec * 7.2 - 1.3) * 5.0;
  const flagW = 29;
  const stripeH = 5.5;

  for (let s = 0; s < 3; s++) {
    const y0 = poleTopY + 1 + s * stripeH;
    const y1 = y0 + stripeH + 0.4;
    ctx.fillStyle = flagColors[s];
    ctx.beginPath();
    ctx.moveTo(poleX, y0);
    ctx.quadraticCurveTo(poleX + flagW * 0.5, y0 + wave1, poleX + flagW, y0 + wave2);
    ctx.lineTo(poleX + flagW, y1 + wave2);
    ctx.quadraticCurveTo(poleX + flagW * 0.5, y1 + wave1, poleX, y1);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle vertical cloth ripple shading over the flag
  const foldGrad = ctx.createLinearGradient(poleX, poleTopY, poleX + flagW, poleTopY);
  foldGrad.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
  foldGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.16)');
  foldGrad.addColorStop(0.68, 'rgba(15, 23, 42, 0.18)');
  foldGrad.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
  ctx.fillStyle = foldGrad;
  ctx.beginPath();
  ctx.moveTo(poleX, poleTopY + 1);
  ctx.quadraticCurveTo(poleX + flagW * 0.5, poleTopY + 1 + wave1, poleX + flagW, poleTopY + 1 + wave2);
  ctx.lineTo(poleX + flagW, poleTopY + 1 + stripeH * 3 + wave2);
  ctx.quadraticCurveTo(poleX + flagW * 0.5, poleTopY + 1 + stripeH * 3 + wave1, poleX, poleTopY + 1 + stripeH * 3);
  ctx.closePath();
  ctx.fill();

  // Golden finial sphere on pole top
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(poleX, poleTopY, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCollectibleEmblem(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  timeSec: number
): void {
  const cx = sx + r + 10;
  const cy = sy - r * 0.55 + Math.sin(timeSec * 4.2) * 3.5;
  const spin = Math.cos(timeSec * 3.1);

  ctx.save();
  ctx.translate(cx, cy);

  // Soft gold shimmer
  const shimmer = ctx.createRadialGradient(0, 0, 1, 0, 0, 13);
  shimmer.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
  shimmer.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = shimmer;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(Math.max(0.28, Math.abs(spin)), 1);
  ctx.fillStyle = '#FBBF24';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? 7.2 : 3.2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Renders a single climbable hold with unmistakable <0.2s readability across all
 * 5 hold types (`solid`, `loose`, `ice`, `ledge`, `crack`), realistic 3D lighting,
 * directional wall cast shadow, mineral variation, chalk patina, special cues,
 * summit beacon, hidden collectible emblem, and airborne approach timing ring.
 */
export function drawHold(
  ctx: CanvasRenderingContext2D,
  hold: Hold,
  runtime: HoldRuntimeState | undefined,
  mountain: MountainDefinition,
  isCurrent: boolean,
  isNextRecommended: boolean,
  approachFactor: number,
  timeSec: number,
  worldToScreenY: (worldY: number) => number
): void {
  const sx = hold.x;
  const sy = worldToScreenY(hold.y);
  const r = hold.radius;
  const { palette } = mountain;
  const isSummitHold =
    mountain.holds.length > 0 && mountain.holds[mountain.holds.length - 1].id === hold.id;
  const hSeed = hashString(`${mountain.id}:${hold.id}`);
  const hSeed2 = hashString(`${mountain.id}:${hold.id}:v2`);

  // Broken loose hold scar (chiseled pale rock socket + subtle respawn dashed ring)
  if (runtime?.broken) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, r * 0.72, r * 0.42, (hSeed - 0.5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.78, r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // Mist-veiled hold fade (reveals cleanly when close, current, or pulsed)
  let baseAlpha = 1;
  if (hold.special === 'mist_veiled' && !isCurrent) {
    const reveal = Math.max(
      approachFactor * 1.15,
      runtime?.highlightPulse ?? 0,
      runtime?.visited ? 0.85 : 0
    );
    baseAlpha = clamp(0.24 + reveal * 0.76, 0.24, 1);
  }

  // Loose hold crumble tremor offset
  const crumble = runtime?.crumbleProgress ?? 0;
  const shakeX =
    hold.type === 'loose' && crumble > 0.02
      ? Math.sin(timeSec * (44 + crumble * 38)) * (1.2 + crumble * 4.2)
      : 0;
  const shakeY =
    hold.type === 'loose' && crumble > 0.02
      ? Math.cos(timeSec * (51 + crumble * 32)) * (0.6 + crumble * 2.2)
      : 0;

  const hx = sx + shakeX;
  const hy = sy + shakeY;

  ctx.save();
  ctx.globalAlpha = baseAlpha;

  // Directional soft cast shadow + tight contact ambient occlusion directly on the cliff behind the hold
  const shadowRx = hold.type === 'ledge' ? r * 1.38 : hold.type === 'crack' ? r * 0.86 : r * 1.06;
  const shadowRy = hold.type === 'ledge' ? r * 0.54 : hold.type === 'crack' ? r * 0.96 : r * 0.58;
  const shadowGrad = ctx.createRadialGradient(
    hx + 3.5,
    hy + r * 0.42,
    r * 0.15,
    hx + 3.5,
    hy + r * 0.42,
    shadowRx * 1.18
  );
  shadowGrad.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
  shadowGrad.addColorStop(0.62, 'rgba(2, 6, 23, 0.28)');
  shadowGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(hx + 3.5, hy + r * 0.42, shadowRx * 1.18, shadowRy * 1.18, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Optional soft breathing guide ring on next recommended hold
  if (isNextRecommended && !isCurrent && approachFactor <= 0.01) {
    const breath = 0.2 + 0.16 * Math.sin(timeSec * 3.4);
    ctx.strokeStyle = `rgba(248, 250, 252, ${breath.toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(hx, hy, r + 6 + Math.sin(timeSec * 3.4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Render the 5 unmistakable sculpted hold types
  switch (hold.type) {
    case 'solid': {
      const isBolo = hold.special === 'bolo';
      // Harmonize cool alpine slate slightly with local rock while preserving instant contrast
      const stoneLight = blendHex('#CBD5E1', palette.rockHighlight, 0.2);
      const stoneMid = blendHex('#64748B', palette.rockBase, 0.2);
      const stoneDark = blendHex('#283548', palette.rockShadow, 0.25);

      if (isBolo) {
        // Montserrat weathered conglomerate dome cobble embedded in rock socket
        ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
        ctx.beginPath();
        ctx.arc(hx + 1.5, hy + 2.2, r * 0.92, 0, Math.PI * 2);
        ctx.fill();

        const domeGrad = ctx.createRadialGradient(
          hx - r * 0.34,
          hy - r * 0.36,
          r * 0.08,
          hx + r * 0.1,
          hy + r * 0.1,
          r * 0.98
        );
        domeGrad.addColorStop(0, blendHex('#E2E8F0', palette.rockHighlight, 0.2));
        domeGrad.addColorStop(0.45, stoneMid);
        domeGrad.addColorStop(0.85, stoneDark);
        domeGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = domeGrad;
        ctx.strokeStyle = '#0B1324';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hx, hy, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mineral cobble speckles
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.beginPath();
        ctx.arc(hx - r * 0.35, hy + r * 0.2, 1.8, 0, Math.PI * 2);
        ctx.arc(hx + r * 0.32, hy + r * 0.12, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sculpted 3D-faceted alpine rock jug/crimp with unique deterministic asymmetry
        const skew = (hSeed - 0.5) * 0.18;
        const j1 = (hSeed2 - 0.5) * 0.12;
        const p0x = hx - r * (0.98 + j1 * 0.4);
        const p0y = hy + r * (0.14 + skew * 0.5);
        const p1x = hx - r * (0.68 - skew * 0.5);
        const p1y = hy - r * (0.56 + j1 * 0.3);
        const p2x = hx + r * (0.14 + skew);
        const p2y = hy - r * (0.66 - j1 * 0.3);
        const p3x = hx + r * (0.94 - j1 * 0.3);
        const p3y = hy - r * (0.34 - skew * 0.4);
        const p4x = hx + r * (0.82 + j1 * 0.25);
        const p4y = hy + r * (0.42 + skew * 0.3);
        const p5x = hx - r * (0.24 - skew * 0.4);
        const p5y = hy + r * (0.58 - j1 * 0.25);

        const bodyGrad = ctx.createLinearGradient(hx - r * 0.6, hy - r * 0.6, hx + r * 0.7, hy + r * 0.6);
        bodyGrad.addColorStop(0, stoneMid);
        bodyGrad.addColorStop(0.55, blendHex(stoneMid, stoneDark, 0.52));
        bodyGrad.addColorStop(1, stoneDark);

        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#0B1324';
        ctx.lineWidth = 1.9;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.lineTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.lineTo(p3x, p3y);
        ctx.lineTo(p4x, p4y);
        ctx.lineTo(p5x, p5y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sunlit top shelf plane (catches upper-left alpine sun)
        const topGrad = ctx.createLinearGradient(p1x, p2y, p3x, hy);
        topGrad.addColorStop(0, stoneLight);
        topGrad.addColorStop(0.65, blendHex(stoneLight, stoneMid, 0.45));
        topGrad.addColorStop(1, stoneMid);
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.moveTo(p1x + 1, p1y + 1);
        ctx.lineTo(p2x, p2y + 1);
        ctx.lineTo(p3x - 1, p3y + 1);
        ctx.lineTo(hx + r * 0.32, hy - r * 0.06);
        ctx.lineTo(hx - r * 0.64, hy - r * 0.09);
        ctx.closePath();
        ctx.fill();

        // Deep shadowed lower undercut plane
        ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
        ctx.beginPath();
        ctx.moveTo(p0x + 2, p0y);
        ctx.lineTo(hx - r * 0.55, hy + r * 0.08);
        ctx.lineTo(hx + r * 0.35, hy + r * 0.05);
        ctx.lineTo(p4x - 1, p4y - 1);
        ctx.lineTo(p5x, p5y - 1);
        ctx.closePath();
        ctx.fill();

        // Crisp sunlit upper edge catchlight
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.44)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p1x + 1.5, p1y + 1.5);
        ctx.lineTo(p2x, p2y + 1.5);
        ctx.lineTo(p3x - 2, p3y + 1.5);
        ctx.stroke();

        // Subtle rock micro-fracture & mineral flecks
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(hx - r * 0.15, hy - r * 0.08);
        ctx.lineTo(hx + r * 0.04, hy + r * 0.24);
        ctx.stroke();
      }

      // Authentic climber chalk patina: soft dust smear + finger-pad marks along top grip edge
      const chalkBoost = runtime?.visited ? 0.92 : 0.72;
      ctx.fillStyle = `rgba(248, 250, 252, ${(chalkBoost * 0.34).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(hx + r * 0.02, hy - r * 0.3, r * 0.58, r * 0.18, -0.06, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${chalkBoost.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(hx - r * 0.2, hy - r * 0.34, r * 0.24, r * 0.095, -0.12, 0, Math.PI * 2);
      ctx.ellipse(hx + r * 0.24, hy - r * 0.28, r * 0.2, r * 0.085, 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'loose': {
      // Fractured warm ochre / amber sandstone block with unmistakable detached fault cracks
      const heat = clamp(crumble, 0, 1);
      const looseTop = blendHex('#F59E0B', '#FB923C', heat * 0.65);
      const looseMid = blendHex('#B45309', '#DC2626', heat * 0.58);
      const looseDark = blendHex('#78350F', '#7F1D1D', heat * 0.55);

      const looseGrad = ctx.createLinearGradient(hx - r, hy - r * 0.6, hx + r, hy + r * 0.6);
      looseGrad.addColorStop(0, looseMid);
      looseGrad.addColorStop(1, looseDark);

      ctx.fillStyle = looseGrad;
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 2.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.94, hy + r * 0.18);
      ctx.lineTo(hx - r * 0.72, hy - r * 0.54);
      ctx.lineTo(hx - r * 0.05, hy - r * 0.42);
      ctx.lineTo(hx + r * 0.32, hy - r * 0.62);
      ctx.lineTo(hx + r * 0.92, hy - r * 0.22);
      ctx.lineTo(hx + r * 0.68, hy + r * 0.52);
      ctx.lineTo(hx - r * 0.35, hy + r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit ochre sandstone top bevel + sedimentary flake line
      ctx.fillStyle = looseTop;
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.68, hy - r * 0.48);
      ctx.lineTo(hx - r * 0.05, hy - r * 0.38);
      ctx.lineTo(hx + r * 0.32, hy - r * 0.56);
      ctx.lineTo(hx + r * 0.84, hy - r * 0.22);
      ctx.lineTo(hx + r * 0.2, hy - r * 0.05);
      ctx.lineTo(hx - r * 0.58, hy - r * 0.12);
      ctx.closePath();
      ctx.fill();

      // Shadowed bottom-right fractured slab
      ctx.fillStyle = 'rgba(28, 25, 23, 0.35)';
      ctx.beginPath();
      ctx.moveTo(hx + r * 0.06, hy - r * 0.02);
      ctx.lineTo(hx + r * 0.86, hy - r * 0.18);
      ctx.lineTo(hx + r * 0.64, hy + r * 0.48);
      ctx.lineTo(hx - r * 0.2, hy + r * 0.46);
      ctx.closePath();
      ctx.fill();

      // Deep jagged widening fault cracks with bright stressed fracture lip
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.12 + 1.2, hy - r * 0.44);
      ctx.lineTo(hx + r * 0.06 + 1.2, hy - r * 0.02);
      ctx.lineTo(hx - r * 0.2 + 1.2, hy + r * 0.42);
      ctx.stroke();

      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.9 + heat * 2.5;
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.12, hy - r * 0.44);
      ctx.lineTo(hx + r * 0.06, hy - r * 0.02);
      ctx.lineTo(hx - r * 0.2, hy + r * 0.42);
      ctx.moveTo(hx + r * 0.06, hy - r * 0.02);
      ctx.lineTo(hx + r * 0.54, hy + r * 0.2);
      ctx.moveTo(hx - r * 0.48, hy + r * 0.08);
      ctx.lineTo(hx - r * 0.08, hy + r * 0.16);
      ctx.stroke();

      // Tiny loose grit flecks hanging beneath the cracked underside
      ctx.fillStyle = '#D97706';
      ctx.fillRect(hx - r * 0.38, hy + r * 0.62, 2.2, 2.0);
      ctx.fillRect(hx + r * 0.24, hy + r * 0.58, 1.8, 1.8);

      // Urgent progress ring when actively crumbling
      if (heat > 0.05) {
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(hx, hy, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - heat));
        ctx.stroke();
      }
      break;
    }

    case 'ice': {
      // Translucent crystalline glacial blue-white ice bulge with internal fractures & icicle fangs
      const iceGrad = ctx.createLinearGradient(hx - r * 0.8, hy - r * 0.7, hx + r * 0.8, hy + r * 0.8);
      iceGrad.addColorStop(0, '#F0F9FF');
      iceGrad.addColorStop(0.32, '#BAE6FD');
      iceGrad.addColorStop(0.68, '#38BDF8');
      iceGrad.addColorStop(1, '#0369A1');

      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.94, hy - r * 0.1);
      ctx.lineTo(hx - r * 0.52, hy - r * 0.62);
      ctx.lineTo(hx + r * 0.48, hy - r * 0.6);
      ctx.lineTo(hx + r * 0.95, hy - r * 0.08);
      // Tapered crystalline icicle fangs
      ctx.lineTo(hx + r * 0.58, hy + r * 0.68);
      ctx.lineTo(hx + r * 0.24, hy + r * 0.26);
      ctx.lineTo(hx - r * 0.04, hy + r * 0.86);
      ctx.lineTo(hx - r * 0.34, hy + r * 0.28);
      ctx.lineTo(hx - r * 0.68, hy + r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Refracted deep-glacier inner core facet
      ctx.fillStyle = 'rgba(2, 132, 199, 0.34)';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.1, hy - r * 0.24);
      ctx.lineTo(hx + r * 0.82, hy - r * 0.1);
      ctx.lineTo(hx + r * 0.54, hy + r * 0.54);
      ctx.lineTo(hx - r * 0.04, hy + r * 0.74);
      ctx.closePath();
      ctx.fill();

      // Translucent white frosted top ridge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.52, hy - r * 0.58);
      ctx.lineTo(hx + r * 0.44, hy - r * 0.56);
      ctx.lineTo(hx + r * 0.22, hy - r * 0.22);
      ctx.lineTo(hx - r * 0.66, hy - r * 0.18);
      ctx.closePath();
      ctx.fill();

      // Internal crystalline refraction lines + animated specular sparkle
      const glint = 0.55 + 0.45 * Math.sin(timeSec * 4.4 + hold.y * 0.05);
      ctx.strokeStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.42, hy - r * 0.36);
      ctx.lineTo(hx + r * 0.12, hy - r * 0.38);
      ctx.moveTo(hx - r * 0.12, hy - r * 0.14);
      ctx.lineTo(hx + r * 0.34, hy - r * 0.12);
      // Icicle left-edge glints
      ctx.moveTo(hx - r * 0.08, hy + r * 0.22);
      ctx.lineTo(hx - r * 0.04, hy + r * 0.74);
      ctx.moveTo(hx + r * 0.48, hy + r * 0.14);
      ctx.lineTo(hx + r * 0.56, hy + r * 0.54);
      ctx.stroke();
      break;
    }

    case 'ledge': {
      // Wide layered natural alpine rock terrace with lush moss/lichen or sculpted snowdrift
      const w = r * 1.34;
      const h = r * 0.52;

      const restGlow = ctx.createRadialGradient(hx, hy - 2, 4, hx, hy, w * 1.18);
      restGlow.addColorStop(0, 'rgba(52, 211, 153, 0.26)');
      restGlow.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = restGlow;
      ctx.beginPath();
      ctx.ellipse(hx, hy, w * 1.18, r * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered chiseled rock terrace slab
      const slabGrad = ctx.createLinearGradient(hx - w, hy - h, hx + w, hy + h);
      slabGrad.addColorStop(0, blendHex('#64748B', palette.rockHighlight, 0.22));
      slabGrad.addColorStop(0.55, blendHex('#475569', palette.rockBase, 0.22));
      slabGrad.addColorStop(1, blendHex('#1E293B', palette.rockShadow, 0.3));

      ctx.fillStyle = slabGrad;
      ctx.strokeStyle = '#0B1324';
      ctx.lineWidth = 2.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - w, hy - h * 0.35);
      ctx.lineTo(hx + w, hy - h * 0.35);
      ctx.lineTo(hx + w * 0.9, hy + h * 0.52);
      ctx.lineTo(hx + w * 0.62, hy + h * 1.08);
      ctx.lineTo(hx - w * 0.15, hy + h * 0.92);
      ctx.lineTo(hx - w * 0.78, hy + h * 1.06);
      ctx.lineTo(hx - w * 0.92, hy + h * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horizontal sedimentary fracture step across underside
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx - w * 0.84, hy + h * 0.34);
      ctx.lineTo(hx + w * 0.12, hy + h * 0.22);
      ctx.lineTo(hx + w * 0.82, hy + h * 0.4);
      ctx.stroke();

      // Top cushion: sculpted snowdrift at high elevation OR textured alpine moss + grass tufts below
      const highAlt = hold.y > mountain.summitY * 0.62;
      if (highAlt) {
        // Cool snow shadow base
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.roundRect(hx - w * 0.96, hy - h * 0.68, w * 1.92, h * 0.6, 5);
        ctx.fill();

        // Sculpted sunlit snow pillow
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(hx - w * 0.95, hy - h * 0.32);
        ctx.quadraticCurveTo(hx - w * 0.35, hy - h * 0.95, hx + w * 0.18, hy - h * 0.76);
        ctx.quadraticCurveTo(hx + w * 0.68, hy - h * 0.9, hx + w * 0.95, hy - h * 0.34);
        ctx.lineTo(hx + w * 0.86, hy - h * 0.14);
        ctx.lineTo(hx - w * 0.86, hy - h * 0.14);
        ctx.closePath();
        ctx.fill();
      } else {
        // Lush alpine moss mat with subtle overhanging tufts & tiny wildflowers
        const mossGrad = ctx.createLinearGradient(hx, hy - h * 0.85, hx, hy - h * 0.05);
        mossGrad.addColorStop(0, '#4ADE80');
        mossGrad.addColorStop(0.65, '#10B981');
        mossGrad.addColorStop(1, '#047857');
        ctx.fillStyle = mossGrad;
        ctx.beginPath();
        ctx.roundRect(hx - w * 0.96, hy - h * 0.72, w * 1.92, h * 0.62, 5);
        ctx.fill();

        // Sunlit top grass highlight & tiny alpine blades
        ctx.fillStyle = '#A7F3D0';
        ctx.fillRect(hx - w * 0.74, hy - h * 0.64, w * 1.48, 2.0);
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx - w * 0.52, hy - h * 0.66);
        ctx.lineTo(hx - w * 0.58, hy - h * 1.05);
        ctx.moveTo(hx + w * 0.38, hy - h * 0.66);
        ctx.lineTo(hx + w * 0.44, hy - h * 1.02);
        ctx.stroke();

        // Tiny alpine edelweiss/saxifrage blossom specks
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(hx - w * 0.34, hy - h * 0.74, 1.3, 0, Math.PI * 2);
        ctx.arc(hx + w * 0.22, hy - h * 0.78, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'crack': {
      // Sculpted vertical rock dihedral crack with forged bolt hanger, quickdraw sling & carabiner!
      const clipped = runtime?.clipped ?? false;

      if (clipped) {
        const glow = ctx.createRadialGradient(hx, hy, 4, hx, hy, r * 1.6);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.44)');
        glow.addColorStop(0.58, 'rgba(16, 185, 129, 0.22)');
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(hx, hy, r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Split granite crack block (sunlit left cheek, shadowed right cheek)
      const blockGrad = ctx.createLinearGradient(hx - r * 0.8, hy, hx + r * 0.8, hy);
      blockGrad.addColorStop(0, blendHex('#64748B', palette.rockHighlight, 0.22));
      blockGrad.addColorStop(0.46, '#475569');
      blockGrad.addColorStop(0.54, '#273449');
      blockGrad.addColorStop(1, '#1E293B');

      ctx.fillStyle = blockGrad;
      ctx.strokeStyle = '#0B1324';
      ctx.lineWidth = 2.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.76, hy - r * 0.78);
      ctx.lineTo(hx - r * 0.28, hy - r * 0.96);
      ctx.lineTo(hx + r * 0.48, hy - r * 0.9);
      ctx.lineTo(hx + r * 0.8, hy - r * 0.46);
      ctx.lineTo(hx + r * 0.72, hy + r * 0.82);
      ctx.lineTo(hx + r * 0.14, hy + r * 0.96);
      ctx.lineTo(hx - r * 0.68, hy + r * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deep jagged vertical fissure groove + subtle sunlit inner rim
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx + 1.8, hy - r * 0.76);
      ctx.lineTo(hx + 4.0, hy - r * 0.1);
      ctx.lineTo(hx + 0.8, hy + r * 0.74);
      ctx.stroke();

      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - 0.8, hy - r * 0.78);
      ctx.lineTo(hx + 1.8, hy - r * 0.1);
      ctx.lineTo(hx - 1.4, hy + r * 0.76);
      ctx.stroke();

      // Forged piton / expansion bolt hanger + stitched nylon dogbone + D-carabiner
      const anchorColor = clipped ? '#FBBF24' : '#E2E8F0';
      const ringColor = clipped ? '#34D399' : '#CBD5E1';
      const gateColor = clipped ? '#FDE047' : '#94A3B8';

      // Stitched quickdraw dogbone webbing
      ctx.fillStyle = clipped ? '#065F46' : '#334155';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(hx - 2.6, hy - 3.5, 5.2, 8.2, 2);
      ctx.fill();
      ctx.stroke();

      // D-ring carabiner shadow & metallic body
      ctx.strokeStyle = '#0B1324';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.roundRect(hx - 6.2, hy + 0.5, 12.4, 13.5, 5.6);
      ctx.stroke();

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(hx - 6.2, hy + 0.5, 12.4, 13.5, 5.6);
      ctx.stroke();

      // Carabiner hinged gate on right side
      ctx.strokeStyle = gateColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(hx + 6.2, hy + 4.2);
      ctx.lineTo(hx + 6.2, hy + 10.2);
      ctx.stroke();

      // Forged piton head / bolt nut pinned into crack
      ctx.fillStyle = anchorColor;
      ctx.beginPath();
      ctx.arc(hx, hy - 4.2, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Metallic bolt center highlight
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(hx - 1.1, hy - 5.1, 1.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Special hold visual accents
  drawHoldSpecialVisuals(ctx, hold, runtime, hx, hy, r, timeSec);

  // Subtle highlight rim when climber is currently gripping this hold
  if (isCurrent) {
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(hx, hy, r + 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Summit flag & golden beacon on highest hold
  if (isSummitHold) {
    drawSummitBeacon(ctx, hx, hy, r, mountain.summitReward.flagColors, timeSec);
  }

  // Hidden collectible emblem beside hold
  if (hold.collectibleId && !runtime?.collectibleTaken) {
    drawCollectibleEmblem(ctx, hx, hy, r, timeSec);
  }

  // Approach timing ring synced exactly with engine grab radii
  if (approachFactor > 0.01) {
    const f = clamp(approachFactor, 0, 1);
    const dist = GRAB_APPROACH_RADIUS * (1 - f);
    const inPerfectWindow = dist <= GRAB_PERFECT_RADIUS;
    const inGrabbableWindow = dist <= GRAB_NEARMISS_RADIUS;
    const outerR = lerp(r + 34, r + 2, f);

    ctx.save();
    if (inPerfectWindow) {
      // Exact match with engine's PERFECT window: bright GOLD crisp pulsing ring
      const pulse = 1 + Math.sin(timeSec * 22) * 0.06;
      ctx.globalAlpha = 1;

      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath();
      ctx.arc(hx, hy, outerR * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.96)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(hx, hy, r + 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.arc(hx, hy, outerR * pulse, 0, Math.PI * 2);
      ctx.stroke();
    } else if (inGrabbableWindow) {
      // Grabbable window (<= GRAB_NEARMISS_RADIUS): solid crisp cyan/white ring
      const grabT = clamp(
        (GRAB_NEARMISS_RADIUS - dist) /
          Math.max(1, GRAB_NEARMISS_RADIUS - GRAB_PERFECT_RADIUS),
        0,
        1
      );
      ctx.globalAlpha = clamp(0.7 + grabT * 0.28, 0, 1);

      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(hx, hy, r + 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.8 + grabT * 0.8;
      ctx.beginPath();
      ctx.arc(hx, hy, outerR, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Outer approach preview (> GRAB_NEARMISS_RADIUS): subtle translucent dashed ring
      const previewT = clamp(
        (GRAB_APPROACH_RADIUS - dist) /
          Math.max(1, GRAB_APPROACH_RADIUS - GRAB_NEARMISS_RADIUS),
        0,
        1
      );
      ctx.globalAlpha = clamp(0.22 + previewT * 0.34, 0, 0.58);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(hx, hy, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  ctx.restore();
}

interface FissurePoint {
  x: number;
  y: number;
}

interface FissureGeometry {
  topPts: FissurePoint[];
  botPts: FissurePoint[];
  openLeft: boolean;
  openRight: boolean;
  leftTip: FissurePoint;
  rightTip: FissurePoint;
  halfH: number;
  spanW: number;
}

function fissureHash(y: number, xMin: number, idx: number): number {
  let h =
    (Math.round(y * 10) * 374761393) ^
    (Math.round(xMin * 10) * 668265263) ^
    (idx * 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function fissureSigned(y: number, xMin: number, idx: number): number {
  return fissureHash(y, xMin, idx) * 2 - 1;
}

function buildFissureGeometry(fissure: WallFissure, sy: number): FissureGeometry {
  const { xMin, xMax, y, height, side, style } = fissure;
  const spanW = Math.max(24, xMax - xMin);
  const halfH = Math.max(10, height * 0.5);
  const segments = clamp(Math.round(spanW / 13), 8, 28);
  const openLeft = side === 'right' || side === 'center';
  const openRight = side === 'left' || side === 'center';

  const topPts: FissurePoint[] = [];
  const botPts: FissurePoint[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = lerp(xMin, xMax, u);

    let taper = 1;
    if (openLeft && u < 0.14) {
      taper = Math.min(taper, lerp(0.34, 1, u / 0.14));
    }
    if (openRight && u > 0.86) {
      taper = Math.min(taper, lerp(0.34, 1, (1 - u) / 0.14));
    }

    const nTop = fissureSigned(y, xMin, i * 3 + 1);
    const nBot = fissureSigned(y, xMin, i * 3 + 101);
    const tooth = i % 3 === 1 ? 0.16 * fissureSigned(y, xMin, i * 3 + 211) : 0;

    let topJag: number;
    let botJag: number;
    if (style === 'overhang_roof') {
      // Sculpted shelf: slightly flatter sunlit cornice on top, craggier stepped undercut below
      topJag = nTop * halfH * 0.16 * taper;
      botJag = (nBot * 0.28 + tooth) * halfH * taper;
    } else {
      topJag = (nTop * 0.30 + tooth) * halfH * taper;
      botJag = (nBot * 0.30 - tooth * 0.7) * halfH * taper;
    }

    const localHalf = halfH * taper;
    const topY = sy - localHalf + topJag;
    const minThickness = Math.max(5, localHalf * 0.58);
    const botY = Math.max(topY + minThickness, sy + localHalf + botJag);

    topPts.push({ x, y: topY });
    botPts.push({ x, y: botY });
  }

  const leftTip: FissurePoint = {
    x: openLeft ? xMin - 5 : xMin,
    y: sy + fissureSigned(y, xMin, 901) * Math.min(3.5, halfH * 0.18),
  };
  const rightTip: FissurePoint = {
    x: openRight ? xMax + 5 : xMax,
    y: sy + fissureSigned(y, xMin, 902) * Math.min(3.5, halfH * 0.18),
  };

  return { topPts, botPts, openLeft, openRight, leftTip, rightTip, halfH, spanW };
}

function traceFissureBody(ctx: CanvasRenderingContext2D, geom: FissureGeometry): void {
  const { topPts, botPts, openLeft, openRight, leftTip, rightTip } = geom;
  ctx.beginPath();
  ctx.moveTo(topPts[0].x, topPts[0].y);
  for (let i = 1; i < topPts.length; i++) {
    ctx.lineTo(topPts[i].x, topPts[i].y);
  }
  if (openRight) {
    ctx.lineTo(rightTip.x, rightTip.y);
  }
  for (let i = botPts.length - 1; i >= 0; i--) {
    ctx.lineTo(botPts[i].x, botPts[i].y);
  }
  if (openLeft) {
    ctx.lineTo(leftTip.x, leftTip.y);
  }
  ctx.closePath();
}

function traceLipPolyline(ctx: CanvasRenderingContext2D, pts: FissurePoint[]): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
}

function drawFissureHairlineCracks(
  ctx: CanvasRenderingContext2D,
  fissure: WallFissure,
  geom: FissureGeometry,
  mountain: MountainDefinition
): void {
  const { palette } = mountain;
  const { topPts, botPts, openLeft, openRight, leftTip, rightTip } = geom;
  const crackCount = clamp(Math.round(geom.spanW / 44), 3, 7);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const darkStroke =
    fissure.style === 'ice_crevasse'
      ? 'rgba(12, 35, 72, 0.62)'
      : fissure.style === 'lava_rift'
        ? 'rgba(9, 3, 5, 0.72)'
        : 'rgba(2, 6, 23, 0.56)';
  const lightStroke =
    fissure.style === 'ice_crevasse'
      ? 'rgba(186, 230, 253, 0.36)'
      : fissure.style === 'lava_rift'
        ? 'rgba(234, 88, 12, 0.32)'
        : hexWithAlpha(palette.rockHighlight, 0.25);

  for (let c = 0; c < crackCount; c++) {
    const isTop = c % 2 === 0;
    const pts = isTop ? topPts : botPts;
    const idx = clamp(
      Math.round(((c + 0.5) / crackCount) * (pts.length - 1)),
      1,
      Math.max(1, pts.length - 2)
    );
    const origin = pts[idx];
    const dirY = isTop ? -1 : 1;
    const dx1 = fissureSigned(fissure.y, fissure.xMin, 300 + c * 7) * 9;
    const dy1 = dirY * (6 + fissureHash(fissure.y, fissure.xMin, 301 + c * 7) * 7);
    const dx2 = dx1 + fissureSigned(fissure.y, fissure.xMin, 302 + c * 7) * 10;
    const dy2 = dy1 + dirY * (4 + fissureHash(fissure.y, fissure.xMin, 303 + c * 7) * 8);

    // Subtle light bevel alongside crack
    ctx.strokeStyle = lightStroke;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(origin.x + 1, origin.y);
    ctx.lineTo(origin.x + dx1 + 1, origin.y + dy1);
    ctx.lineTo(origin.x + dx2 + 1, origin.y + dy2);
    ctx.stroke();

    // Primary hairline rock fracture
    ctx.strokeStyle = darkStroke;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(origin.x + dx1, origin.y + dy1);
    ctx.lineTo(origin.x + dx2, origin.y + dy2);
    ctx.stroke();
  }

  // Fine stress fracture tapering out from open rock nose tip(s)
  const drawTipCrack = (tip: FissurePoint, dirX: number, seedBase: number): void => {
    const len1 = 7 + fissureHash(fissure.y, fissure.xMin, seedBase) * 6;
    const len2 = len1 + 5 + fissureHash(fissure.y, fissure.xMin, seedBase + 1) * 6;
    const dy1 = fissureSigned(fissure.y, fissure.xMin, seedBase + 2) * 5;
    const dy2 = dy1 + fissureSigned(fissure.y, fissure.xMin, seedBase + 3) * 6;

    ctx.strokeStyle = darkStroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + dirX * len1, tip.y + dy1);
    ctx.lineTo(tip.x + dirX * len2, tip.y + dy2);
    ctx.stroke();
  };

  if (openRight) drawTipCrack(rightTip, 1, 710);
  if (openLeft) drawTipCrack(leftTip, -1, 720);

  ctx.restore();
}

function drawOpenCorridorAffordance(
  ctx: CanvasRenderingContext2D,
  fissure: WallFissure,
  geom: FissureGeometry,
  sy: number,
  mountain: MountainDefinition,
  timeSec: number
): void {
  if (fissure.side !== 'left' && fissure.side !== 'right') return;

  const isOpenRight = fissure.side === 'left';
  const openStart = isOpenRight ? fissure.xMax : 24;
  const openEnd = isOpenRight ? WORLD_WIDTH - 24 : fissure.xMin;
  const corridorW = openEnd - openStart;
  if (corridorW < 24) return;

  const { palette } = mountain;
  const guideX = isOpenRight
    ? clamp(fissure.xMax + Math.min(26, corridorW * 0.42), fissure.xMax + 15, WORLD_WIDTH - 32)
    : clamp(fissure.xMin - Math.min(26, corridorW * 0.42), 32, fissure.xMin - 15);
  const veilH = fissure.height + 34;

  ctx.save();

  // Subtle sunlit chalk corridor veil so the eye spots the open route in 0.2s
  const veilGrad = ctx.createLinearGradient(guideX, sy + veilH * 0.55, guideX, sy - veilH * 0.55);
  veilGrad.addColorStop(0, 'rgba(248, 250, 252, 0)');
  veilGrad.addColorStop(0.5, hexWithAlpha(palette.snowOrDust, 0.13));
  veilGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
  ctx.fillStyle = veilGrad;
  ctx.beginPath();
  ctx.roundRect(guideX - 11, sy - veilH * 0.55, 22, veilH * 1.1, 11);
  ctx.fill();

  // Crisp sunlit rim highlight hugging the open nose edge of the fissure
  const tip = isOpenRight ? geom.rightTip : geom.leftTip;
  const rimGrad = ctx.createLinearGradient(tip.x, sy - geom.halfH - 6, tip.x, sy + geom.halfH + 6);
  rimGrad.addColorStop(0, 'rgba(248, 250, 252, 0)');
  rimGrad.addColorStop(0.5, hexWithAlpha(palette.rockHighlight, 0.55));
  rimGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x + (isOpenRight ? 3 : -3), sy - geom.halfH * 0.8);
  ctx.quadraticCurveTo(
    tip.x + (isOpenRight ? 6 : -6),
    sy,
    tip.x + (isOpenRight ? 3 : -3),
    sy + geom.halfH * 0.8
  );
  ctx.stroke();

  // Two delicate upward chalk/wind chevrons drifting gently through the open rock corridor
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    const cycle = (timeSec * 0.48 + k * 0.5 + fissureHash(fissure.y, fissure.xMin, 800)) % 1;
    const cy = sy + geom.halfH * 0.85 - cycle * (fissure.height + 16);
    const alpha = Math.sin(cycle * Math.PI) * 0.48;
    if (alpha <= 0.02) continue;

    // Subtle dark backing for readability over bright snow/limestone
    ctx.strokeStyle = `rgba(15, 23, 42, ${(alpha * 0.46).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(guideX - 5.5, cy + 3.2);
    ctx.lineTo(guideX, cy - 2.4);
    ctx.lineTo(guideX + 5.5, cy + 3.2);
    ctx.stroke();

    // Crisp pale chalk/wind chevron
    ctx.strokeStyle = `rgba(248, 250, 252, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(guideX - 5.5, cy + 3.2);
    ctx.lineTo(guideX, cy - 2.4);
    ctx.lineTo(guideX + 5.5, cy + 3.2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFissureTag(
  ctx: CanvasRenderingContext2D,
  fissure: WallFissure,
  geom: FissureGeometry,
  sy: number
): void {
  const rawLabel = fissure.label?.trim();
  if (!rawLabel) return;

  const maxPillW = geom.spanW - 14;
  if (maxPillW < 36) return;

  ctx.save();
  ctx.font = '600 8.5px "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  const padX = 6;
  const pillH = 14;
  let text = rawLabel;
  while (text.length > 4 && ctx.measureText(text).width + padX * 2 > maxPillW) {
    text = `${text.slice(0, -2).trimEnd()}…`;
  }
  const pillW = Math.min(maxPillW, Math.ceil(ctx.measureText(text).width) + padX * 2);

  let pillX: number;
  if (fissure.side === 'left') {
    pillX = clamp(fissure.xMin + 8, 12, WORLD_WIDTH - 12 - pillW);
  } else if (fissure.side === 'right') {
    pillX = clamp(fissure.xMax - 8 - pillW, 12, WORLD_WIDTH - 12 - pillW);
  } else {
    pillX = clamp((fissure.xMin + fissure.xMax - pillW) * 0.5, 12, WORLD_WIDTH - 12 - pillW);
  }
  const pillY = sy - pillH * 0.5;

  const borderStroke =
    fissure.style === 'ice_crevasse'
      ? 'rgba(125, 211, 252, 0.34)'
      : fissure.style === 'lava_rift'
        ? 'rgba(251, 146, 60, 0.36)'
        : 'rgba(248, 250, 252, 0.2)';

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeStyle = borderStroke;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillH * 0.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  ctx.textAlign = 'center';
  ctx.fillText(text, pillX + pillW * 0.5, sy + 0.4);
  ctx.restore();
}

/**
 * Renders geologically authentic impassable rock fissures, overhang roofs,
 * ice crevasses, and volcanic lava rifts carved directly into the cliff wall,
 * paired with a subtle zero-text visual affordance on the open routing corridor.
 */
export function drawWallFissures(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition,
  cameraY: number,
  viewHeight: number,
  worldToScreenY: (worldY: number) => number,
  timeSec: number
): void {
  void cameraY;
  const fissures = mountain.fissures;
  if (!fissures || fissures.length === 0) return;

  const { palette } = mountain;

  for (let fIdx = 0; fIdx < fissures.length; fIdx++) {
    const fissure = fissures[fIdx];
    const sy = worldToScreenY(fissure.y);
    if (sy < -100 || sy > viewHeight + 100) continue;

    const geom = buildFissureGeometry(fissure, sy);
    const { topPts, botPts, halfH, spanW } = geom;

    ctx.save();

    // 1. Hairline fracture cracks radiating slightly into surrounding cliff rock
    drawFissureHairlineCracks(ctx, fissure, geom, mountain);

    // 2. Style-specific geological body, depth shading, and carved lip details
    switch (fissure.style) {
      case 'chasm': {
        // Subtle recessed cliff lip outer bevel
        traceFissureBody(ctx, geom);
        ctx.strokeStyle = hexWithAlpha(palette.rockShadow, 0.52);
        ctx.lineWidth = 5.0;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Deep charcoal-navy abyssal core gradient
        const abyssGrad = ctx.createLinearGradient(0, sy - halfH, 0, sy + halfH);
        abyssGrad.addColorStop(0, '#0B1324');
        abyssGrad.addColorStop(0.28, '#030712');
        abyssGrad.addColorStop(0.68, '#020617');
        abyssGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = abyssGrad;
        ctx.fill();

        // Interior abyssal ledges, jagged teeth, and subtle drifting dust motes
        ctx.save();
        ctx.clip();

        // Stepped inner chasm shadow shelf
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.moveTo(topPts[0].x, topPts[0].y + halfH * 0.42);
        for (let i = 1; i < topPts.length; i++) {
          ctx.lineTo(topPts[i].x, topPts[i].y + halfH * 0.44);
        }
        ctx.lineTo(topPts[topPts.length - 1].x, topPts[topPts.length - 1].y - 6);
        ctx.lineTo(topPts[0].x, topPts[0].y - 6);
        ctx.closePath();
        ctx.fill();

        // Jagged protruding granite teeth inside the mouth
        const toothColor = blendHex(palette.rockShadow, '#0F172A', 0.42);
        ctx.fillStyle = toothColor;
        for (let i = 1; i < topPts.length - 1; i += 2) {
          const p = topPts[i];
          const tw = 6 + fissureHash(fissure.y, fissure.xMin, 410 + i) * 7;
          const th = 5 + fissureHash(fissure.y, fissure.xMin, 411 + i) * 7;
          ctx.beginPath();
          ctx.moveTo(p.x - tw * 0.5, p.y - 2);
          ctx.lineTo(p.x + (fissureSigned(fissure.y, fissure.xMin, 412 + i) * 2), p.y + th);
          ctx.lineTo(p.x + tw * 0.5, p.y - 2);
          ctx.closePath();
          ctx.fill();
        }
        for (let i = 2; i < botPts.length - 1; i += 3) {
          const p = botPts[i];
          const tw = 5 + fissureHash(fissure.y, fissure.xMin, 450 + i) * 6;
          const th = 4 + fissureHash(fissure.y, fissure.xMin, 451 + i) * 6;
          ctx.beginPath();
          ctx.moveTo(p.x - tw * 0.5, p.y + 2);
          ctx.lineTo(p.x, p.y - th);
          ctx.lineTo(p.x + tw * 0.5, p.y + 2);
          ctx.closePath();
          ctx.fill();
        }

        // Subtle drifting dust motes across the dark chasm mouth
        const moteCount = clamp(Math.round(spanW / 40), 4, 8);
        for (let m = 0; m < moteCount; m++) {
          const seed = fissureHash(fissure.y, fissure.xMin, 500 + m * 3);
          const speed = 5 + seed * 7;
          const mx =
            fissure.xMin +
            6 +
            (((seed * spanW + timeSec * speed) % Math.max(12, spanW - 12)) + Math.max(12, spanW - 12)) %
              Math.max(12, spanW - 12);
          const my =
            sy +
            Math.sin(timeSec * (1.1 + seed) + m * 2.1) * (halfH * 0.48) +
            fissureSigned(fissure.y, fissure.xMin, 501 + m * 3) * (halfH * 0.2);
          const mr = 0.9 + (m % 2) * 0.65;
          const ma = 0.16 + 0.18 * (0.5 + 0.5 * Math.sin(timeSec * 1.9 + m * 1.7));
          ctx.fillStyle = hexWithAlpha(palette.snowOrDust, ma);
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Lit granite upper lip & shadowed lower lip edges
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        traceLipPolyline(ctx, topPts);
        ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.88);
        ctx.lineWidth = 2.2;
        ctx.stroke();

        traceLipPolyline(ctx, botPts);
        ctx.strokeStyle = blendHex(palette.rockShadow, '#020617', 0.5);
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Fine catchlight along lower rock rim
        ctx.save();
        ctx.translate(0, 1.8);
        traceLipPolyline(ctx, botPts);
        ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.34);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'overhang_roof': {
        // Bold dark diagonal underside cast shadow projecting downward from the protruding roof
        const shadowDrop = Math.min(28, halfH * 1.25 + 8);
        const shadowShiftX = fissure.side === 'right' ? -8 : 10;
        const shadowGrad = ctx.createLinearGradient(0, sy + halfH * 0.4, 0, sy + halfH + shadowDrop);
        shadowGrad.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
        shadowGrad.addColorStop(0.55, 'rgba(2, 6, 23, 0.38)');
        shadowGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');

        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.moveTo(botPts[0].x, botPts[0].y - 2);
        for (let i = 1; i < botPts.length; i++) {
          ctx.lineTo(botPts[i].x, botPts[i].y - 2);
        }
        for (let i = botPts.length - 1; i >= 0; i--) {
          const u = i / Math.max(1, botPts.length - 1);
          const endScale =
            (geom.openLeft && u < 0.14 ? lerp(0.35, 1, u / 0.14) : 1) *
            (geom.openRight && u > 0.86 ? lerp(0.35, 1, (1 - u) / 0.14) : 1);
          ctx.lineTo(botPts[i].x + shadowShiftX * endScale, botPts[i].y + shadowDrop * endScale);
        }
        ctx.closePath();
        ctx.fill();

        // Sculpted protruding rock roof mass
        traceFissureBody(ctx, geom);
        const roofGrad = ctx.createLinearGradient(0, sy - halfH, 0, sy + halfH);
        roofGrad.addColorStop(0, blendHex(palette.rockHighlight, palette.rockBase, 0.22));
        roofGrad.addColorStop(0.34, palette.rockBase);
        roofGrad.addColorStop(0.56, palette.rockShadow);
        roofGrad.addColorStop(1, blendHex(palette.rockShadow, '#020617', 0.7));
        ctx.fillStyle = roofGrad;
        ctx.fill();

        // Chiseled alpine rock roof facets & crisp overhang crease line
        ctx.save();
        ctx.clip();

        // Faceted protruding top bevel planes
        for (let i = 0; i < topPts.length - 2; i += 2) {
          const p0 = topPts[i];
          const p1 = topPts[i + 2];
          const midY = lerp(p0.y, botPts[i].y, 0.44);
          ctx.fillStyle =
            i % 4 === 0
              ? hexWithAlpha(palette.rockHighlight, 0.24)
              : 'rgba(2, 6, 23, 0.22)';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y - 2);
          ctx.lineTo(p1.x, p1.y - 2);
          ctx.lineTo(lerp(p0.x, p1.x, 0.6), midY);
          ctx.closePath();
          ctx.fill();
        }

        // Sharp horizontal crease dividing sunlit top slab from shadowed underside ceiling
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < topPts.length; i++) {
          const creaseY = lerp(topPts[i].y, botPts[i].y, 0.48);
          if (i === 0) ctx.moveTo(topPts[i].x, creaseY);
          else ctx.lineTo(topPts[i].x, creaseY);
        }
        ctx.stroke();

        // Subtle danger notch striations tucked along the dark underside ceiling
        for (let i = 1; i < botPts.length - 1; i += 2) {
          const b = botPts[i];
          const t = topPts[i];
          const notchH = Math.min(8, (b.y - t.y) * 0.32);
          ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
          ctx.beginPath();
          ctx.moveTo(b.x - 5, b.y + 1);
          ctx.lineTo(b.x, b.y - notchH);
          ctx.lineTo(b.x + 5, b.y + 1);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(251, 146, 60, 0.34)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(b.x - 3.5, b.y - 1.2);
          ctx.lineTo(b.x, b.y - notchH + 1.5);
          ctx.lineTo(b.x + 3.5, b.y - 1.2);
          ctx.stroke();
        }

        ctx.restore();

        // Bold sunlit top bevel rim
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        traceLipPolyline(ctx, topPts);
        ctx.strokeStyle = palette.rockHighlight;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        traceLipPolyline(ctx, topPts);
        ctx.strokeStyle = hexWithAlpha(palette.snowOrDust, 0.68);
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Crisp dark undercut underside lip
        traceLipPolyline(ctx, botPts);
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        break;
      }

      case 'ice_crevasse': {
        // Subtle frosty cyan outer rim glaze
        traceFissureBody(ctx, geom);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
        ctx.lineWidth = 6.0;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Deep glacier-indigo chasm core gradient
        const iceGrad = ctx.createLinearGradient(0, sy - halfH, 0, sy + halfH);
        iceGrad.addColorStop(0, '#0E2954');
        iceGrad.addColorStop(0.28, '#071530');
        iceGrad.addColorStop(0.66, '#03091B');
        iceGrad.addColorStop(1, '#0C2348');
        ctx.fillStyle = iceGrad;
        ctx.fill();

        // Translucent glacial light shafts & hanging icicle teeth inside clip
        ctx.save();
        ctx.clip();

        // Diagonal internal glacial cyan refraction bands
        for (let b = 0; b < 4; b++) {
          const bx = fissure.xMin + ((b + 0.3) / 4) * spanW;
          const bw = 18 + fissureHash(fissure.y, fissure.xMin, 610 + b) * 18;
          ctx.fillStyle =
            b % 2 === 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(186, 230, 253, 0.11)';
          ctx.beginPath();
          ctx.moveTo(bx, sy - halfH - 4);
          ctx.lineTo(bx + bw, sy - halfH - 4);
          ctx.lineTo(bx + bw - 14, sy + halfH + 4);
          ctx.lineTo(bx - 14, sy + halfH + 4);
          ctx.closePath();
          ctx.fill();
        }

        // Smaller upward ice crystal shards along lower crevasse lip
        for (let i = 1; i < botPts.length - 1; i += 2) {
          const bp = botPts[i];
          const cw = 4.5 + fissureHash(fissure.y, fissure.xMin, 640 + i) * 5;
          const ch = 5 + fissureHash(fissure.y, fissure.xMin, 641 + i) * 7;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.44)';
          ctx.beginPath();
          ctx.moveTo(bp.x - cw * 0.5, bp.y + 2);
          ctx.lineTo(bp.x, bp.y - ch);
          ctx.lineTo(bp.x + cw * 0.5, bp.y + 2);
          ctx.closePath();
          ctx.fill();
        }

        // Crisp translucent cyan hanging icicle teeth along upper lip
        for (let i = 1; i < topPts.length - 1; i++) {
          const tp = topPts[i];
          const seedA = fissureHash(fissure.y, fissure.xMin, 670 + i * 2);
          if (seedA < 0.22) continue;
          const seedB = fissureHash(fissure.y, fissure.xMin, 671 + i * 2);
          const iw = 4.2 + seedB * 4.8;
          const ih = clamp(7 + seedA * (halfH * 0.92), 7, halfH * 1.28);
          const shimmer = 0.72 + 0.28 * Math.sin(timeSec * 2.8 + i * 1.45);

          const icicleGrad = ctx.createLinearGradient(tp.x, tp.y, tp.x, tp.y + ih);
          icicleGrad.addColorStop(0, `rgba(224, 242, 254, ${(0.92 * shimmer).toFixed(3)})`);
          icicleGrad.addColorStop(0.55, `rgba(56, 189, 248, ${(0.72 * shimmer).toFixed(3)})`);
          icicleGrad.addColorStop(1, 'rgba(14, 165, 233, 0.22)');

          ctx.fillStyle = icicleGrad;
          ctx.beginPath();
          ctx.moveTo(tp.x - iw * 0.5, tp.y - 2);
          ctx.lineTo(tp.x + (seedB - 0.5) * 1.8, tp.y + ih);
          ctx.lineTo(tp.x + iw * 0.5, tp.y - 2);
          ctx.closePath();
          ctx.fill();

          // Sharp white specular facet on left edge of each icicle
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.78 * shimmer).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(tp.x - iw * 0.42, tp.y - 1);
          ctx.lineTo(tp.x, tp.y + ih * 0.78);
          ctx.lineTo(tp.x - iw * 0.08, tp.y - 1);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();

        // Crisp frosted cyan/white lip edges
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        traceLipPolyline(ctx, topPts);
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        traceLipPolyline(ctx, botPts);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.7;
        ctx.stroke();
        break;
      }

      case 'lava_rift': {
        const magmaPulse = 0.72 + 0.28 * Math.sin(timeSec * 2.4 + fissure.y * 0.025);

        // Soft volcanic ember glow bleeding slightly onto surrounding basalt rock
        traceFissureBody(ctx, geom);
        ctx.strokeStyle = `rgba(234, 88, 12, ${(0.22 * magmaPulse).toFixed(3)})`;
        ctx.lineWidth = 8.0;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Dark jagged obsidian rift cavity
        const riftGrad = ctx.createLinearGradient(0, sy - halfH, 0, sy + halfH);
        riftGrad.addColorStop(0, '#1B0B0E');
        riftGrad.addColorStop(0.32, '#090305');
        riftGrad.addColorStop(0.68, '#1A0709');
        riftGrad.addColorStop(1, '#120608');
        ctx.fillStyle = riftGrad;
        ctx.fill();

        // Pulsing crimson-amber magma veins & rising embers deep inside the rift
        ctx.save();
        ctx.clip();

        // Deep glowing magma bed core
        const bedGrad = ctx.createLinearGradient(0, sy - halfH * 0.7, 0, sy + halfH * 0.7);
        bedGrad.addColorStop(0, 'rgba(185, 28, 28, 0)');
        bedGrad.addColorStop(0.5, `rgba(220, 38, 38, ${(0.48 * magmaPulse).toFixed(3)})`);
        bedGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
        ctx.fillStyle = bedGrad;
        ctx.fillRect(fissure.xMin - 8, sy - halfH, spanW + 16, halfH * 2);

        // Primary snaking molten vein + secondary glowing branch
        const drawMagmaVein = (offsetY: number, seedOffset: number, scale: number): void => {
          const pts: FissurePoint[] = [];
          for (let i = 0; i < topPts.length; i++) {
            const x = topPts[i].x;
            const midY = (topPts[i].y + botPts[i].y) * 0.5;
            const jag = fissureSigned(fissure.y, fissure.xMin, seedOffset + i) * (halfH * 0.24);
            pts.push({ x, y: midY + offsetY + jag });
          }

          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          // Outer crimson heat bloom
          traceLipPolyline(ctx, pts);
          ctx.strokeStyle = `rgba(220, 38, 38, ${(0.56 * magmaPulse).toFixed(3)})`;
          ctx.lineWidth = 5.4 * scale;
          ctx.stroke();

          // Molten orange-amber core
          traceLipPolyline(ctx, pts);
          ctx.strokeStyle = `rgba(249, 115, 22, ${(0.88 * magmaPulse).toFixed(3)})`;
          ctx.lineWidth = 2.5 * scale;
          ctx.stroke();

          // Incandescent golden-yellow center filament
          traceLipPolyline(ctx, pts);
          ctx.strokeStyle = `rgba(254, 240, 138, ${(0.84 * magmaPulse).toFixed(3)})`;
          ctx.lineWidth = 1.0 * scale;
          ctx.stroke();
        };

        drawMagmaVein(0, 740, 1.0);
        drawMagmaVein(halfH * 0.24, 780, 0.55);

        // Softly drifting glowing embers inside the crack
        const emberCount = clamp(Math.round(spanW / 48), 3, 7);
        for (let e = 0; e < emberCount; e++) {
          const seed = fissureHash(fissure.y, fissure.xMin, 820 + e * 3);
          const cycle = (timeSec * (0.38 + seed * 0.28) + seed) % 1;
          const ex = fissure.xMin + 10 + seed * Math.max(10, spanW - 20) + Math.sin(timeSec * 3 + e) * 4;
          const ey = sy + halfH * 0.55 - cycle * (halfH * 1.15);
          const ea = Math.sin(cycle * Math.PI) * 0.85 * magmaPulse;
          ctx.fillStyle = e % 2 === 0
            ? `rgba(253, 224, 71, ${ea.toFixed(3)})`
            : `rgba(251, 146, 60, ${ea.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(ex, ey, 1.1 + (e % 2) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Sharp dark obsidian lip outline with heated bronze-crimson inner edge glint
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        traceLipPolyline(ctx, topPts);
        ctx.strokeStyle = '#090305';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        traceLipPolyline(ctx, topPts);
        ctx.strokeStyle = `rgba(234, 88, 12, ${(0.52 * magmaPulse).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        traceLipPolyline(ctx, botPts);
        ctx.strokeStyle = '#090305';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        traceLipPolyline(ctx, botPts);
        ctx.strokeStyle = `rgba(249, 115, 22, ${(0.46 * magmaPulse).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        break;
      }
    }

    // 3. Subtle zero-text open-route affordance near the open corridor of 'left'/'right' fissures
    drawOpenCorridorAffordance(ctx, fissure, geom, sy, mountain, timeSec);

    // 4. Optional tiny subtle tag tucked neatly inside the closed outer edge (never overlaps holds)
    drawFissureTag(ctx, fissure, geom, sy);

    ctx.restore();
  }
}

