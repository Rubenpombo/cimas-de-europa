import type { SaveData } from '../types/retention';
import { DEFAULT_EQUIPPED_IDS } from '../economy/catalog';
import { createWeeklyLeague } from './leagues';
import { generateDailyMissions } from './missions';
import { getNotificationPermission } from './notifications';
import { createDefaultSeasonState } from './seasons';

const STORAGE_KEY = 'cimas_europa_save_v1';
const SAVE_VERSION = 1;
const STARTER_COINS = 120;

export function getUtcDateKey(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createDefaultSave(date: Date = new Date()): SaveData {
  const dateKey = getUtcDateKey(date);
  const weekKey = getIsoWeekKey(date);
  const defaultPlayerName = 'Montañero';

  return {
    version: SAVE_VERSION,
    playerName: defaultPlayerName,
    language: 'es',
    soundEnabled: true,
    hapticsEnabled: true,
    onboardingComplete: false,
    coins: STARTER_COINS,
    adFreePurchased: false,
    rewardedAdsWatchedToday: 0,
    rewardedAdsDateKey: dateKey,
    equippedOutfitId: DEFAULT_EQUIPPED_IDS.outfit,
    equippedChalkId: DEFAULT_EQUIPPED_IDS.chalk,
    equippedGearId: DEFAULT_EQUIPPED_IDS.gear,
    equippedFlagId: DEFAULT_EQUIPPED_IDS.flag,
    ownedItemIds: [
      DEFAULT_EQUIPPED_IDS.outfit,
      DEFAULT_EQUIPPED_IDS.chalk,
      DEFAULT_EQUIPPED_IDS.gear,
      DEFAULT_EQUIPPED_IDS.flag,
    ],
    unlockedPostcards: [],
    unlockedFlags: [DEFAULT_EQUIPPED_IDS.flag],
    spottedFaunaIds: [],
    collectedRelicIds: [],
    seenMountainIntros: [],
    seenMountainSummits: [],
    records: {},
    streak: {
      currentStreak: 0,
      bestStreak: 0,
      lastCompletedDate: null,
      forgivenDayUsedThisWeek: false,
      lastForgivenDate: null,
      forgivenGraceAvailable: true,
    },
    dailyMissions: generateDailyMissions(dateKey),
    dailyClimb: null,
    league: createWeeklyLeague(weekKey, 'valle', defaultPlayerName),
    season: createDefaultSeasonState(),
    ghosts: [],
    notifications: {
      enabled: false,
      permission: getNotificationPermission(),
      dailyClimbReminder: false,
      streakProtectionAlert: false,
      weeklyLeagueSummary: false,
      lastPromptedIso: null,
    },
    stats: {
      totalAltitudeM: 0,
      totalJumps: 0,
      totalPerfectGrabs: 0,
      totalNearMisses: 0,
      totalFalls: 0,
      totalSummits: 0,
    },
  };
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function hydrateSave(rawObj: unknown): SaveData | null {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const candidate = rawObj as Partial<SaveData>;

  if (
    typeof candidate.version !== 'number' ||
    typeof candidate.coins !== 'number' ||
    !Number.isFinite(candidate.coins) ||
    typeof candidate.playerName !== 'string' ||
    !candidate.records ||
    typeof candidate.records !== 'object' ||
    !candidate.streak ||
    typeof candidate.streak !== 'object'
  ) {
    return null;
  }

  const base = createDefaultSave();

  return {
    ...base,
    ...candidate,
    version: SAVE_VERSION,
    coins: Math.max(0, Math.floor(candidate.coins)),
    ownedItemIds: Array.isArray(candidate.ownedItemIds)
      ? Array.from(new Set([...base.ownedItemIds, ...candidate.ownedItemIds]))
      : base.ownedItemIds,
    unlockedPostcards: Array.isArray(candidate.unlockedPostcards)
      ? [...candidate.unlockedPostcards]
      : base.unlockedPostcards,
    unlockedFlags: Array.isArray(candidate.unlockedFlags)
      ? Array.from(new Set([...base.unlockedFlags, ...candidate.unlockedFlags]))
      : base.unlockedFlags,
    spottedFaunaIds: Array.isArray(candidate.spottedFaunaIds)
      ? [...candidate.spottedFaunaIds]
      : base.spottedFaunaIds,
    collectedRelicIds: Array.isArray(candidate.collectedRelicIds)
      ? [...candidate.collectedRelicIds]
      : base.collectedRelicIds,
    seenMountainIntros: Array.isArray(candidate.seenMountainIntros)
      ? Array.from(new Set(candidate.seenMountainIntros))
      : base.seenMountainIntros,
    seenMountainSummits: Array.isArray(candidate.seenMountainSummits)
      ? Array.from(new Set(candidate.seenMountainSummits))
      : base.seenMountainSummits,
    records: { ...candidate.records },
    streak: {
      ...base.streak,
      ...candidate.streak,
    },
    dailyMissions: Array.isArray(candidate.dailyMissions) && candidate.dailyMissions.length > 0
      ? candidate.dailyMissions
      : base.dailyMissions,
    league:
      candidate.league &&
      typeof candidate.league === 'object' &&
      Array.isArray(candidate.league.entries)
        ? {
            ...base.league,
            ...candidate.league,
          }
        : base.league,
    season:
      candidate.season && typeof candidate.season === 'object'
        ? {
            ...base.season,
            ...candidate.season,
            claimedLevels: Array.isArray(candidate.season.claimedLevels)
              ? [...candidate.season.claimedLevels]
              : [],
          }
        : base.season,
    ghosts: Array.isArray(candidate.ghosts) ? [...candidate.ghosts] : [],
    notifications:
      candidate.notifications && typeof candidate.notifications === 'object'
        ? {
            ...base.notifications,
            ...candidate.notifications,
          }
        : base.notifications,
    stats:
      candidate.stats && typeof candidate.stats === 'object'
        ? {
            ...base.stats,
            ...candidate.stats,
          }
        : base.stats,
  };
}

export function loadSave(): SaveData {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return createDefaultSave();
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return importSaveJson(raw) ?? createDefaultSave();
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Silencioso si el navegador bloquea el almacenamiento o la cuota está llena
  }
}

export function exportSaveJson(save: SaveData): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveJson(raw: string): SaveData | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return hydrateSave(parsed);
  } catch {
    return null;
  }
}
