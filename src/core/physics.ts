import type { Hold, Vec2 } from '../types/game';
import type { WallFissure } from '../types/mountain';

/**
 * Canonical portrait-mode physics constants for CIMAS.
 * Logical width = 420 units; Y increases UPWARD from 0 (base) to summitY.
 * All 14 mountains are mathematically validated against these constants.
 */
export const WORLD_WIDTH = 420;
export const SAFE_X_MIN = 48;
export const SAFE_X_MAX = 372;

export const GRAVITY = 980;            // units/s² downward
export const MIN_LAUNCH_SPEED = 240;   // units/s
export const MAX_LAUNCH_SPEED = 690;   // units/s
export const MAX_DRAG_PX = 148;        // screen drag distance for 100% power
export const MIN_DRAG_PX = 18;         // deadzone to distinguish accidental micro-touch from aim

// Grab timing radii (from climber hand/center to hold center)
export const GRAB_APPROACH_RADIUS = 96;  // timing ring appears
export const GRAB_PERFECT_RADIUS = 28;   // gold sweet spot -> stamina burst + combo
export const GRAB_GOOD_RADIUS = 56;      // clean solid grab
export const GRAB_NEARMISS_RADIUS = 70;  // clutch edge-of-reach scramble grab!
export const GRAB_BUFFER_SEC = 0.16;     // pre-tap buffer so early taps right before hold still connect
export const WHIFF_COOLDOWN_SEC = 0.20;  // prevents mindless tap-spamming

// Stamina rates (per second, out of 100)
export const STAMINA_DRAIN_SOLID = 7.2;
export const STAMINA_DRAIN_LOOSE = 9.0;
export const STAMINA_DRAIN_ICE = 12.2;
export const STAMINA_RECOVER_LEDGE = 42.0;
export const STAMINA_RECOVER_CRACK = 22.0;
export const STAMINA_PERFECT_BONUS = 15.0;
export const STAMINA_JUMP_COST = 4.5;

export interface TrajectoryPoint {
  x: number;
  y: number;
  t: number;
  blocked?: boolean;
}

/**
 * Computes launch velocity from a one-finger slingshot drag vector.
 * Pulling DOWN-LEFT launches UP-RIGHT (keeping the player's thumb BELOW the climber
 * so the target holds above are NEVER obscured by the finger!).
 */
export function computeLaunchVelocity(
  dragDx: number,
  dragDyScreen: number, // positive = pulled downward on screen
  launchBoost = 1.0
): { vx: number; vy: number; power: number; valid: boolean } {
  // Slingshot inversion: pulling down (+dragDyScreen) yields upward world +vy.
  const aimX = -dragDx;
  const aimY = dragDyScreen;
  const dist = Math.hypot(aimX, aimY);

  if (dist < MIN_DRAG_PX) {
    return { vx: 0, vy: 0, power: 0, valid: false };
  }

  // Soft power curve so small adjustments near mid-power feel surgical
  const rawPower = Math.min(1, (dist - MIN_DRAG_PX) / (MAX_DRAG_PX - MIN_DRAG_PX));
  const power = Math.pow(rawPower, 0.92);
  const speed = (MIN_LAUNCH_SPEED + power * (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED)) * launchBoost;

  let nx = aimX / dist;
  let ny = aimY / dist;

  // Allow slight downward jumps (for traversing down to a missed ledge),
  // but clamp extreme straight-down launches that feel accidental
  if (ny < -0.55) {
    ny = -0.55;
    const len = Math.hypot(nx, ny);
    nx /= len;
    ny /= len;
  }

  return {
    vx: nx * speed,
    vy: ny * speed,
    power,
    valid: true,
  };
}

/**
 * Checks whether point (x, y) intersects the expanded bounding box of any wall fissure.
 */
export function pointHitsFissure(
  x: number,
  y: number,
  fissures?: WallFissure[],
  padding = 8
): WallFissure | null {
  if (!fissures || fissures.length === 0) return null;
  for (const f of fissures) {
    const halfH = f.height * 0.5 + padding;
    if (
      x >= f.xMin - padding &&
      x <= f.xMax + padding &&
      y >= f.y - halfH &&
      y <= f.y + halfH
    ) {
      return f;
    }
  }
  return null;
}

/**
 * Checks whether segment (x1, y1) -> (x2, y2) intersects any wall fissure across 4 sample points.
 */
export function segmentHitsFissure(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fissures?: WallFissure[],
  padding = 6
): WallFissure | null {
  if (!fissures || fissures.length === 0) return null;
  for (let s = 1; s <= 4; s++) {
    const u = s / 4;
    const hit = pointHitsFissure(
      x1 + (x2 - x1) * u,
      y1 + (y2 - y1) * u,
      fissures,
      padding
    );
    if (hit) return hit;
  }
  return null;
}

/**
 * Samples the parabolic jump arc under current wind & thermal forces.
 */
export function predictTrajectory(
  startX: number,
  startY: number,
  vx: number,
  vy: number,
  windAccelX = 0,
  thermalAccelY = 0,
  steps = 22,
  dt = 0.04,
  fissures?: WallFissure[]
): TrajectoryPoint[] {
  const pts: TrajectoryPoint[] = [];
  let x = startX;
  let y = startY;
  let cvx = vx;
  let cvy = vy;

  for (let i = 1; i <= steps; i++) {
    const prevX = x;
    const prevY = y;

    cvx += windAccelX * dt;
    cvy += (-GRAVITY + thermalAccelY) * dt;
    x += cvx * dt;
    y += cvy * dt;

    // Wall bounce reflection at corridor edges
    if (x < 24) {
      x = 24 + (24 - x);
      cvx = Math.abs(cvx) * 0.55;
    } else if (x > WORLD_WIDTH - 24) {
      x = WORLD_WIDTH - 24 - (x - (WORLD_WIDTH - 24));
      cvx = -Math.abs(cvx) * 0.55;
    }

    if (fissures && fissures.length > 0 && segmentHitsFissure(prevX, prevY, x, y, fissures, 6)) {
      let impactX = x;
      let impactY = y;
      for (let s = 1; s <= 4; s++) {
        const u = s / 4;
        const sx = prevX + (x - prevX) * u;
        const sy = prevY + (y - prevY) * u;
        if (pointHitsFissure(sx, sy, fissures, 6)) {
          impactX = sx;
          impactY = sy;
          break;
        }
      }
      pts.push({ x: impactX, y: impactY, t: i * dt, blocked: true });
      break;
    }

    pts.push({ x, y, t: i * dt });
  }
  return pts;
}

/**
 * Analytical & simulated reachability check between two holds.
 * Used by automated tests and mountain generators to guarantee 100% fair, reachable routes!
 */
export function isHoldReachable(
  from: Pick<Hold, 'x' | 'y'>,
  to: Pick<Hold, 'x' | 'y' | 'radius'>,
  windAccelX = 0,
  marginFactor = 0.92, // require reachability at <= 92% max power for fairness
  fissures?: WallFissure[]
): boolean {
  const maxSpeed = MAX_LAUNCH_SPEED * marginFactor;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const grabTolerance = Math.max(24, to.radius * 0.9 + 14);

  // Quick vertical ceiling rejection (v^2 / 2g + grabTolerance)
  const maxApex = (maxSpeed * maxSpeed) / (2 * GRAVITY) + grabTolerance;
  if (dy > maxApex) return false;

  // Test a grid of flight times t in [0.16, 1.35]s to see if a ballistic arc connects from -> to
  for (let t = 0.16; t <= 1.35; t += 0.04) {
    const reqVx = (dx - 0.5 * windAccelX * t * t) / t;
    const reqVy = (dy + 0.5 * GRAVITY * t * t) / t;
    const speed = Math.hypot(reqVx, reqVy);
    if (speed <= maxSpeed && speed >= MIN_LAUNCH_SPEED * 0.85) {
      // Ensure arc doesn't clip absurdly outside wall bounds
      const midT = t * 0.5;
      const midX = from.x + reqVx * midT + 0.5 * windAccelX * midT * midT;
      if (midX >= 14 && midX <= WORLD_WIDTH - 14) {
        if (fissures && fissures.length > 0) {
          let blocked = false;
          for (let k = 1; k <= 9; k++) {
            const st = (t * k) / 10;
            const sx = from.x + reqVx * st + 0.5 * windAccelX * st * st;
            const sy = from.y + reqVy * st - 0.5 * GRAVITY * st * st;
            if (pointHitsFissure(sx, sy, fissures, 8)) {
              blocked = true;
              break;
            }
          }
          if (blocked) continue;
        }
        return true;
      }
    }
  }
  return false;
}

/**
 * Graph BFS reachability verification from start hold (index 0) to summit hold (last hold).
 * Returns unreachable hold IDs and confirms a valid path exists to the summit.
 */
export function verifyMountainReachability(
  holds: Hold[],
  maxWindAccelX = 0,
  fissures?: WallFissure[]
): {
  canReachSummit: boolean;
  reachableCount: number;
  unreachableIds: string[];
  shortestPathHops: number;
} {
  if (holds.length < 2) {
    return { canReachSummit: false, reachableCount: holds.length, unreachableIds: [], shortestPathHops: -1 };
  }

  const visited = new Map<string, number>();
  const queue: number[] = [0];
  visited.set(holds[0].id, 0);

  while (queue.length > 0) {
    const idx = queue.shift()!;
    const curr = holds[idx];
    const dist = visited.get(curr.id)!;

    for (let j = 0; j < holds.length; j++) {
      if (j === idx) continue;
      const candidate = holds[j];
      if (visited.has(candidate.id)) continue;
      // Only consider upward or moderate lateral moves for forward progression
      if (candidate.y < curr.y - 90) continue;
      if (Math.abs(candidate.x - curr.x) > 255) continue;
      if (candidate.y - curr.y > 220) continue;

      if (isHoldReachable(curr, candidate, maxWindAccelX, 0.93, fissures)) {
        visited.set(candidate.id, dist + 1);
        queue.push(j);
      }
    }
  }

  const summitHold = holds[holds.length - 1];
  const unreachableIds = holds.filter((h) => !visited.has(h.id)).map((h) => h.id);
  const summitHops = visited.get(summitHold.id) ?? -1;

  return {
    canReachSummit: summitHops > 0,
    reachableCount: visited.size,
    unreachableIds,
    shortestPathHops: summitHops,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function worldYToElevationM(
  y: number,
  summitY: number,
  baseElevationM: number,
  summitElevationM: number
): number {
  const ratio = clamp(y / Math.max(1, summitY), 0, 1);
  return Math.round(baseElevationM + ratio * (summitElevationM - baseElevationM));
}
