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
  snowColor: string,
  phaseOffset: number,
  mirror: boolean,
  snowThreshold: number
): void {
  const steps = 32;
  const pts: Array<{ x: number; y: number; h: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const sampleU = mirror ? 1 - t : t;
    const shifted = clamp((sampleU + phaseOffset) % 1, 0, 1);
    const h = sampleProfile(profile, shifted);
    pts.push({
      x: t * width,
      y: baseY - h * amplitude,
      h,
    });
  }

  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(0, height + 20);
  for (let i = 0; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.lineTo(width, height + 20);
  ctx.closePath();
  ctx.fill();

  // Sunlit snow / highlight facets on high peaks (classic European alpine poster look)
  if (snowThreshold < 0.99) {
    ctx.fillStyle = snowColor;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const next = pts[i + 1];
      if (curr.h >= snowThreshold && curr.y <= prev.y && curr.y <= next.y) {
        const drop = amplitude * 0.22;
        ctx.beginPath();
        ctx.moveTo(curr.x, curr.y);
        ctx.lineTo(lerp(curr.x, next.x, 0.85), lerp(curr.y, next.y, 0.85) + drop * 0.25);
        ctx.lineTo(curr.x + (next.x - curr.x) * 0.22, curr.y + drop);
        ctx.lineTo(lerp(curr.x, prev.x, 0.45), lerp(curr.y, prev.y, 0.45) + drop * 0.35);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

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
  const stepWorld = 48;
  const startWorld = Math.floor((cameraY - 90) / stepWorld) * stepWorld;
  const endWorld = cameraY + height + 120;

  // Deterministic sculpted side cliff edges with dramatic valley drop-offs on far left/right
  const leftEdge = (wy: number): number => {
    const summitTaper = clamp((wy - (summitY - 220)) / 320, 0, 1);
    const wave =
      Math.sin(wy * 0.011 + 0.7) * 9 +
      Math.sin(wy * 0.029) * 4.5 +
      Math.cos(wy * 0.0053) * 5;
    return clamp(30 + wave + summitTaper * 46, 16, 130);
  };

  const rightEdge = (wy: number): number => {
    const summitTaper = clamp((wy - (summitY - 220)) / 320, 0, 1);
    const wave =
      Math.cos(wy * 0.013 + 1.4) * 9 +
      Math.sin(wy * 0.025 + 2.1) * 4.5 +
      Math.sin(wy * 0.0061) * 5;
    return clamp(width - 30 - wave - summitTaper * 46, width - 130, width - 16);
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

  // Summit crest cap if near top
  const summitCapY = toScreenY(summitY + 34);
  const hasSummitCap = endWorld >= summitY;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    ctx.lineTo(leftPts[i].x, leftPts[i].y);
  }
  if (hasSummitCap) {
    const lastL = leftPts[leftPts.length - 1];
    const lastR = rightPts[rightPts.length - 1];
    const peakX = (lastL.x + lastR.x) * 0.5;
    ctx.lineTo(peakX - 42, summitCapY + 12);
    ctx.lineTo(peakX, summitCapY);
    ctx.lineTo(peakX + 46, summitCapY + 14);
  }
  for (let i = rightPts.length - 1; i >= 0; i--) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.closePath();

  // Horizontal sculptural cliff shading: warm sunlit left-center face, cool shadowed right buttress
  const cliffGrad = ctx.createLinearGradient(28, 0, width - 28, 0);
  cliffGrad.addColorStop(0, palette.rockHighlight);
  cliffGrad.addColorStop(0.14, palette.rockBase);
  cliffGrad.addColorStop(0.76, blendHex(palette.rockBase, palette.rockShadow, 0.35));
  cliffGrad.addColorStop(1, palette.rockShadow);
  ctx.fillStyle = cliffGrad;
  ctx.fill();

  // Clip interior for geological strata, Monument Valley facets, crevices & snow ledges
  ctx.save();
  ctx.clip();

  // Subtle dark center-wall readability wash so foreground holds pop with strong contrast
  const wash = ctx.createLinearGradient(0, 0, width, 0);
  wash.addColorStop(0, 'rgba(15, 23, 42, 0.05)');
  wash.addColorStop(0.5, 'rgba(15, 23, 42, 0.16)');
  wash.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  // Diagonal geological rock strata bands
  const strataSpacing = 128;
  const firstStrata = Math.floor((cameraY - 140) / strataSpacing) * strataSpacing;
  for (let wy = firstStrata; wy <= endWorld + strataSpacing; wy += strataSpacing) {
    const sy = toScreenY(wy);
    const tilt = Math.sin(wy * 0.008) * 26;
    const bandH = 26 + ((Math.abs(wy) * 13) % 24);

    ctx.fillStyle = hexWithAlpha(palette.rockShadow, 0.22);
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy + tilt);
    ctx.lineTo(width, sy + tilt + bandH);
    ctx.lineTo(0, sy + bandH);
    ctx.closePath();
    ctx.fill();

    // Crisp sunlit highlight line along upper strata ridge
    ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.22);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy + tilt);
    ctx.stroke();
  }

  // Geometric alpine shadow facets (subtle triangular rock faces)
  const facetSpacing = 180;
  const firstFacet = Math.floor((cameraY - 160) / facetSpacing) * facetSpacing;
  for (let wy = firstFacet; wy <= endWorld + facetSpacing; wy += facetSpacing) {
    const sy = toScreenY(wy);
    const seed = hashString(`${mountain.id}:f:${wy}`);
    const fx = 65 + seed * (width - 130);
    const fw = 65 + seed * 55;
    const fh = 85 + (1 - seed) * 65;

    ctx.fillStyle = seed > 0.5
      ? hexWithAlpha(palette.rockShadow, 0.2)
      : hexWithAlpha(palette.rockHighlight, 0.1);
    ctx.beginPath();
    ctx.moveTo(fx, sy - fh * 0.5);
    ctx.lineTo(fx + fw * 0.65, sy + fh * 0.25);
    ctx.lineTo(fx - fw * 0.45, sy + fh * 0.45);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical crevice seam
    ctx.strokeStyle = hexWithAlpha(palette.rockShadow, 0.34);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx, sy - fh * 0.42);
    ctx.lineTo(fx + (seed - 0.5) * 18, sy + fh * 0.1);
    ctx.lineTo(fx + (seed - 0.5) * 10, sy + fh * 0.42);
    ctx.stroke();
  }

  // High-altitude snow/frost dusting along upper cliff strata
  const snowStart = summitY * 0.58;
  if (endWorld > snowStart) {
    const snowStep = 140;
    const firstSnow = Math.max(snowStart, Math.floor(cameraY / snowStep) * snowStep);
    for (let wy = firstSnow; wy <= Math.min(endWorld, summitY + 20); wy += snowStep) {
      const altFactor = clamp((wy - snowStart) / Math.max(1, summitY - snowStart), 0, 1);
      const sy = toScreenY(wy);
      const sx = 52 + hashString(`${mountain.id}:s:${wy}`) * (width - 140);
      const sw = 44 + altFactor * 52;
      ctx.fillStyle = hexWithAlpha(palette.snowOrDust, 0.14 + altFactor * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + sw * 0.5, sy - 6, sx + sw, sy + 2);
      ctx.lineTo(sx + sw * 0.85, sy + 9);
      ctx.lineTo(sx + sw * 0.15, sy + 7);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();

  // Crisp sunlit left cliff rim & shadowed right rim for crisp silhouette separation
  ctx.strokeStyle = hexWithAlpha(palette.rockHighlight, 0.55);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    ctx.lineTo(leftPts[i].x, leftPts[i].y);
  }
  ctx.stroke();

  ctx.strokeStyle = hexWithAlpha(palette.rockShadow, 0.72);
  ctx.lineWidth = 2.4;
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

  // 1. Multi-stop sky gradient subtly shifting across altitude sections
  const topColor = blendHex(palette.skyTop, sectionShift, 0.16 + progress * 0.14);
  const midColor = blendHex(palette.skyMid, sectionShift, 0.24);
  const botColor = blendHex(palette.skyBottom, palette.fogTint, 0.18 + (weather.fogAlpha ?? 0) * 0.35);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, topColor);
  skyGrad.addColorStop(0.54, midColor);
  skyGrad.addColorStop(1, botColor);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle high-altitude alpine stars peeking near summit
  if (progress > 0.45) {
    const starAlpha = clamp((progress - 0.45) / 0.55, 0, 1) * 0.55;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 18; i++) {
      const sx = hashString(`starX:${i}`) * width;
      const sy = hashString(`starY:${i}`) * height * 0.36;
      const twinkle = 0.5 + 0.5 * Math.sin(timeSec * (1.8 + (i % 4) * 0.7) + i);
      ctx.globalAlpha = starAlpha * twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 1.4 : 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Sun / Moon celestial disc + Alto-style concentric halos
  const sunX = width * 0.78 - progress * 24;
  const sunY = height * 0.17 + progress * 28;
  const glareBoost = 1 + (weather.sunGlare ?? 0) * 0.65;
  const sunRadius = 24 * glareBoost;

  ctx.save();
  for (let ring = 3; ring >= 1; ring--) {
    ctx.fillStyle = hexWithAlpha(palette.sunOrMoon, 0.08 + (4 - ring) * 0.045);
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius * (1 + ring * 0.65), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = palette.sunOrMoon;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Stylized flat-vector drifting alpine clouds
  const windDrift = (weather.windX ?? 0) * 0.18;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const speed = 4.5 + i * 2.1 + windDrift * 0.25;
    const rawX = ((i * 115 + timeSec * speed) % (width + 180)) - 90;
    const cloudY = height * (0.14 + i * 0.11) + (cameraY * 0.04) % 90;
    const cw = 68 + (i % 3) * 34;
    const ch = 12 + (i % 2) * 5;
    ctx.fillStyle = hexWithAlpha(palette.snowOrDust, 0.18 + (i % 2) * 0.07);
    ctx.beginPath();
    ctx.roundRect(rawX, cloudY, cw, ch, ch * 0.5);
    ctx.roundRect(rawX + cw * 0.2, cloudY - ch * 0.45, cw * 0.48, ch * 0.9, ch * 0.45);
    ctx.fill();
  }
  ctx.restore();

  // 4. Three parallax mountain range silhouettes from `mountain.silhouetteProfile`
  const farBaseY = height * 0.66 + progress * 110;
  drawParallaxRidge(
    ctx,
    silhouetteProfile,
    width,
    height,
    farBaseY,
    height * 0.24,
    blendHex(palette.distantRange, palette.skyBottom, 0.28),
    hexWithAlpha(palette.snowOrDust, 0.22),
    0.0,
    false,
    0.72
  );

  const midBaseY = height * 0.78 + progress * 155;
  drawParallaxRidge(
    ctx,
    silhouetteProfile,
    width,
    height,
    midBaseY,
    height * 0.27,
    palette.midSilhouette,
    hexWithAlpha(palette.snowOrDust, 0.34),
    0.18,
    true,
    0.66
  );

  // Near valley flanking ridges (frames the dizzying drop on either side of the cliff)
  const nearBaseY = height * 0.91 + progress * 200;
  drawParallaxRidge(
    ctx,
    silhouetteProfile,
    width,
    height,
    nearBaseY,
    height * 0.22,
    blendHex(palette.rockShadow, palette.midSilhouette, 0.45),
    hexWithAlpha(palette.snowOrDust, 0.18),
    0.42,
    false,
    0.84
  );

  // Atmospheric valley haze veil at bottom of screen
  const hazeGrad = ctx.createLinearGradient(0, height * 0.68, 0, height);
  hazeGrad.addColorStop(0, hexWithAlpha(palette.fogTint, 0));
  hazeGrad.addColorStop(1, hexWithAlpha(palette.fogTint, 0.38 + (weather.fogAlpha ?? 0) * 0.25));
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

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

    if (!showLabels) continue;

    // Compact dark translucent pill tucked cleanly along outer left/right cliff margin
    // (never floating in the center climbing corridor where holds overlap text)
    ctx.save();
    ctx.font = '600 9.5px "Inter", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const hasElevInName = /\d\s*m\)/i.test(lm.name);
    const labelText = hasElevInName
      ? lm.name
      : `${lm.name} · ${elevM.toLocaleString('es-ES')} m`;
    const padX = 7;
    const pillH = 17;
    const measuredW = ctx.measureText(labelText).width;
    const pillW = Math.min(WORLD_WIDTH - 20, measuredW + padX * 2);

    const alignLeft = lm.side === 'left' || (lm.side === 'center' && i % 2 === 0);
    const pillX = alignLeft ? 10 : WORLD_WIDTH - 10 - pillW;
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
  const span = kind === 'eagle' ? 17 : kind === 'raven' ? 12 : 10;
  const flap = Math.sin(timeSec * (kind === 'eagle' ? 3.2 : 6.4) + phase);
  const wingTipY = -3 + flap * (kind === 'eagle' ? 5.5 : 4.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  ctx.strokeStyle = kind === 'raven' ? '#0F172A' : '#1E293B';
  ctx.lineWidth = kind === 'eagle' ? 2.8 : 2.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-span, wingTipY);
  ctx.quadraticCurveTo(-span * 0.45, -5.5, 0, 0);
  ctx.quadraticCurveTo(span * 0.45, -5.5, span, wingTipY);
  ctx.stroke();

  if (kind === 'eagle') {
    // Golden head glint (lammergeier / golden eagle)
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(2.5, 0.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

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
  const headNod = Math.sin(timeSec * 1.9 + phase) * 1.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Small rock perch shelf
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-12, 5, 24, 4, 2);
  ctx.fill();

  switch (kind) {
    case 'ibex':
    case 'chamois':
    case 'deer': {
      ctx.fillStyle = '#1E293B';
      // Body & legs
      ctx.beginPath();
      ctx.roundRect(-7, -4, 13, 6.5, 3);
      ctx.fill();
      ctx.fillRect(-6, 1, 2, 5);
      ctx.fillRect(3, 1, 2, 5);
      // Neck & head
      ctx.beginPath();
      ctx.roundRect(3, -10 + headNod * 0.5, 4.5, 7, 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(6.5, -10 + headNod * 0.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      // Signature sweeping horns (ibex curved back, chamois hooked, deer antlers)
      ctx.strokeStyle = kind === 'ibex' ? '#CBD5E1' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (kind === 'ibex') {
        ctx.moveTo(5, -12 + headNod * 0.5);
        ctx.quadraticCurveTo(0, -18 + headNod * 0.5, -5, -11 + headNod * 0.5);
      } else {
        ctx.moveTo(5.5, -12 + headNod * 0.5);
        ctx.lineTo(4.5, -16.5 + headNod * 0.5);
        ctx.lineTo(2.5, -15.5 + headNod * 0.5);
      }
      ctx.stroke();
      break;
    }
    case 'marmot': {
      // Standing alert alpine marmot
      const alertBob = Math.max(0, Math.sin(timeSec * 2.2 + phase)) * 1.8;
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.ellipse(0, 0 - alertBob, 4.8, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(1, -6.5 - alertBob, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.ellipse(1.5, 1 - alertBob, 2.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fox': {
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.roundRect(-6, -3, 12, 5.5, 2.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(6, -5.5 + headNod * 0.4, 3, 0, Math.PI * 2);
      ctx.fill();
      // Bushy white-tipped tail
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -1);
      ctx.quadraticCurveTo(-12, -4 + headNod, -14, 1);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(-14, 1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lizard': {
      const wiggle = Math.sin(timeSec * 5 + phase) * 2;
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, 3 + wiggle * 0.4);
      ctx.quadraticCurveTo(-4, 1, 2, 2);
      ctx.lineTo(7, 1);
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(7.5, 1, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ptarmigan': {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(0, 1, 5.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(4.8, -2.2 + headNod * 0.3, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(4.5, -4.6 + headNod * 0.3, 2, 1.2);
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
      for (let i = 0; i < 3; i++) {
        const phase = (timeSec * 1.35 + i * 0.33) % 1;
        const wx = sx + (i - 1) * (r * 0.55) + Math.sin(timeSec * 4 + i * 2) * 3;
        const wy = sy + r * 0.8 - phase * (r * 2.2);
        ctx.strokeStyle = `rgba(251, 191, 36, ${((1 - phase) * 0.65).toFixed(2)})`;
        ctx.lineWidth = 2;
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
      // Via ferrata metallic rung / steel pin
      ctx.save();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.72, sy - 2);
      ctx.lineTo(sx + r * 0.72, sy - 2);
      ctx.stroke();

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.72, sy - 2);
      ctx.lineTo(sx + r * 0.72, sy - 2);
      ctx.stroke();

      // Glint highlight
      const glint = 0.5 + 0.5 * Math.sin(timeSec * 5 + hold.y);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 + glint * 0.5).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx + r * 0.25, sy - 2.6, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'chimney_wall': {
      // Crisp vertical grip strips flanking the chimney wall
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.52)';
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        const gx = sx + side * (r + 7);
        ctx.beginPath();
        ctx.moveTo(gx, sy - r * 0.75);
        ctx.lineTo(gx, sy + r * 0.75);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'oxygen_pocket': {
      // Clean blue breath recovery shimmer rings
      ctx.save();
      const pulse = (timeSec * 0.9 + hold.x * 0.01) % 1;
      ctx.strokeStyle = `rgba(125, 211, 252, ${((1 - pulse) * 0.7).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.9 + pulse * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'volcanic_crust': {
      // Glowing magma fissures underneath volcanic rock
      ctx.save();
      const glow = 0.55 + 0.45 * Math.sin(timeSec * 5.2 + hold.y * 0.04);
      ctx.strokeStyle = `rgba(249, 115, 22, ${glow.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.55, sy + r * 0.25);
      ctx.lineTo(sx - r * 0.1, sy + r * 0.48);
      ctx.lineTo(sx + r * 0.45, sy + r * 0.18);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'wet_rock':
    case 'sun_frost': {
      const wetness = runtime?.wetness ?? (special === 'wet_rock' ? 0.6 : 0.35);
      if (wetness > 0.15) {
        ctx.save();
        ctx.strokeStyle = `rgba(186, 230, 253, ${(0.35 + wetness * 0.5).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy - 2, r * 0.72, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        // Animated dripping water bead
        const dropT = (timeSec * 1.7 + hold.x * 0.03) % 1;
        ctx.fillStyle = `rgba(125, 211, 252, ${((1 - dropT) * wetness).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx + r * 0.25, sy + r * 0.55 + dropT * 18, 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'overhang': {
      // Pronounced undercut shadow roof
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + r * 0.55, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'cornice': {
      // Sculpted snow overhang crest lip
      ctx.save();
      ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.9, sy - r * 0.25);
      ctx.quadraticCurveTo(sx, sy - r * 0.72, sx + r * 0.95, sy - r * 0.18);
      ctx.lineTo(sx + r * 0.6, sy + r * 0.05);
      ctx.lineTo(sx - r * 0.7, sy + r * 0.02);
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
  const grad = ctx.createRadialGradient(sx, sy - 6, 4, sx, sy - 6, r * 2.1 * pulse);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
  grad.addColorStop(0.6, 'rgba(251, 191, 36, 0.14)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy - 6, r * 2.1 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Flagpole
  const poleX = sx + r * 0.32;
  const poleBaseY = sy - r * 0.2;
  const poleTopY = poleBaseY - 38;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(poleX, poleBaseY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(poleX, poleBaseY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  // Waving 3-stripe alpine pennant flag
  const wave1 = Math.sin(timeSec * 7.2) * 3.5;
  const wave2 = Math.sin(timeSec * 7.2 - 1.3) * 5.0;
  const flagW = 28;
  const stripeH = 5.4;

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
  ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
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
  ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Renders a single climbable hold with unmistakable <0.2s readability across all
 * 5 hold types (`solid`, `loose`, `ice`, `ledge`, `crack`), special cues,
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
  const isSummitHold =
    mountain.holds.length > 0 && mountain.holds[mountain.holds.length - 1].id === hold.id;

  // Broken loose hold scar & respawn ring
  if (runtime?.broken) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.75, r * 0.45, 0, 0, Math.PI * 2);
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

  // Subtle drop shadow directly behind hold for crisp wall separation
  ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
  ctx.beginPath();
  ctx.ellipse(hx + 1.5, hy + r * 0.38, r * 1.04, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional soft breathing guide ring on next recommended hold
  if (isNextRecommended && !isCurrent && approachFactor <= 0.01) {
    const breath = 0.22 + 0.18 * Math.sin(timeSec * 3.4);
    ctx.strokeStyle = `rgba(248, 250, 252, ${breath.toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(hx, hy, r + 6 + Math.sin(timeSec * 3.4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Render the 5 unmistakable hold types
  switch (hold.type) {
    case 'solid': {
      const isBolo = hold.special === 'bolo';
      if (isBolo) {
        // Montserrat rounded conglomerate dome
        const domeGrad = ctx.createRadialGradient(hx - r * 0.3, hy - r * 0.3, 2, hx, hy, r);
        domeGrad.addColorStop(0, '#CBD5E1');
        domeGrad.addColorStop(0.55, '#64748B');
        domeGrad.addColorStop(1, '#334155');
        ctx.fillStyle = domeGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(hx, hy, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Sculpted angular granite/limestone ledge
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(hx - r * 0.96, hy + r * 0.14);
        ctx.lineTo(hx - r * 0.68, hy - r * 0.56);
        ctx.lineTo(hx + r * 0.18, hy - r * 0.64);
        ctx.lineTo(hx + r * 0.92, hy - r * 0.36);
        ctx.lineTo(hx + r * 0.82, hy + r * 0.42);
        ctx.lineTo(hx - r * 0.22, hy + r * 0.56);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp sunlit upper rock facet
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.moveTo(hx - r * 0.66, hy - r * 0.52);
        ctx.lineTo(hx + r * 0.18, hy - r * 0.60);
        ctx.lineTo(hx + r * 0.86, hy - r * 0.34);
        ctx.lineTo(hx + r * 0.32, hy - r * 0.08);
        ctx.lineTo(hx - r * 0.62, hy - r * 0.12);
        ctx.closePath();
        ctx.fill();
      }

      // Crisp chalk grip marks along top lip
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.beginPath();
      ctx.ellipse(hx - r * 0.18, hy - r * 0.34, r * 0.28, r * 0.11, -0.1, 0, Math.PI * 2);
      ctx.ellipse(hx + r * 0.28, hy - r * 0.28, r * 0.22, r * 0.09, 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'loose': {
      // Fractured warm ochre / sandstone block with unmistakable jagged fault lines
      const heat = clamp(crumble, 0, 1);
      ctx.fillStyle = blendHex('#B45309', '#DC2626', heat * 0.55);
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 2.2;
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

      // Ochre sandstone top rim highlight
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.68, hy - r * 0.48);
      ctx.lineTo(hx - r * 0.05, hy - r * 0.38);
      ctx.lineTo(hx + r * 0.32, hy - r * 0.56);
      ctx.lineTo(hx + r * 0.84, hy - r * 0.22);
      ctx.lineTo(hx + r * 0.2, hy - r * 0.06);
      ctx.closePath();
      ctx.fill();

      // Jagged widening fault cracks!
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.8 + heat * 2.4;
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.12, hy - r * 0.44);
      ctx.lineTo(hx + r * 0.06, hy - r * 0.02);
      ctx.lineTo(hx - r * 0.2, hy + r * 0.42);
      ctx.moveTo(hx + r * 0.06, hy - r * 0.02);
      ctx.lineTo(hx + r * 0.52, hy + r * 0.2);
      ctx.stroke();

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
      // Translucent crystalline cyan-white icicle grip
      const iceGrad = ctx.createLinearGradient(hx - r, hy - r, hx + r, hy + r);
      iceGrad.addColorStop(0, '#F0F9FF');
      iceGrad.addColorStop(0.45, '#7DD3FC');
      iceGrad.addColorStop(1, '#0284C7');

      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.94, hy - r * 0.1);
      ctx.lineTo(hx - r * 0.52, hy - r * 0.6);
      ctx.lineTo(hx + r * 0.48, hy - r * 0.58);
      ctx.lineTo(hx + r * 0.95, hy - r * 0.08);
      // Sharp icicle fangs along underside
      ctx.lineTo(hx + r * 0.56, hy + r * 0.65);
      ctx.lineTo(hx + r * 0.22, hy + r * 0.25);
      ctx.lineTo(hx - r * 0.04, hy + r * 0.82);
      ctx.lineTo(hx - r * 0.34, hy + r * 0.28);
      ctx.lineTo(hx - r * 0.68, hy + r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crystalline specular glint lines
      const glint = 0.55 + 0.45 * Math.sin(timeSec * 4.4 + hold.y * 0.05);
      ctx.strokeStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.42, hy - r * 0.36);
      ctx.lineTo(hx + r * 0.1, hy - r * 0.36);
      ctx.moveTo(hx - r * 0.18, hy - r * 0.14);
      ctx.lineTo(hx + r * 0.36, hy - r * 0.14);
      ctx.stroke();
      break;
    }

    case 'ledge': {
      // Wide flat welcoming rest terrace with gentle moss/snow cushion & soft rest glow
      const w = r * 1.32;
      const h = r * 0.48;

      const restGlow = ctx.createRadialGradient(hx, hy - 2, 4, hx, hy, w * 1.15);
      restGlow.addColorStop(0, 'rgba(52, 211, 153, 0.28)');
      restGlow.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = restGlow;
      ctx.beginPath();
      ctx.ellipse(hx, hy, w * 1.15, r * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flat solid rock terrace slab
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(hx - w, hy - h * 0.35);
      ctx.lineTo(hx + w, hy - h * 0.35);
      ctx.lineTo(hx + w * 0.82, hy + h * 1.05);
      ctx.lineTo(hx - w * 0.82, hy + h * 1.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Welcoming warm moss or alpine snow cushion on top of terrace
      const highAlt = hold.y > mountain.summitY * 0.65;
      ctx.fillStyle = highAlt ? '#E2E8F0' : '#34D399';
      ctx.beginPath();
      ctx.roundRect(hx - w * 0.96, hy - h * 0.72, w * 1.92, h * 0.62, 4);
      ctx.fill();
      ctx.fillStyle = highAlt ? '#FFFFFF' : '#A7F3D0';
      ctx.fillRect(hx - w * 0.72, hy - h * 0.62, w * 1.44, 2.2);
      break;
    }

    case 'crack': {
      // Vertical rock fissure with metallic piton/carabiner checkpoint anchor!
      const clipped = runtime?.clipped ?? false;

      if (clipped) {
        const glow = ctx.createRadialGradient(hx, hy, 4, hx, hy, r * 1.55);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
        glow.addColorStop(0.6, 'rgba(16, 185, 129, 0.22)');
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(hx, hy, r * 1.55, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vertical sculpted granite block
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(hx - r * 0.76, hy - r * 0.92, r * 1.52, r * 1.84, 6);
      ctx.fill();
      ctx.stroke();

      // Deep vertical fissure groove
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - 1, hy - r * 0.74);
      ctx.lineTo(hx + 2, hy - r * 0.1);
      ctx.lineTo(hx - 1.5, hy + r * 0.74);
      ctx.stroke();

      // Metallic piton head + carabiner ring
      const anchorColor = clipped ? '#FBBF24' : '#CBD5E1';
      const ringColor = clipped ? '#34D399' : '#94A3B8';

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.roundRect(hx - 6.5, hy - 3.5, 13, 15, 6);
      ctx.stroke();

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(hx - 6.5, hy - 3.5, 13, 15, 6);
      ctx.stroke();

      // Piton pin
      ctx.fillStyle = anchorColor;
      ctx.beginPath();
      ctx.arc(hx, hy - 3.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.stroke();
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

