import { pointHitsFissure } from '../core/physics';
import type { Hold } from '../types/game';
import type { MountainDefinition } from '../types/mountain';
import type { DailyLeaderboardEntry } from '../types/retention';

export function hashString(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DailyModifierSpec {
  label: string;
  windDelta: number;
  hazardDelta: number;
  swapType?: 'loose' | 'ice';
  swapChance?: number;
}

const DAILY_MODIFIERS: DailyModifierSpec[] = [
  { label: 'Viento del Norte', windDelta: 0.14, hazardDelta: 0.06 },
  { label: 'Roca Viva', windDelta: 0, hazardDelta: 0.05, swapType: 'loose', swapChance: 0.12 },
  { label: 'Escarcha Matinal', windDelta: 0.04, hazardDelta: 0.05, swapType: 'ice', swapChance: 0.1 },
  { label: 'Ascenso Exprés', windDelta: -0.05, hazardDelta: 0 },
  { label: 'Cresta Despejada', windDelta: -0.08, hazardDelta: -0.05 },
  { label: 'Brisa Atlántica', windDelta: 0.1, hazardDelta: 0.04 },
];

const DAILY_CLIMBERS_POOL: { name: string; countryCode: string; skillFactor: number }[] = [
  { name: 'Lucía M.', countryCode: 'ES', skillFactor: 0.78 },
  { name: 'Mateo G.', countryCode: 'ES', skillFactor: 0.84 },
  { name: 'Clara V.', countryCode: 'FR', skillFactor: 0.81 },
  { name: 'Lukas B.', countryCode: 'CH', skillFactor: 0.74 },
  { name: 'Matteo R.', countryCode: 'IT', skillFactor: 0.88 },
  { name: 'Anja K.', countryCode: 'SI', skillFactor: 0.82 },
  { name: 'Callum M.', countryCode: 'UK', skillFactor: 0.93 },
  { name: 'Iker E.', countryCode: 'ES', skillFactor: 0.86 },
  { name: 'Sofía R.', countryCode: 'ES', skillFactor: 0.91 },
  { name: 'Jonas H.', countryCode: 'DE', skillFactor: 0.97 },
  { name: 'Nerea A.', countryCode: 'ES', skillFactor: 1.04 },
  { name: 'Hugo D.', countryCode: 'FR', skillFactor: 1.12 },
];

export interface DailyClimbBuild {
  mountain: MountainDefinition;
  dailyTitle: string;
  modifierLabel: string;
  seed: number;
}

export function buildDailyClimbMountain(
  mountains: MountainDefinition[],
  dateKey: string
): DailyClimbBuild {
  if (mountains.length === 0) {
    throw new Error('Se requiere al menos una montaña para generar el Ascenso Diario.');
  }

  const seed = hashString(`cimas-daily:${dateKey}`);
  const rng = mulberry32(seed);

  const mountainIndex = Math.floor(rng() * mountains.length);
  const base = mountains[mountainIndex];
  const modifier = DAILY_MODIFIERS[Math.floor(rng() * DAILY_MODIFIERS.length)];

  // Identifica la presa de salida y la de cumbre para mantener la ruta 100% alcanzable
  let minY = Infinity;
  let maxY = -Infinity;
  for (const h of base.holds) {
    if (h.y < minY) minY = h.y;
    if (h.y > maxY) maxY = h.y;
  }

  const remixedHolds: Hold[] = base.holds.map((hold) => {
    const isStart = hold.y <= minY + 1;
    const isSummit = hold.y >= maxY - 1 || hold.y >= base.summitY - 5;

    if (isStart || isSummit) {
      return { ...hold };
    }

    const dx = Math.round((rng() * 2 - 1) * 18);
    const dy = Math.round((rng() * 2 - 1) * 6);
    let nextX = Math.max(48, Math.min(372, hold.x + dx));
    let nextY = Math.max(minY + 18, Math.min(base.summitY - 18, hold.y + dy));
    if (pointHitsFissure(nextX, nextY, base.fissures, hold.radius + 10)) {
      nextX = hold.x;
      nextY = hold.y;
    }

    let nextType = hold.type;
    let nextCrumble = hold.crumbleTime;
    if (
      modifier.swapType &&
      modifier.swapChance &&
      hold.type === 'solid' &&
      !hold.collectibleId &&
      rng() < modifier.swapChance
    ) {
      nextType = modifier.swapType;
      if (nextType === 'loose' && nextCrumble === undefined) {
        nextCrumble = 1.75;
      }
    }

    return {
      ...hold,
      x: nextX,
      y: nextY,
      type: nextType,
      crumbleTime: nextCrumble,
    };
  });

  const remixedMountain: MountainDefinition = {
    ...base,
    palette: { ...base.palette },
    silhouetteProfile: [...base.silhouetteProfile],
    sections: base.sections.map((section) => ({
      ...section,
      windBase: Number(
        Math.max(-1, Math.min(1, section.windBase + modifier.windDelta)).toFixed(2)
      ),
      hazardIntensity: Number(
        Math.max(0, Math.min(1, section.hazardIntensity + modifier.hazardDelta)).toFixed(2)
      ),
    })),
    landmarks: base.landmarks.map((lm) => ({ ...lm })),
    fauna: base.fauna.map((f) => ({ ...f, yRange: [f.yRange[0], f.yRange[1]] })),
    collectibles: base.collectibles.map((c) => ({ ...c })),
    holds: remixedHolds,
    fissures: base.fissures?.map((f) => ({ ...f })),
    summitReward: {
      ...base.summitReward,
      flagColors: [...base.summitReward.flagColors] as [string, string, string],
    },
  };

  return {
    mountain: remixedMountain,
    dailyTitle: `Ascenso Diario · ${base.name}`,
    modifierLabel: modifier.label,
    seed,
  };
}

export function getDailyLeaderboard(
  dateKey: string,
  mountain: MountainDefinition,
  playerEntry?: { name: string; timeSec: number; falls: number }
): DailyLeaderboardEntry[] {
  const seed = hashString(`cimas-daily-lb:${dateKey}:${mountain.id}`);
  const rng = mulberry32(seed);

  // Mezcla determinista del grupo de escaladores europeos
  const shuffled = [...DAILY_CLIMBERS_POOL];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const chosen = shuffled.slice(0, 10);
  const baseTime = Math.max(45, mountain.estimatedTimeSec || 100);

  const entries: DailyLeaderboardEntry[] = chosen.map((climber) => {
    const jitter = 0.88 + rng() * 0.28;
    const timeSec = Number(Math.max(25, baseTime * climber.skillFactor * jitter).toFixed(2));
    const falls =
      climber.skillFactor < 0.85
        ? rng() < 0.72
          ? 0
          : 1
        : Math.floor(rng() * 3);

    return {
      rank: 0,
      name: climber.name,
      countryCode: climber.countryCode,
      timeSec,
      falls,
      isPlayer: false,
    };
  });

  if (playerEntry) {
    entries.push({
      rank: 0,
      name: playerEntry.name.trim() || 'Montañero',
      countryCode: 'ES',
      timeSec: Number(Math.max(1, playerEntry.timeSec).toFixed(2)),
      falls: Math.max(0, Math.floor(playerEntry.falls)),
      isPlayer: true,
    });
  }

  entries.sort((a, b) => {
    if (a.timeSec !== b.timeSec) return a.timeSec - b.timeSec;
    if (a.falls !== b.falls) return a.falls - b.falls;
    if (a.isPlayer && !b.isPlayer) return -1;
    if (!a.isPlayer && b.isPlayer) return 1;
    return a.name.localeCompare(b.name);
  });

  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
