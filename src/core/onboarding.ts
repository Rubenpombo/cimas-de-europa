import type { Climber, Hold } from '../types/game';
import { GRAB_APPROACH_RADIUS, isHoldReachable } from './physics';

/**
 * Señal visual diegética de onboarding sin texto.
 * El renderizador usa estas coordenadas en espacio de mundo para dibujar
 * la mano animada de tirachinas, el anillo pulsante de agarre o la guía a una repisa.
 */
export interface OnboardingCue {
  mode: 'none' | 'drag_hint' | 'tap_hint' | 'stamina_hint';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  phase: number;
  targetHoldId?: string;
}

const STAMINA_HINT_THRESHOLD = 30;
const TAP_HINT_MULTIPLIER = 1.25;
const REST_HINT_MAX_DIST = 280;

function pickEasiestUpperHold(origin: Hold, holds: Hold[]): Hold | null {
  // Preferir la presa 1 si está claramente por encima y es alcanzable
  if (holds.length > 1) {
    const firstUpper = holds[1];
    if (
      firstUpper.id !== origin.id &&
      firstUpper.y > origin.y + 15 &&
      isHoldReachable(origin, firstUpper, 0, 0.92)
    ) {
      return firstUpper;
    }
  }

  let best: Hold | null = null;
  let bestScore = Infinity;

  for (const hold of holds) {
    if (hold.id === origin.id) continue;
    if (hold.y <= origin.y + 15) continue;
    if (!isHoldReachable(origin, hold, 0, 0.92)) continue;

    const dist = Math.hypot(hold.x - origin.x, hold.y - origin.y);
    const typePenalty =
      hold.type === 'ledge' || hold.type === 'solid' || hold.type === 'crack'
        ? 0
        : hold.type === 'loose'
          ? 35
          : 55;
    const branchPenalty = hold.branch === 'risky' ? 40 : 0;
    const score = dist + typePenalty + branchPenalty;

    if (score < bestScore) {
      bestScore = score;
      best = hold;
    }
  }

  return best ?? (holds.length > 1 ? holds[1] : null);
}

function findApproachingUpperHold(climber: Climber, holds: Hold[]): Hold | null {
  const maxDist = GRAB_APPROACH_RADIUS * TAP_HINT_MULTIPLIER;
  const startHoldId = holds[0]?.id;

  let best: Hold | null = null;
  let bestDist = Infinity;

  for (const hold of holds) {
    if (hold.id === climber.currentHoldId) continue;
    // Evitar señalar la presa inicial cuando el escalador despega hacia arriba
    if (hold.id === startHoldId && climber.vy > -40) continue;
    // Priorizar presas por encima o al nivel del escalador
    if (hold.y < climber.y - 52) continue;

    const dist = Math.hypot(hold.x - climber.x, hold.y - climber.y);
    if (dist <= maxDist && dist < bestDist) {
      bestDist = dist;
      best = hold;
    }
  }

  return best;
}

function findNearbyRestHold(
  climber: Climber,
  currentHold: Hold | undefined,
  holds: Hold[]
): Hold | null {
  // Si ya está descansando en una repisa o fisura, no mostrar pista
  if (currentHold && (currentHold.type === 'ledge' || currentHold.type === 'crack')) {
    return null;
  }

  const origin = currentHold ?? { x: climber.x, y: climber.y };
  let best: Hold | null = null;
  let bestScore = Infinity;

  for (const hold of holds) {
    if (hold.id === climber.currentHoldId) continue;
    if (hold.type !== 'ledge' && hold.type !== 'crack') continue;

    const dist = Math.hypot(hold.x - origin.x, hold.y - origin.y);
    if (dist > REST_HINT_MAX_DIST) continue;

    const reachable = isHoldReachable(origin, hold, 0, 0.95);
    const upwardBonus = hold.y >= origin.y - 40 ? 0 : 45;
    const ledgeBonus = hold.type === 'ledge' ? -20 : 0;
    const reachPenalty = reachable ? 0 : 120;
    const score = dist + upwardBonus + ledgeBonus + reachPenalty;

    if (score < bestScore) {
      bestScore = score;
      best = hold;
    }
  }

  return best;
}

/**
 * Calcula la indicación diegética de onboarding (cero texto) según el estado del escalador.
 */
export function computeOnboardingCue(
  climber: Climber,
  holds: Hold[],
  onboardingComplete: boolean,
  timeSec: number
): OnboardingCue {
  const safeTime = Number.isFinite(timeSec) && timeSec >= 0 ? timeSec : 0;

  if (holds.length === 0) {
    return {
      mode: 'none',
      fromX: climber.x,
      fromY: climber.y,
      toX: climber.x,
      toY: climber.y,
      phase: 0,
    };
  }

  const currentHold = climber.currentHoldId
    ? holds.find((h) => h.id === climber.currentHoldId)
    : undefined;

  // 1. Primer salto: arrastrar hacia abajo-opuesto para lanzar hacia la primera presa superior
  if (!onboardingComplete && climber.jumps === 0 && climber.state === 'hanging') {
    const origin = currentHold ?? holds[0];
    const target = pickEasiestUpperHold(origin, holds);
    if (target) {
      return {
        mode: 'drag_hint',
        fromX: origin.x,
        fromY: origin.y,
        toX: target.x,
        toY: target.y,
        phase: (safeTime * 0.85) % 1,
        targetHoldId: target.id,
      };
    }
  }

  // 2. Primeros vuelos: anillo de toque justo al aproximarse a una presa superior
  if (!onboardingComplete && (climber.state === 'airborne' || climber.state === 'falling')) {
    const target = findApproachingUpperHold(climber, holds);
    if (target) {
      return {
        mode: 'tap_hint',
        fromX: climber.x,
        fromY: climber.y,
        toX: target.x,
        toY: target.y,
        phase: (safeTime * 2.2) % 1,
        targetHoldId: target.id,
      };
    }
  }

  // 3. Aviso de fatiga: señalar repisa o fisura de descanso cercana cuando baja la resistencia
  if (climber.state === 'hanging' && climber.stamina < STAMINA_HINT_THRESHOLD) {
    const restHold = findNearbyRestHold(climber, currentHold, holds);
    if (restHold) {
      return {
        mode: 'stamina_hint',
        fromX: climber.x,
        fromY: climber.y,
        toX: restHold.x,
        toY: restHold.y,
        phase: (safeTime * 1.4) % 1,
        targetHoldId: restHold.id,
      };
    }
  }

  return {
    mode: 'none',
    fromX: climber.x,
    fromY: climber.y,
    toX: climber.x,
    toY: climber.y,
    phase: 0,
  };
}
