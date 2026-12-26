import type { DailyMission, SaveData } from '../types/retention';
import { hashString, mulberry32 } from './dailyClimb';

interface MissionTemplate {
  kind: DailyMission['kind'];
  targets: number[];
  titleFn: (target: number) => string;
  titleEnFn: (target: number) => string;
  coinsBase: number;
  xpBase: number;
}

const MISSION_TEMPLATES: MissionTemplate[] = [
  {
    kind: 'daily_climb',
    targets: [1],
    titleFn: () => 'Completa el Ascenso Diario',
    titleEnFn: () => 'Complete the Daily Climb',
    coinsBase: 75,
    xpBase: 100,
  },
  {
    kind: 'perfect_grabs',
    targets: [5, 8, 10],
    titleFn: (n) => `Consigue ${n} agarres perfectos`,
    titleEnFn: (n) => `Land ${n} perfect grabs`,
    coinsBase: 55,
    xpBase: 70,
  },
  {
    kind: 'summits',
    targets: [1, 2],
    titleFn: (n) => (n === 1 ? 'Corona 1 cumbre hoy' : `Corona ${n} cumbres hoy`),
    titleEnFn: (n) => (n === 1 ? 'Summit 1 peak today' : `Summit ${n} peaks today`),
    coinsBase: 65,
    xpBase: 85,
  },
  {
    kind: 'altitude_total',
    targets: [1200, 1800, 2400],
    titleFn: (n) => `Escala ${n} m de desnivel acumulado`,
    titleEnFn: (n) => `Climb ${n} m total elevation`,
    coinsBase: 60,
    xpBase: 75,
  },
  {
    kind: 'near_misses',
    targets: [3, 4, 5],
    titleFn: (n) => `Logra ${n} agarres al límite`,
    titleEnFn: (n) => `Pull off ${n} near-miss grabs`,
    coinsBase: 55,
    xpBase: 70,
  },
  {
    kind: 'rest_ledges',
    targets: [4, 6],
    titleFn: (n) => `Recupera aliento en ${n} repisas`,
    titleEnFn: (n) => `Recover on ${n} rest ledges`,
    coinsBase: 45,
    xpBase: 60,
  },
  {
    kind: 'risky_holds',
    targets: [6, 8, 10],
    titleFn: (n) => `Agarra ${n} presas de ruta arriesgada`,
    titleEnFn: (n) => `Use ${n} risky-branch holds`,
    coinsBase: 60,
    xpBase: 80,
  },
];

export function generateDailyMissions(dateKey: string): DailyMission[] {
  const rng = mulberry32(hashString(`cimas-missions:${dateKey}`));

  const pool = [...MISSION_TEMPLATES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Selecciona siempre 3 misiones de distinto tipo para variedad real cada día
  const selected = pool.slice(0, 3);

  return selected.map((tpl, index) => {
    const targetIdx = Math.floor(rng() * tpl.targets.length);
    const target = tpl.targets[targetIdx];
    const tierBoost = targetIdx * 10;

    return {
      id: `mission_${dateKey}_${index}_${tpl.kind}`,
      dateKey,
      kind: tpl.kind,
      title: tpl.titleFn(target),
      titleEn: tpl.titleEnFn(target),
      target,
      progress: 0,
      rewardCoins: tpl.coinsBase + tierBoost,
      rewardXp: tpl.xpBase + tierBoost,
      claimed: false,
    };
  });
}

export function updateMissionProgress(
  missions: DailyMission[],
  event: { kind: DailyMission['kind']; delta: number }
): DailyMission[] {
  const delta = Math.max(0, event.delta);
  if (delta <= 0) {
    return missions.map((m) => ({ ...m }));
  }

  return missions.map((mission) => {
    if (mission.kind !== event.kind || mission.claimed) {
      return { ...mission };
    }
    return {
      ...mission,
      progress: Math.min(mission.target, mission.progress + delta),
    };
  });
}

export function claimMissionReward(
  save: SaveData,
  missionId: string
): { ok: boolean; coins: number; xp: number } {
  const mission = save.dailyMissions.find((m) => m.id === missionId);
  if (!mission || mission.claimed || mission.progress < mission.target) {
    return { ok: false, coins: 0, xp: 0 };
  }

  mission.claimed = true;
  save.coins += mission.rewardCoins;
  save.season.xp += mission.rewardXp;

  return {
    ok: true,
    coins: mission.rewardCoins,
    xp: mission.rewardXp,
  };
}
