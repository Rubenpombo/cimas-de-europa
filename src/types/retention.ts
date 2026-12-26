import type { GhostRun } from './game';

export type LeagueTierId = 'valle' | 'collado' | 'cresta' | 'glaciar' | 'cumbre';

export interface DailyMission {
  id: string;
  dateKey: string;
  kind: 'perfect_grabs' | 'summits' | 'altitude_total' | 'daily_climb' | 'near_misses' | 'rest_ledges' | 'risky_holds';
  title: string;
  titleEn: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface StreakState {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null; // YYYY-MM-DD UTC
  forgivenDayUsedThisWeek: boolean;
  lastForgivenDate: string | null;
  forgivenGraceAvailable: boolean;  // 1 forgiven day rule
}

export interface LeagueEntry {
  id: string;
  name: string;
  countryCode: string;
  points: number;
  isPlayer: boolean;
  badgeColor: string;
}

export interface LeagueState {
  weekKey: string;                  // YYYY-Www
  tier: LeagueTierId;
  playerPoints: number;
  entries: LeagueEntry[];
}

export interface SeasonRewardNode {
  level: number;
  xpRequired: number;
  rewardType: 'coins' | 'outfit' | 'flag' | 'gear' | 'chalk';
  rewardId: string;
  label: string;
  claimed: boolean;
}

export interface SeasonState {
  seasonId: string;
  seasonName: string;
  endsIso: string;
  xp: number;
  claimedLevels: number[];
}

export interface DailyLeaderboardEntry {
  rank: number;
  name: string;
  countryCode: string;
  timeSec: number;
  falls: number;
  isPlayer?: boolean;
}

export interface DailyClimbProgress {
  dateKey: string;
  mountainId: string;
  completed: boolean;
  bestTimeSec: number | null;
  attempts: number;
  bestAltitudePct: number;
}

export interface NotificationSettings {
  enabled: boolean;
  permission: 'default' | 'granted' | 'denied' | 'unsupported';
  dailyClimbReminder: boolean;
  streakProtectionAlert: boolean; // only fires if streak is at risk!
  weeklyLeagueSummary: boolean;
  lastPromptedIso: string | null;
}

export interface MountainRecord {
  mountainId: string;
  summited: boolean;
  bestTimeSec: number | null;
  bestProgressPct: number;
  attempts: number;
  falls: number;
  collectiblesFound: string[];
  faunaSpotted: string[];
  lastPlayedIso: string;
}

export interface SaveData {
  version: number;
  playerName: string;
  language: 'es' | 'en';
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onboardingComplete: boolean;
  coins: number;
  adFreePurchased: boolean;
  rewardedAdsWatchedToday: number;
  rewardedAdsDateKey: string;
  equippedOutfitId: string;
  equippedChalkId: string;
  equippedGearId: string;
  equippedFlagId: string;
  ownedItemIds: string[];
  unlockedPostcards: string[];
  unlockedFlags: string[];
  spottedFaunaIds: string[];
  collectedRelicIds: string[];
  seenMountainIntros: string[];
  seenMountainSummits: string[];
  records: Record<string, MountainRecord>;
  streak: StreakState;
  dailyMissions: DailyMission[];
  dailyClimb: DailyClimbProgress | null;
  league: LeagueState;
  season: SeasonState;
  ghosts: GhostRun[];
  notifications: NotificationSettings;
  stats: {
    totalAltitudeM: number;
    totalJumps: number;
    totalPerfectGrabs: number;
    totalNearMisses: number;
    totalFalls: number;
    totalSummits: number;
  };
}
