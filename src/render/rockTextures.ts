import type { MountainDefinition } from '../types/mountain';

export type RockGeologyKind =
  | 'conglomerate'
  | 'granite'
  | 'limestone'
  | 'dolomite'
  | 'volcanic'
  | 'schist';

export interface RockTextureSet {
  geology: RockGeologyKind;
  pattern: CanvasPattern | null;
  tileSize: number;
}

const TILE_SIZE = 192;
const patternCache = new Map<string, RockTextureSet>();

/**
 * Maps each of the 14 iconic European mountains to its authentic real-world rock geology.
 */
export function getMountainGeology(mountainId: string): RockGeologyKind {
  switch (mountainId) {
    case 'montserrat':
      return 'conglomerate';
    case 'penalara':
    case 'aneto':
    case 'mont-blanc':
    case 'matterhorn':
      return 'granite';
    case 'pedraforca':
    case 'naranjo':
    case 'triglav':
    case 'eiger':
      return 'limestone';
    case 'tre-cime':
      return 'dolomite';
    case 'teide':
    case 'etna':
      return 'volcanic';
    case 'mulhacen':
    case 'ben-nevis':
      return 'schist';
    default:
      return 'granite';
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return { r: 100, g: 110, b: 120 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(c: { r: number; g: number; b: number }, a: number): string {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${a.toFixed(3)})`;
}

/**
 * Generates a tileable offscreen CanvasPattern with micro-mineral speckle,
 * rock joints, bedding lines, and geological inclusions tailored to each mountain.
 * Safe in headless/mock test environments (returns pattern: null if unavailable).
 */
export function getRockTextureSet(
  ctx: CanvasRenderingContext2D,
  mountain: MountainDefinition
): RockTextureSet {
  const geology = getMountainGeology(mountain.id);
  const key = `${mountain.id}:${geology}`;
  const cached = patternCache.get(key);
  if (cached) return cached;

  if (
    typeof document === 'undefined' ||
    typeof ctx.createPattern !== 'function'
  ) {
    const fallback: RockTextureSet = { geology, pattern: null, tileSize: TILE_SIZE };
    patternCache.set(key, fallback);
    return fallback;
  }

  try {
    const tile = document.createElement('canvas');
    tile.width = TILE_SIZE;
    tile.height = TILE_SIZE;
    const tctx = tile.getContext('2d');
    if (!tctx) {
      const fallback: RockTextureSet = { geology, pattern: null, tileSize: TILE_SIZE };
      patternCache.set(key, fallback);
      return fallback;
    }

    const rand = mulberry32(hashId(key) ^ 0x9e3779b9);
    const base = hexToRgb(mountain.palette.rockBase);
    const shadow = hexToRgb(mountain.palette.rockShadow);
    const light = hexToRgb(mountain.palette.rockHighlight);
    const dust = hexToRgb(mountain.palette.snowOrDust);

    // Helper to draw seamlessly across tile wrap boundaries
    const drawWrapped = (fn: (ox: number, oy: number) => void) => {
      for (let ox = -TILE_SIZE; ox <= TILE_SIZE; ox += TILE_SIZE) {
        for (let oy = -TILE_SIZE; oy <= TILE_SIZE; oy += TILE_SIZE) {
          fn(ox, oy);
        }
      }
    };

    // 1. Subtle mineral noise speckle (micro-grain across all geologies)
    const grainCount = geology === 'granite' ? 760 : geology === 'volcanic' ? 680 : 540;
    for (let i = 0; i < grainCount; i++) {
      const x = rand() * TILE_SIZE;
      const y = rand() * TILE_SIZE;
      const r = 0.6 + rand() * (geology === 'granite' ? 1.55 : 1.35);
      const tone = rand();
      if (tone < 0.45) {
        tctx.fillStyle = rgba(shadow, 0.11 + rand() * 0.14);
      } else if (tone < 0.82) {
        tctx.fillStyle = rgba(light, 0.08 + rand() * 0.11);
      } else {
        tctx.fillStyle = rgba(dust, 0.06 + rand() * 0.09);
      }
      tctx.fillRect(x, y, r, r);
    }

    // 2. Geology-specific macro mineral features
    switch (geology) {
      case 'conglomerate': {
        // Montserrat: rounded river cobbles & pebbles embedded in sedimentary cement
        for (let i = 0; i < 42; i++) {
          const cx = rand() * TILE_SIZE;
          const cy = rand() * TILE_SIZE;
          const rx = 4 + rand() * 11;
          const ry = rx * (0.65 + rand() * 0.35);
          const rot = (rand() - 0.5) * 0.7;
          const isLight = rand() > 0.46;

          drawWrapped((ox, oy) => {
            tctx.save();
            tctx.translate(cx + ox, cy + oy);
            tctx.rotate(rot);

            // Recessed cobble socket shadow
            tctx.fillStyle = rgba(shadow, 0.24);
            tctx.beginPath();
            tctx.ellipse(1.2, 1.5, rx, ry, 0, 0, Math.PI * 2);
            tctx.fill();

            // Rounded cobble stone body
            tctx.fillStyle = isLight ? rgba(light, 0.14) : rgba(base, 0.18);
            tctx.beginPath();
            tctx.ellipse(0, 0, rx * 0.92, ry * 0.9, 0, 0, Math.PI * 2);
            tctx.fill();

            // Upper sunlit crescent on pebble
            tctx.strokeStyle = rgba(light, 0.2);
            tctx.lineWidth = 1;
            tctx.beginPath();
            tctx.ellipse(0, 0, rx * 0.86, ry * 0.82, 0, Math.PI * 1.1, Math.PI * 1.85);
            tctx.stroke();

            tctx.restore();
          });
        }
        break;
      }

      case 'granite': {
        // Interlocking angular fracture planes & crisp quartz/mica glints
        for (let i = 0; i < 18; i++) {
          const x = rand() * TILE_SIZE;
          const y = rand() * TILE_SIZE;
          const w = 18 + rand() * 34;
          const h = 16 + rand() * 32;
          const bright = rand() > 0.52;
          drawWrapped((ox, oy) => {
            tctx.fillStyle = bright ? rgba(light, 0.08) : rgba(shadow, 0.13);
            tctx.beginPath();
            tctx.moveTo(x + ox, y + oy);
            tctx.lineTo(x + ox + w * 0.7, y + oy - h * 0.2);
            tctx.lineTo(x + ox + w, y + oy + h * 0.55);
            tctx.lineTo(x + ox + w * 0.25, y + oy + h);
            tctx.closePath();
            tctx.fill();
          });
        }
        // Crisp angular granite joint cracks
        tctx.lineCap = 'round';
        for (let i = 0; i < 14; i++) {
          const x0 = rand() * TILE_SIZE;
          const y0 = rand() * TILE_SIZE;
          const vertical = rand() > 0.4;
          const dx1 = vertical ? (rand() - 0.5) * 14 : 18 + rand() * 26;
          const dy1 = vertical ? 20 + rand() * 30 : (rand() - 0.5) * 14;
          const dx2 = dx1 + (vertical ? (rand() - 0.5) * 12 : 16 + rand() * 22);
          const dy2 = dy1 + (vertical ? 18 + rand() * 26 : (rand() - 0.5) * 12);
          drawWrapped((ox, oy) => {
            tctx.strokeStyle = rgba(light, 0.13);
            tctx.lineWidth = 1;
            tctx.beginPath();
            tctx.moveTo(x0 + ox + 1, y0 + oy + 0.8);
            tctx.lineTo(x0 + ox + dx1 + 1, y0 + oy + dy1 + 0.8);
            tctx.lineTo(x0 + ox + dx2 + 1, y0 + oy + dy2 + 0.8);
            tctx.stroke();

            tctx.strokeStyle = rgba(shadow, 0.28);
            tctx.lineWidth = 1.1;
            tctx.beginPath();
            tctx.moveTo(x0 + ox, y0 + oy);
            tctx.lineTo(x0 + ox + dx1, y0 + oy + dy1);
            tctx.lineTo(x0 + ox + dx2, y0 + oy + dy2);
            tctx.stroke();
          });
        }
        // Quartz sparkle specks
        for (let i = 0; i < 70; i++) {
          tctx.fillStyle = rgba(dust, 0.14 + rand() * 0.14);
          tctx.fillRect(rand() * TILE_SIZE, rand() * TILE_SIZE, 1.1, 1.1);
        }
        break;
      }

      case 'limestone': {
        // Organic discontinuous karst bedding seams, subtle weathered ledges & irregular pockets
        for (let i = 0; i < 16; i++) {
          const x0 = rand() * TILE_SIZE;
          const y0 = rand() * TILE_SIZE;
          const segW = 36 + rand() * 78;
          const dy1 = (rand() - 0.5) * 9;
          const dy2 = dy1 + (rand() - 0.5) * 8;
          drawWrapped((ox, oy) => {
            tctx.strokeStyle = rgba(shadow, 0.17);
            tctx.lineWidth = 1.0 + rand() * 0.9;
            tctx.lineCap = 'round';
            tctx.beginPath();
            tctx.moveTo(x0 + ox, y0 + oy);
            tctx.lineTo(x0 + ox + segW * 0.48, y0 + oy + dy1);
            tctx.lineTo(x0 + ox + segW, y0 + oy + dy2);
            tctx.stroke();

            tctx.strokeStyle = rgba(light, 0.13);
            tctx.lineWidth = 0.8;
            tctx.beginPath();
            tctx.moveTo(x0 + ox, y0 + oy - 1.2);
            tctx.lineTo(x0 + ox + segW * 0.48, y0 + oy + dy1 - 1.2);
            tctx.lineTo(x0 + ox + segW, y0 + oy + dy2 - 1.2);
            tctx.stroke();
          });
        }
        // Subtle organic vertical fractures & dappled karst rock blotches
        for (let i = 0; i < 18; i++) {
          const bx = rand() * TILE_SIZE;
          const by = rand() * TILE_SIZE;
          const rx = 8 + rand() * 18;
          const ry = 5 + rand() * 12;
          drawWrapped((ox, oy) => {
            tctx.fillStyle = rand() > 0.5 ? rgba(shadow, 0.08) : rgba(light, 0.06);
            tctx.beginPath();
            tctx.ellipse(bx + ox, by + oy, rx, ry, (rand() - 0.5) * 0.8, 0, Math.PI * 2);
            tctx.fill();
          });
        }
        // Small weathered solution pockets & micro-fissures
        for (let i = 0; i < 24; i++) {
          const px = rand() * TILE_SIZE;
          const py = rand() * TILE_SIZE;
          const pr = 1.2 + rand() * 2.8;
          tctx.fillStyle = rgba(shadow, 0.22);
          tctx.beginPath();
          tctx.ellipse(px, py, pr * 1.25, pr * 0.72, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
          tctx.fill();
        }
        break;
      }

      case 'dolomite': {
        // Organic vertical Dolomite pillar fractures & weathered pale rock patches
        for (let i = 0; i < 16; i++) {
          const x = rand() * TILE_SIZE;
          const y0 = rand() * TILE_SIZE;
          const len = 34 + rand() * 64;
          const drift = (rand() - 0.5) * 8;
          drawWrapped((ox, oy) => {
            tctx.strokeStyle = rgba(shadow, 0.22);
            tctx.lineWidth = 1.05;
            tctx.lineCap = 'round';
            tctx.beginPath();
            tctx.moveTo(x + ox, y0 + oy);
            tctx.lineTo(x + ox + drift * 0.5, y0 + oy + len * 0.5);
            tctx.lineTo(x + ox + drift, y0 + oy + len);
            tctx.stroke();

            tctx.strokeStyle = rgba(light, 0.13);
            tctx.lineWidth = 0.85;
            tctx.beginPath();
            tctx.moveTo(x + ox + 1.2, y0 + oy);
            tctx.lineTo(x + ox + drift * 0.5 + 1.2, y0 + oy + len * 0.5);
            tctx.lineTo(x + ox + drift + 1.2, y0 + oy + len);
            tctx.stroke();
          });
        }
        for (let i = 0; i < 14; i++) {
          const x = rand() * TILE_SIZE;
          const y = rand() * TILE_SIZE;
          const w = 14 + rand() * 26;
          drawWrapped((ox, oy) => {
            tctx.strokeStyle = rgba(light, 0.12);
            tctx.lineWidth = 1.0;
            tctx.beginPath();
            tctx.moveTo(x + ox, y + oy);
            tctx.lineTo(x + ox + w, y + oy + (rand() - 0.5) * 4);
            tctx.stroke();
          });
        }
        break;
      }

      case 'volcanic': {
        // Porous scoria pockmarks + broken angular basalt cracks
        for (let i = 0; i < 95; i++) {
          const px = rand() * TILE_SIZE;
          const py = rand() * TILE_SIZE;
          const pr = 0.9 + rand() * 2.3;
          tctx.fillStyle = rgba(shadow, 0.28);
          tctx.beginPath();
          tctx.arc(px, py, pr, 0, Math.PI * 2);
          tctx.fill();
          tctx.fillStyle = rgba(light, 0.11);
          tctx.beginPath();
          tctx.arc(px - 0.5, py + 0.6, pr * 0.55, 0, Math.PI * 2);
          tctx.fill();
        }
        for (let i = 0; i < 12; i++) {
          const x0 = rand() * TILE_SIZE;
          const y0 = rand() * TILE_SIZE;
          const len = 32 + rand() * 58;
          const d1 = (rand() - 0.5) * 10;
          const d2 = d1 + (rand() - 0.5) * 10;
          drawWrapped((ox, oy) => {
            tctx.strokeStyle = rgba(shadow, 0.22);
            tctx.lineWidth = 1.2;
            tctx.beginPath();
            tctx.moveTo(x0 + ox, y0 + oy);
            tctx.lineTo(x0 + ox + d1, y0 + oy + len * 0.5);
            tctx.lineTo(x0 + ox + d2, y0 + oy + len);
            tctx.stroke();
          });
        }
        break;
      }

      case 'schist': {
        // Discontinuous foliated diagonal slate/mica-schist cleavage + shimmering flecks
        for (let i = 0; i < 18; i++) {
          const x0 = rand() * TILE_SIZE;
          const y0 = rand() * TILE_SIZE;
          const segW = 42 + rand() * 64;
          const slope = 10 + rand() * 14;
          drawWrapped((ox, oy) => {
            tctx.strokeStyle = i % 2 === 0 ? rgba(shadow, 0.2) : rgba(light, 0.11);
            tctx.lineWidth = 1.0 + rand() * 1.1;
            tctx.lineCap = 'round';
            tctx.beginPath();
            tctx.moveTo(x0 + ox, y0 + oy);
            tctx.quadraticCurveTo(
              x0 + ox + segW * 0.5,
              y0 + oy + slope * 0.5 + (rand() - 0.5) * 5,
              x0 + ox + segW,
              y0 + oy + slope
            );
            tctx.stroke();
          });
        }
        // Subtle mica shimmer flecks
        for (let i = 0; i < 55; i++) {
          const x = rand() * TILE_SIZE;
          const y = rand() * TILE_SIZE;
          tctx.fillStyle = rgba(dust, 0.15);
          tctx.fillRect(x, y, 2.0, 0.8);
        }
        break;
      }
    }

    const pattern = ctx.createPattern(tile, 'repeat');
    const result: RockTextureSet = { geology, pattern, tileSize: TILE_SIZE };
    patternCache.set(key, result);
    return result;
  } catch {
    const fallback: RockTextureSet = { geology, pattern: null, tileSize: TILE_SIZE };
    patternCache.set(key, fallback);
    return fallback;
  }
}
