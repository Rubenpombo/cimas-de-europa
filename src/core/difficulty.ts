import type { Hold } from '../types/game';
import type { DifficultyTier, MountainDefinition } from '../types/mountain';
import {
  GRAVITY,
  MAX_LAUNCH_SPEED,
  clamp,
  isHoldReachable,
  verifyMountainReachability,
} from './physics';

export interface MountainDifficultyMetrics {
  mountainId: string;
  name: string;
  order: number;
  declaredDifficulty: DifficultyTier;
  holdCount: number;
  solidCount: number;
  looseCount: number;
  iceCount: number;
  ledgeCount: number;
  crackCount: number;
  mainCount: number;
  safeCount: number;
  riskyCount: number;
  /** Proporción de presas fuera de la vía principal (safe + risky) sobre el total */
  branchingRatio: number;
  /** Porcentaje (0..1) de presas de rama segura respecto al total */
  safeRatio: number;
  /** Porcentaje (0..1) de presas de rama arriesgada respecto al total */
  riskyRatio: number;
  /** Densidad de presas quebradizas (0..1) */
  looseDensity: number;
  /** Densidad de presas de hielo (0..1) */
  iceDensity: number;
  /** Densidad combinada de presas de riesgo (loose + ice) */
  hazardHoldDensity: number;
  /** Salto vertical medio (unidades de mundo) entre presas consecutivas de ascenso */
  averageVerticalStep: number;
  /** Dificultad del salto más exigente de la ruta (0..1) */
  maxJumpDifficulty: number;
  /** Tiempo estimado de ascensión en segundos */
  estimatedCompletionSec: number;
  /** Puntuación compuesta de dificultad (0..100) */
  difficultyScore: number;
  /** Validación de alcanzabilidad de la cumbre */
  canReachSummit: boolean;
  shortestPathHops: number;
  unreachableCount: number;
}

export interface DifficultyCurveAnalysis {
  metrics: MountainDifficultyMetrics[];
  /** True si la curva progresa de forma ascendente del orden 1 al 14 permitiendo respiros escénicos */
  isMonotonicWithBreathers: boolean;
  /** IDs de montañas que actúan como respiro escénico (ligera bajada controlada tras un pico exigente) */
  breatherIds: string[];
  /** Regresiones reales que rompen la progresión esperada */
  regressionIssues: string[];
  minScore: number;
  maxScore: number;
  averageScore: number;
  /** Pendiente lineal positiva esperada a lo largo de las 14 cumbres */
  trendSlope: number;
}

/**
 * Calcula la exigencia de un salto individual entre dos presas en escala 0..1.
 */
function computeStepDifficulty(from: Hold, to: Hold, windAccelX: number): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let minSpeedRatio = 1.25;

  for (let t = 0.16; t <= 1.35; t += 0.04) {
    const reqVx = (dx - 0.5 * windAccelX * t * t) / t;
    const reqVy = (dy + 0.5 * GRAVITY * t * t) / t;
    const speed = Math.hypot(reqVx, reqVy);
    const ratio = speed / MAX_LAUNCH_SPEED;
    if (ratio < minSpeedRatio) {
      minSpeedRatio = ratio;
    }
  }

  const targetPenalty =
    to.type === 'ice' ? 0.12 : to.type === 'loose' ? 0.08 : to.type === 'ledge' ? -0.06 : 0;
  const radiusPenalty = to.radius < 20 ? 0.05 : 0;

  return clamp(minSpeedRatio + targetPenalty + radiusPenalty, 0, 1);
}

/**
 * Analiza las métricas objetivas de dificultad, ramificación y tiempo estimado de una montaña.
 */
export function analyzeMountainDifficulty(
  mountain: MountainDefinition
): MountainDifficultyMetrics {
  const holds = mountain.holds;
  const holdCount = holds.length;

  let solidCount = 0;
  let looseCount = 0;
  let iceCount = 0;
  let ledgeCount = 0;
  let crackCount = 0;
  let mainCount = 0;
  let safeCount = 0;
  let riskyCount = 0;
  let technicalSpecialCount = 0;

  for (const h of holds) {
    if (h.type === 'solid') solidCount++;
    else if (h.type === 'loose') looseCount++;
    else if (h.type === 'ice') iceCount++;
    else if (h.type === 'ledge') ledgeCount++;
    else if (h.type === 'crack') crackCount++;

    if (h.branch === 'main') mainCount++;
    else if (h.branch === 'safe') safeCount++;
    else if (h.branch === 'risky') riskyCount++;

    if (
      h.special === 'overhang' ||
      h.special === 'chute_lane' ||
      h.special === 'ridge_switch'
    ) {
      technicalSpecialCount++;
    }
  }

  const denom = Math.max(1, holdCount);
  const safeRatio = safeCount / denom;
  const riskyRatio = riskyCount / denom;
  const branchingRatio = (safeCount + riskyCount) / denom;
  const looseDensity = looseCount / denom;
  const iceDensity = iceCount / denom;
  const hazardHoldDensity = (looseCount + iceCount) / denom;
  const technicalSpecialDensity = technicalSpecialCount / denom;

  // Viento e intensidad de peligros promedio por sección
  const sectionCount = Math.max(1, mountain.sections.length);
  const avgHazardIntensity =
    mountain.sections.reduce((acc, s) => acc + s.hazardIntensity, 0) / sectionCount;
  const maxWindScale = mountain.sections.reduce(
    (acc, s) => Math.max(acc, Math.abs(s.windBase)),
    0
  );
  const maxWindAccelX = maxWindScale * 140;

  // Analizar paso vertical medio y dificultad máxima de salto sobre el ascenso ordenado por Y
  const sortedByY = [...holds].sort((a, b) => a.y - b.y);
  let verticalStepsSum = 0;
  let verticalStepsCount = 0;
  let maxJumpDifficulty = 0;

  for (let i = 0; i < sortedByY.length - 1; i++) {
    const curr = sortedByY[i];
    // Buscar la siguiente presa alcanzable por encima en la vía principal o más cercana
    let bestNext: Hold | null = null;
    let easiestNextDiff = Infinity;

    for (let j = i + 1; j < sortedByY.length; j++) {
      const cand = sortedByY[j];
      const dy = cand.y - curr.y;
      if (dy < 18) continue;
      if (dy > 220) break;

      if (isHoldReachable(curr, cand, maxWindAccelX * 0.5, 0.94)) {
        const stepDiff = computeStepDifficulty(curr, cand, maxWindAccelX * 0.5);
        if (stepDiff < easiestNextDiff) {
          easiestNextDiff = stepDiff;
          bestNext = cand;
        }
      }
    }

    if (bestNext) {
      verticalStepsSum += bestNext.y - curr.y;
      verticalStepsCount++;
      if (easiestNextDiff > maxJumpDifficulty) {
        maxJumpDifficulty = easiestNextDiff;
      }
    }
  }

  const averageVerticalStep =
    verticalStepsCount > 0 ? verticalStepsSum / verticalStepsCount : 0;

  const reachability = verifyMountainReachability(holds, maxWindAccelX * 0.45);

  // Tiempo estimado: saltos en ruta óptima + tiempo de apuntado, descansos y pausas por peligros
  const effectiveHops =
    reachability.shortestPathHops > 0
      ? reachability.shortestPathHops
      : Math.max(8, Math.round(mountain.summitY / Math.max(70, averageVerticalStep || 95)));
  const secPerHop = 2.05 + hazardHoldDensity * 0.95 + avgHazardIntensity * 0.85;
  const restBonusSec = ledgeCount * 1.1;
  const estimatedCompletionSec = Math.round(effectiveHops * secPerHop + restBonusSec);

  // Puntuación compuesta de dificultad (0..100)
  const restScarcity = clamp(1 - (ledgeCount + crackCount) / Math.max(4, holdCount * 0.28), 0, 1);
  const heightFactor = clamp((mountain.summitY - 1200) / 3000, 0, 1);
  const stepFactor = clamp((averageVerticalStep - 75) / 70, 0, 1);
  const tierFactor = (mountain.difficulty - 1) / 4;

  const rawScore =
    tierFactor * 34 +
    clamp(hazardHoldDensity * 1.9, 0, 1) * 18 +
    clamp(avgHazardIntensity, 0, 1) * 16 +
    clamp(maxJumpDifficulty, 0, 1) * 12 +
    heightFactor * 10 +
    stepFactor * 5 +
    restScarcity * 5 +
    clamp(technicalSpecialDensity, 0, 1) * 5;

  const difficultyScore = Math.round(clamp(rawScore, 0, 100) * 10) / 10;

  return {
    mountainId: mountain.id,
    name: mountain.name,
    order: mountain.order,
    declaredDifficulty: mountain.difficulty,
    holdCount,
    solidCount,
    looseCount,
    iceCount,
    ledgeCount,
    crackCount,
    mainCount,
    safeCount,
    riskyCount,
    branchingRatio: Math.round(branchingRatio * 1000) / 1000,
    safeRatio: Math.round(safeRatio * 1000) / 1000,
    riskyRatio: Math.round(riskyRatio * 1000) / 1000,
    looseDensity: Math.round(looseDensity * 1000) / 1000,
    iceDensity: Math.round(iceDensity * 1000) / 1000,
    hazardHoldDensity: Math.round(hazardHoldDensity * 1000) / 1000,
    averageVerticalStep: Math.round(averageVerticalStep * 10) / 10,
    maxJumpDifficulty: Math.round(maxJumpDifficulty * 1000) / 1000,
    estimatedCompletionSec,
    difficultyScore,
    canReachSummit: reachability.canReachSummit,
    shortestPathHops: reachability.shortestPathHops,
    unreachableCount: reachability.unreachableIds.length,
  };
}

/**
 * Analiza la curva completa de dificultad de las montañas ordenadas de 1 a 14,
 * verificando progresión ascendente con margen controlado para respiros escénicos.
 */
export function analyzeDifficultyCurve(
  mountains: MountainDefinition[]
): DifficultyCurveAnalysis {
  const ordered = [...mountains].sort((a, b) => a.order - b.order);
  const metrics = ordered.map(analyzeMountainDifficulty);

  if (metrics.length === 0) {
    return {
      metrics: [],
      isMonotonicWithBreathers: true,
      breatherIds: [],
      regressionIssues: [],
      minScore: 0,
      maxScore: 0,
      averageScore: 0,
      trendSlope: 0,
    };
  }

  const breatherIds: string[] = [];
  const regressionIssues: string[] = [];

  // Margen permitido para un respiro escénico puntual (hasta 14 puntos menos que la cima anterior,
  // nunca dos respiros severos consecutivos ni caídas de más de 1 tier declarado)
  const MAX_BREATHER_DIP = 14;
  let consecutiveBreathers = 0;

  for (let i = 1; i < metrics.length; i++) {
    const prev = metrics[i - 1];
    const curr = metrics[i];
    const delta = curr.difficultyScore - prev.difficultyScore;
    const tierDelta = curr.declaredDifficulty - prev.declaredDifficulty;

    if (tierDelta < -1) {
      regressionIssues.push(
        `${curr.name} (orden ${curr.order}) baja de tier ${prev.declaredDifficulty} a ${curr.declaredDifficulty}`
      );
    }

    if (delta < -2.5) {
      if (delta >= -MAX_BREATHER_DIP && consecutiveBreathers < 2) {
        breatherIds.push(curr.mountainId);
        consecutiveBreathers++;
      } else {
        regressionIssues.push(
          `${curr.name} (orden ${curr.order}) cae ${Math.abs(delta).toFixed(1)} pts respecto a ${prev.name}`
        );
      }
    } else {
      consecutiveBreathers = 0;
    }
  }

  // Verificar pendiente lineal global positiva (regresión lineal simple sobre índice -> score)
  const n = metrics.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  let minScore = Infinity;
  let maxScore = -Infinity;

  for (let i = 0; i < n; i++) {
    const x = i;
    const y = metrics[i].difficultyScore;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
    if (y < minScore) minScore = y;
    if (y > maxScore) maxScore = y;
  }

  const denom = n * sumXX - sumX * sumX;
  const trendSlope = denom > 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const averageScore = sumY / n;

  // La última montaña debe ser claramente más exigente que la primera
  if (n >= 2 && metrics[n - 1].difficultyScore <= metrics[0].difficultyScore) {
    regressionIssues.push(
      `La cumbre final (${metrics[n - 1].name}) no supera en dificultad a la inicial (${metrics[0].name})`
    );
  }

  if (n >= 4 && trendSlope <= 0.5) {
    regressionIssues.push(
      `Pendiente global de dificultad demasiado plana (${trendSlope.toFixed(2)} pts/montaña)`
    );
  }

  return {
    metrics,
    isMonotonicWithBreathers: regressionIssues.length === 0,
    breatherIds,
    regressionIssues,
    minScore: Math.round(minScore * 10) / 10,
    maxScore: Math.round(maxScore * 10) / 10,
    averageScore: Math.round(averageScore * 10) / 10,
    trendSlope: Math.round(trendSlope * 100) / 100,
  };
}
