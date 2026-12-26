import type { SaveData, SeasonRewardNode, SeasonState } from '../types/retention';

export const CURRENT_SEASON_ID = 'season_1_nieves';
export const CURRENT_SEASON_NAME = 'Temporada 1: Nieves y Cumbres de Europa';
export const CURRENT_SEASON_ENDS_ISO = '2027-03-31T23:59:59.000Z';

// 10 hitos 100% gratuitos por progresión de habilidad (cero pay-to-win)
export const SEASON_TRACK: Omit<SeasonRewardNode, 'claimed'>[] = [
  {
    level: 1,
    xpRequired: 100,
    rewardType: 'coins',
    rewardId: 'coins_80',
    label: '80 monedas de expedición',
  },
  {
    level: 2,
    xpRequired: 250,
    rewardType: 'coins',
    rewardId: 'coins_120',
    label: '120 monedas de expedición',
  },
  {
    level: 3,
    xpRequired: 450,
    rewardType: 'chalk',
    rewardId: 'chalk_emerald',
    label: 'Magnesio: Musgo de Picos',
  },
  {
    level: 4,
    xpRequired: 700,
    rewardType: 'coins',
    rewardId: 'coins_150',
    label: '150 monedas de expedición',
  },
  {
    level: 5,
    xpRequired: 1000,
    rewardType: 'outfit',
    rewardId: 'outfit_pirineos',
    label: 'Traje: Cresta Pirenaica',
  },
  {
    level: 6,
    xpRequired: 1350,
    rewardType: 'coins',
    rewardId: 'coins_200',
    label: '200 monedas de expedición',
  },
  {
    level: 7,
    xpRequired: 1750,
    rewardType: 'gear',
    rewardId: 'gear_ferrata',
    label: 'Equipo: Clavija de Triglav',
  },
  {
    level: 8,
    xpRequired: 2200,
    rewardType: 'flag',
    rewardId: 'flag_temporada1',
    label: 'Banderín: Nieves S1',
  },
  {
    level: 9,
    xpRequired: 2700,
    rewardType: 'coins',
    rewardId: 'coins_300',
    label: '300 monedas de expedición',
  },
  {
    level: 10,
    xpRequired: 3300,
    rewardType: 'outfit',
    rewardId: 'outfit_aurora',
    label: 'Traje: Cumbre Dorada',
  },
];

export function createDefaultSeasonState(): SeasonState {
  return {
    seasonId: CURRENT_SEASON_ID,
    seasonName: CURRENT_SEASON_NAME,
    endsIso: CURRENT_SEASON_ENDS_ISO,
    xp: 0,
    claimedLevels: [],
  };
}

export function getSeasonNodes(season: SeasonState): SeasonRewardNode[] {
  const claimedSet = new Set(season.claimedLevels);
  return SEASON_TRACK.map((node) => ({
    ...node,
    claimed: claimedSet.has(node.level),
  }));
}

function parseCoinRewardId(rewardId: string): number {
  const match = /^coins_(\d+)$/.exec(rewardId);
  return match ? Number(match[1]) : 100;
}

export function claimSeasonNode(
  save: SaveData,
  level: number
): { ok: boolean; rewardLabel?: string } {
  const node = SEASON_TRACK.find((n) => n.level === level);
  if (!node) {
    return { ok: false };
  }

  if (save.season.claimedLevels.includes(level)) {
    return { ok: false };
  }

  if (save.season.xp < node.xpRequired) {
    return { ok: false };
  }

  save.season.claimedLevels.push(level);

  if (node.rewardType === 'coins') {
    save.coins += parseCoinRewardId(node.rewardId);
  } else {
    if (!save.ownedItemIds.includes(node.rewardId)) {
      save.ownedItemIds.push(node.rewardId);
    }
    if (node.rewardType === 'flag' && !save.unlockedFlags.includes(node.rewardId)) {
      save.unlockedFlags.push(node.rewardId);
    }
  }

  return { ok: true, rewardLabel: node.label };
}
