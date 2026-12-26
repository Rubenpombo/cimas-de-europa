import type { StreakState } from '../types/retention';

export type StreakEvaluationStatus = 'active' | 'forgiven' | 'broken' | 'fresh';

const MS_PER_DAY = 86_400_000;
const GRACE_RECHARGE_DAYS = 5;

function parseDateKeyToUtcMs(dateKey: string): number {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return Number.NaN;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return Number.NaN;
  }
  return Date.UTC(year, month - 1, day);
}

function diffDaysUtc(fromKey: string, toKey: string): number {
  const fromMs = parseDateKeyToUtcMs(fromKey);
  const toMs = parseDateKeyToUtcMs(toKey);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 999;
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

export function evaluateStreakOnOpen(
  streak: StreakState,
  todayKey: string
): { streak: StreakState; status: StreakEvaluationStatus } {
  if (!streak.lastCompletedDate || streak.currentStreak <= 0) {
    return {
      streak: {
        ...streak,
        currentStreak: 0,
        forgivenGraceAvailable: true,
      },
      status: 'fresh',
    };
  }

  const diff = diffDaysUtc(streak.lastCompletedDate, todayKey);

  // Mismo día o día consecutivo: racha activa
  if (diff <= 1) {
    return {
      streak: { ...streak },
      status: 'active',
    };
  }

  // Faltó exactamente 1 día: aplica la regla de 1 día perdonado si hay gracia disponible
  if (diff === 2) {
    // Idempotencia si el usuario vuelve a abrir la app el mismo día en que ya se perdonó
    if (streak.lastForgivenDate === todayKey) {
      return {
        streak: { ...streak },
        status: 'forgiven',
      };
    }

    if (streak.forgivenGraceAvailable) {
      return {
        streak: {
          ...streak,
          forgivenDayUsedThisWeek: true,
          lastForgivenDate: todayKey,
          forgivenGraceAvailable: false,
        },
        status: 'forgiven',
      };
    }
  }

  // 2 o más días perdidos (o 1 día sin gracia disponible): se rompe y recarga la gracia
  return {
    streak: {
      ...streak,
      currentStreak: 0,
      forgivenDayUsedThisWeek: false,
      forgivenGraceAvailable: true,
    },
    status: 'broken',
  };
}

export function recordDailyClimbForStreak(streak: StreakState, todayKey: string): StreakState {
  // Ya completado hoy: operación idempotente
  if (streak.lastCompletedDate === todayKey && streak.currentStreak > 0) {
    return { ...streak };
  }

  const { streak: evaluated, status } = evaluateStreakOnOpen(streak, todayKey);

  if (status === 'fresh' || status === 'broken') {
    return {
      ...evaluated,
      currentStreak: 1,
      bestStreak: Math.max(evaluated.bestStreak, 1),
      lastCompletedDate: todayKey,
      forgivenDayUsedThisWeek: false,
      forgivenGraceAvailable: true,
    };
  }

  const nextStreak = evaluated.currentStreak + 1;
  const nextBest = Math.max(evaluated.bestStreak, nextStreak);

  let forgivenGraceAvailable = evaluated.forgivenGraceAvailable;
  let forgivenDayUsedThisWeek = evaluated.forgivenDayUsedThisWeek;

  // La gracia del día perdonado se recarga tras 5 días consecutivos sin fallar
  if (!forgivenGraceAvailable) {
    const daysSinceForgiven = evaluated.lastForgivenDate
      ? diffDaysUtc(evaluated.lastForgivenDate, todayKey)
      : -1;

    if (
      daysSinceForgiven >= GRACE_RECHARGE_DAYS ||
      (!evaluated.lastForgivenDate && nextStreak >= GRACE_RECHARGE_DAYS)
    ) {
      forgivenGraceAvailable = true;
      forgivenDayUsedThisWeek = false;
    }
  }

  return {
    ...evaluated,
    currentStreak: nextStreak,
    bestStreak: nextBest,
    lastCompletedDate: todayKey,
    forgivenDayUsedThisWeek,
    forgivenGraceAvailable,
  };
}
