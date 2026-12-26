import type { LeagueEntry, LeagueState, LeagueTierId } from '../types/retention';
import { hashString, mulberry32 } from './dailyClimb';

export interface LeagueTierConfig {
  id: LeagueTierId;
  name: string;
  color: string;
  promoteTop: number;
  demoteBottom: number;
}

export const LEAGUE_TIERS: LeagueTierConfig[] = [
  { id: 'valle', name: 'Liga Valle', color: '#4e9f6d', promoteTop: 4, demoteBottom: 0 },
  { id: 'collado', name: 'Liga Collado', color: '#3b82b6', promoteTop: 3, demoteBottom: 3 },
  { id: 'cresta', name: 'Liga Cresta', color: '#c97b36', promoteTop: 3, demoteBottom: 3 },
  { id: 'glaciar', name: 'Liga Glaciar', color: '#5bb5d5', promoteTop: 3, demoteBottom: 3 },
  { id: 'cumbre', name: 'Liga Cumbre', color: '#e6b422', promoteTop: 0, demoteBottom: 3 },
];

const TIER_POINT_RANGES: Record<LeagueTierId, [number, number]> = {
  valle: [60, 420],
  collado: [180, 760],
  cresta: [380, 1220],
  glaciar: [680, 1820],
  cumbre: [1080, 2600],
};

const EUROPEAN_RIVALS: { name: string; countryCode: string; badgeColor: string }[] = [
  { name: 'Alba F.', countryCode: 'ES', badgeColor: '#d9483b' },
  { name: 'Hugo P.', countryCode: 'FR', badgeColor: '#2c5aa0' },
  { name: 'Lukas M.', countryCode: 'CH', badgeColor: '#c1121f' },
  { name: 'Giulia C.', countryCode: 'IT', badgeColor: '#2f7d4e' },
  { name: 'Maja K.', countryCode: 'SI', badgeColor: '#3aa6c8' },
  { name: 'Ewan R.', countryCode: 'UK', badgeColor: '#4c5b7c' },
  { name: 'Ander Z.', countryCode: 'ES', badgeColor: '#d97706' },
  { name: 'Lena S.', countryCode: 'DE', badgeColor: '#6d597a' },
  { name: 'Tiago V.', countryCode: 'PT', badgeColor: '#1f7a8c' },
  { name: 'Claire B.', countryCode: 'FR', badgeColor: '#b56576' },
  { name: 'Tobias W.', countryCode: 'AT', badgeColor: '#9b2226' },
  { name: 'Elena D.', countryCode: 'ES', badgeColor: '#e07a5f' },
  { name: 'Marco T.', countryCode: 'IT', badgeColor: '#3d5a80' },
  { name: 'Fiona G.', countryCode: 'UK', badgeColor: '#2a9d8f' },
];

function sortLeagueEntries(entries: LeagueEntry[]): LeagueEntry[] {
  return [...entries].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (a.isPlayer && !b.isPlayer) return -1;
    if (!a.isPlayer && b.isPlayer) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function createWeeklyLeague(
  weekKey: string,
  tier: LeagueTierId,
  playerName: string
): LeagueState {
  const rng = mulberry32(hashString(`cimas-league:${weekKey}:${tier}`));
  const [minPts, maxPts] = TIER_POINT_RANGES[tier];

  const pool = [...EUROPEAN_RIVALS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // 11 rivales europeos realistas + el jugador (12 en total)
  const rivals: LeagueEntry[] = pool.slice(0, 11).map((rival, idx) => {
    const normalized = (idx + rng() * 0.85) / 11;
    const points = Math.round((minPts + normalized * (maxPts - minPts)) / 5) * 5;
    return {
      id: `rival_${weekKey}_${tier}_${idx}`,
      name: rival.name,
      countryCode: rival.countryCode,
      points,
      isPlayer: false,
      badgeColor: rival.badgeColor,
    };
  });

  const tierCfg = LEAGUE_TIERS.find((t) => t.id === tier) ?? LEAGUE_TIERS[0];
  const playerEntry: LeagueEntry = {
    id: 'player',
    name: playerName.trim() || 'Montañero',
    countryCode: 'ES',
    points: 0,
    isPlayer: true,
    badgeColor: tierCfg.color,
  };

  return {
    weekKey,
    tier,
    playerPoints: 0,
    entries: sortLeagueEntries([...rivals, playerEntry]),
  };
}

export function addLeaguePoints(
  league: LeagueState,
  points: number,
  playerName: string
): LeagueState {
  const delta = Math.max(0, Math.round(points));
  const nextPoints = league.playerPoints + delta;
  const cleanName = playerName.trim() || 'Montañero';

  let foundPlayer = false;
  const updatedEntries = league.entries.map((entry) => {
    if (entry.isPlayer) {
      foundPlayer = true;
      return {
        ...entry,
        name: cleanName,
        points: nextPoints,
      };
    }
    return { ...entry };
  });

  if (!foundPlayer) {
    const tierCfg = LEAGUE_TIERS.find((t) => t.id === league.tier) ?? LEAGUE_TIERS[0];
    updatedEntries.push({
      id: 'player',
      name: cleanName,
      countryCode: 'ES',
      points: nextPoints,
      isPlayer: true,
      badgeColor: tierCfg.color,
    });
  }

  return {
    ...league,
    playerPoints: nextPoints,
    entries: sortLeagueEntries(updatedEntries),
  };
}

export function syncLeagueWeek(
  league: LeagueState,
  currentWeekKey: string,
  playerName: string
): { league: LeagueState; promoted?: boolean; demoted?: boolean } {
  const cleanName = playerName.trim() || 'Montañero';

  if (league.weekKey === currentWeekKey) {
    return {
      league: {
        ...league,
        entries: sortLeagueEntries(
          league.entries.map((e) => (e.isPlayer ? { ...e, name: cleanName } : { ...e }))
        ),
      },
    };
  }

  const sorted = sortLeagueEntries(league.entries);
  const playerIdx = sorted.findIndex((e) => e.isPlayer);
  const playerRank = playerIdx >= 0 ? playerIdx + 1 : sorted.length;

  const tierIndex = LEAGUE_TIERS.findIndex((t) => t.id === league.tier);
  const safeTierIndex = tierIndex >= 0 ? tierIndex : 0;
  const tierCfg = LEAGUE_TIERS[safeTierIndex];

  let nextTierIndex = safeTierIndex;
  let promoted = false;
  let demoted = false;

  if (
    tierCfg.promoteTop > 0 &&
    playerRank <= tierCfg.promoteTop &&
    league.playerPoints > 0 &&
    safeTierIndex < LEAGUE_TIERS.length - 1
  ) {
    nextTierIndex = safeTierIndex + 1;
    promoted = true;
  } else if (
    tierCfg.demoteBottom > 0 &&
    playerRank > sorted.length - tierCfg.demoteBottom &&
    safeTierIndex > 0
  ) {
    nextTierIndex = safeTierIndex - 1;
    demoted = true;
  }

  const nextLeague = createWeeklyLeague(
    currentWeekKey,
    LEAGUE_TIERS[nextTierIndex].id,
    cleanName
  );

  return {
    league: nextLeague,
    promoted: promoted || undefined,
    demoted: demoted || undefined,
  };
}
