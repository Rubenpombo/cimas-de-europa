import type { Hold, HoldSpecial, HoldType, RouteBranch } from '../types/game';
import { SAFE_X_MAX, SAFE_X_MIN, clamp } from '../core/physics';

export interface HoldSpec {
  id: string;
  x: number;
  y: number;
  type: HoldType;
  branch?: RouteBranch;
  radius?: number;
  special?: HoldSpecial;
  crumbleTime?: number;
  landmarkTag?: string;
  collectibleId?: string;
}

const DEFAULT_RADIUS: Record<HoldType, number> = {
  solid: 22,
  loose: 20,
  ice: 20,
  ledge: 32,
  crack: 24,
};

/**
 * Helper to construct normalized Hold definitions cleanly across all 14 mountains.
 */
export function makeHold(spec: HoldSpec): Hold {
  return {
    id: spec.id,
    x: clamp(Math.round(spec.x), SAFE_X_MIN, SAFE_X_MAX),
    y: Math.round(spec.y),
    type: spec.type,
    radius: spec.radius ?? DEFAULT_RADIUS[spec.type],
    branch: spec.branch ?? 'main',
    special: spec.special ?? 'none',
    crumbleTime: spec.type === 'loose' ? (spec.crumbleTime ?? 1.75) : undefined,
    landmarkTag: spec.landmarkTag,
    collectibleId: spec.collectibleId,
  };
}
