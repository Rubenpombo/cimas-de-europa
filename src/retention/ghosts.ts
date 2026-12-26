import type { GhostFrame, GhostRun, Hold } from '../types/game';
import type { MountainDefinition } from '../types/mountain';
import { hashString, mulberry32 } from './dailyClimb';

const GHOST_CODE_PREFIX = 'CIMAS1:';
const MAX_ENCODED_KEYFRAMES = 60;
const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const BASE64URL_LOOKUP = new Uint8Array(128).fill(255);
for (let i = 0; i < BASE64URL_ALPHABET.length; i++) {
  BASE64URL_LOOKUP[BASE64URL_ALPHABET.charCodeAt(i)] = i;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    out += BASE64URL_ALPHABET[(b0 >> 2) & 0x3f];
    out += BASE64URL_ALPHABET[((b0 & 0x03) << 4) | ((b1 >> 4) & 0x0f)];
    if (hasB1) {
      out += BASE64URL_ALPHABET[((b1 & 0x0f) << 2) | ((b2 >> 6) & 0x03)];
    }
    if (hasB2) {
      out += BASE64URL_ALPHABET[b2 & 0x3f];
    }
  }
  return out;
}

function base64UrlToBytes(str: string): Uint8Array | null {
  const clean = str.replace(/=+$/, '');
  if (clean.length === 0 || clean.length % 4 === 1) {
    return null;
  }

  const outLen = Math.floor((clean.length * 3) / 4);
  const out = new Uint8Array(outLen);
  let outIdx = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const c0 = clean.charCodeAt(i);
    const c1 = clean.charCodeAt(i + 1);
    const c2 = i + 2 < clean.length ? clean.charCodeAt(i + 2) : -1;
    const c3 = i + 3 < clean.length ? clean.charCodeAt(i + 3) : -1;

    if (c0 >= 128 || c1 >= 128) return null;
    const v0 = BASE64URL_LOOKUP[c0];
    const v1 = BASE64URL_LOOKUP[c1];
    if (v0 === 255 || v1 === 255) return null;

    let v2 = 0;
    if (c2 !== -1) {
      if (c2 >= 128 || BASE64URL_LOOKUP[c2] === 255) return null;
      v2 = BASE64URL_LOOKUP[c2];
    }

    let v3 = 0;
    if (c3 !== -1) {
      if (c3 >= 128 || BASE64URL_LOOKUP[c3] === 255) return null;
      v3 = BASE64URL_LOOKUP[c3];
    }

    out[outIdx++] = (v0 << 2) | (v1 >> 4);
    if (c2 !== -1 && outIdx < outLen) {
      out[outIdx++] = ((v1 & 0x0f) << 4) | (v2 >> 2);
    }
    if (c3 !== -1 && outIdx < outLen) {
      out[outIdx++] = ((v2 & 0x03) << 6) | v3;
    }
  }

  return out;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function downsampleFrames(frames: GhostFrame[], maxCount: number): GhostFrame[] {
  if (frames.length <= maxCount) {
    return frames;
  }
  const result: GhostFrame[] = [];
  const lastIdx = frames.length - 1;
  for (let i = 0; i < maxCount; i++) {
    const idx = Math.round((i / (maxCount - 1)) * lastIdx);
    result.push(frames[idx]);
  }
  return result;
}

interface CompactGhostPayload {
  v: 1;
  i: string;
  n: string;
  m: string;
  d: string;
  t: number;
  c: string;
  f: [number, number, number, GhostFrame['state']][];
}

export function encodeGhostCode(ghost: GhostRun): string {
  const sampled = downsampleFrames(ghost.frames, MAX_ENCODED_KEYFRAMES);
  const payload: CompactGhostPayload = {
    v: 1,
    i: ghost.id.slice(0, 40),
    n: ghost.playerName.slice(0, 28),
    m: ghost.mountainId.slice(0, 32),
    d: ghost.dateIso.slice(0, 32),
    t: round2(ghost.timeSec),
    c: ghost.outfitColor.slice(0, 16),
    f: sampled.map((fr) => [round2(fr.t), Math.round(fr.x), Math.round(fr.y), fr.state]),
  };

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return `${GHOST_CODE_PREFIX}${bytesToBase64Url(bytes)}`;
}

function isValidGhostState(value: unknown): value is GhostFrame['state'] {
  return value === 'h' || value === 'a' || value === 'f' || value === 's';
}

export function decodeGhostCode(code: string): GhostRun | null {
  if (typeof code !== 'string') return null;
  const trimmed = code.trim();
  if (!trimmed.startsWith(GHOST_CODE_PREFIX)) return null;

  const encoded = trimmed.slice(GHOST_CODE_PREFIX.length);
  if (!encoded) return null;

  try {
    const bytes = base64UrlToBytes(encoded);
    if (!bytes) return null;

    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return null;

    const obj = parsed as Partial<CompactGhostPayload>;
    if (obj.v !== 1) return null;
    if (
      typeof obj.n !== 'string' ||
      typeof obj.m !== 'string' ||
      typeof obj.t !== 'number' ||
      !Number.isFinite(obj.t) ||
      obj.t <= 0
    ) {
      return null;
    }

    if (!Array.isArray(obj.f) || obj.f.length < 2) {
      return null;
    }

    const frames: GhostFrame[] = [];
    for (const tuple of obj.f) {
      if (!Array.isArray(tuple) || tuple.length !== 4) return null;
      const [t, x, y, state] = tuple;
      if (
        typeof t !== 'number' ||
        !Number.isFinite(t) ||
        t < 0 ||
        typeof x !== 'number' ||
        !Number.isFinite(x) ||
        typeof y !== 'number' ||
        !Number.isFinite(y) ||
        !isValidGhostState(state)
      ) {
        return null;
      }
      frames.push({ t, x, y, state });
    }

    frames.sort((a, b) => a.t - b.t);

    return {
      id: typeof obj.i === 'string' && obj.i ? obj.i : `friend_${hashString(trimmed)}`,
      playerName: obj.n.trim() || 'Cordada Amiga',
      mountainId: obj.m,
      dateIso: typeof obj.d === 'string' && obj.d ? obj.d : new Date().toISOString(),
      timeSec: round2(obj.t),
      outfitColor: typeof obj.c === 'string' && obj.c ? obj.c : '#3aa6c8',
      frames,
      isFriend: true,
    };
  } catch {
    return null;
  }
}

const RIVAL_PROFILES = [
  { name: 'Guía Lucía (ES)', color: '#d9483b' },
  { name: 'Guía Lukas (CH)', color: '#3aa6c8' },
  { name: 'Guía Clara (FR)', color: '#e07a5f' },
  { name: 'Guía Matteo (IT)', color: '#2f6f5e' },
  { name: 'Guía Anja (SI)', color: '#5c4b7d' },
  { name: 'Guía Iker (ES)', color: '#d4a017' },
];

function selectClimbingPath(mountain: MountainDefinition, rng: () => number): Hold[] {
  if (mountain.holds.length === 0) {
    return [
      { id: 'start', x: 210, y: 40, type: 'solid', radius: 26, branch: 'main' },
      { id: 'summit', x: 210, y: mountain.summitY || 1200, type: 'ledge', radius: 30, branch: 'main' },
    ];
  }

  const sorted = [...mountain.holds].sort((a, b) => a.y - b.y);
  const path: Hold[] = [sorted[0]];
  const summitHold = sorted[sorted.length - 1];

  let current = sorted[0];
  while (current.id !== summitHold.id) {
    const candidates = sorted.filter(
      (h) => h.y > current.y + 35 && h.y <= current.y + 185
    );

    if (candidates.length === 0) {
      // Toma la siguiente presa superior disponible si hay un tramo más largo
      const nextHigher = sorted.find((h) => h.y > current.y);
      if (!nextHigher) break;
      path.push(nextHigher);
      current = nextHigher;
      continue;
    }

    // Prefiere presas alcanzables horizontalmente con ligera preferencia por ruta principal
    let best = candidates[0];
    let bestScore = Infinity;
    for (const c of candidates) {
      const dx = Math.abs(c.x - current.x);
      const dy = c.y - current.y;
      const branchPenalty = c.branch === 'main' ? 0 : c.branch === 'safe' ? 12 : 20;
      const distPenalty = Math.abs(dy - 110) * 0.7 + dx * 0.65;
      const noise = rng() * 22;
      const score = distPenalty + branchPenalty + noise;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }

    path.push(best);
    current = best;
  }

  if (path[path.length - 1].id !== summitHold.id) {
    path.push(summitHold);
  }

  return path;
}

export function generateRivalGhost(mountain: MountainDefinition): GhostRun {
  const seed = hashString(`cimas-rival-ghost:${mountain.id}`);
  const rng = mulberry32(seed);
  const profile = RIVAL_PROFILES[seed % RIVAL_PROFILES.length];

  const path = selectClimbingPath(mountain, rng);
  const targetTime = round2(Math.max(45, (mountain.estimatedTimeSec || 95) * (0.94 + rng() * 0.14)));

  const hops = Math.max(1, path.length - 1);
  const weights: number[] = [];
  let totalWeight = 0;
  for (let i = 0; i < hops; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const pauseFactor = a.type === 'ledge' ? 1.25 : 1.0;
    const w = Math.max(40, dist) * pauseFactor * (0.9 + rng() * 0.25);
    weights.push(w);
    totalWeight += w;
  }

  const frames: GhostFrame[] = [];
  let elapsed = 0;

  frames.push({
    t: 0,
    x: Math.round(path[0].x),
    y: Math.round(path[0].y),
    state: 'h',
  });

  for (let i = 0; i < hops; i++) {
    const a = path[i];
    const b = path[i + 1];
    const hopDuration = (weights[i] / totalWeight) * targetTime;
    const hangDur = hopDuration * 0.34;
    const airDur = hopDuration - hangDur;

    // Pausa de apuntado colgado en la presa A
    const launchT = elapsed + hangDur;
    frames.push({
      t: round2(launchT),
      x: Math.round(a.x),
      y: Math.round(a.y),
      state: 'h',
    });

    // Arco parabólico aéreo de A hacia B
    const apexBoost = Math.min(48, Math.max(18, Math.abs(b.y - a.y) * 0.25 + 16));
    for (const frac of [0.35, 0.72]) {
      const fx = a.x + (b.x - a.x) * frac;
      const linearY = a.y + (b.y - a.y) * frac;
      const parabola = 4 * frac * (1 - frac) * apexBoost;
      frames.push({
        t: round2(launchT + airDur * frac),
        x: Math.round(fx),
        y: Math.round(linearY + parabola),
        state: 'a',
      });
    }

    elapsed += hopDuration;
    const isLast = i === hops - 1;
    frames.push({
      t: round2(isLast ? targetTime : elapsed),
      x: Math.round(b.x),
      y: Math.round(b.y),
      state: isLast ? 's' : 'h',
    });
  }

  return {
    id: `rival_${mountain.id}`,
    playerName: profile.name,
    mountainId: mountain.id,
    dateIso: '2026-01-01T08:00:00.000Z',
    timeSec: targetTime,
    outfitColor: profile.color,
    frames,
    isFriend: false,
  };
}

export function sampleGhostAtTime(
  ghost: GhostRun,
  t: number
): { x: number; y: number; state: string; finished: boolean } {
  const frames = ghost.frames;
  if (frames.length === 0) {
    return { x: 210, y: 0, state: 'h', finished: true };
  }

  const first = frames[0];
  if (t <= first.t) {
    return { x: first.x, y: first.y, state: first.state, finished: false };
  }

  const last = frames[frames.length - 1];
  if (t >= last.t || t >= ghost.timeSec) {
    return { x: last.x, y: last.y, state: last.state, finished: true };
  }

  // Búsqueda binaria del segmento [lo, lo + 1] que contiene t
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const prev = frames[lo];
  const next = frames[lo + 1];
  const span = next.t - prev.t;
  const alpha = span > 0 ? Math.max(0, Math.min(1, (t - prev.t) / span)) : 0;

  return {
    x: prev.x + (next.x - prev.x) * alpha,
    y: prev.y + (next.y - prev.y) * alpha,
    state: prev.state,
    finished: false,
  };
}
