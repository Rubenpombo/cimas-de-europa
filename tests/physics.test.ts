import { describe, expect, it } from 'vitest';
import {
  computeLaunchVelocity,
  isHoldReachable,
  predictTrajectory,
  verifyMountainReachability,
  worldYToElevationM,
  MAX_LAUNCH_SPEED,
  MIN_LAUNCH_SPEED,
} from '../src/core/physics';
import { makeHold } from '../src/mountains/shared';

describe('Core Physics & Slingshot Aiming', () => {
  it('rejects micro-drags inside the deadzone to prevent accidental launches', () => {
    const res = computeLaunchVelocity(5, 8);
    expect(res.valid).toBe(false);
    expect(res.power).toBe(0);
  });

  it('inverts slingshot pull so pulling down-left launches up-right', () => {
    const res = computeLaunchVelocity(-60, 100);
    expect(res.valid).toBe(true);
    expect(res.vx).toBeGreaterThan(0);
    expect(res.vy).toBeGreaterThan(0);
    expect(res.power).toBeGreaterThan(0.5);
    const speed = Math.hypot(res.vx, res.vy);
    expect(speed).toBeGreaterThanOrEqual(MIN_LAUNCH_SPEED);
    expect(speed).toBeLessThanOrEqual(MAX_LAUNCH_SPEED + 1);
  });

  it('predicts parabolic arc under gravity and wind with wall reflection', () => {
    const pts = predictTrajectory(210, 40, 180, 520, -40, 0, 20, 0.04);
    expect(pts.length).toBe(20);
    expect(pts[4].y).toBeGreaterThan(40);
    // Gravity should pull velocity downward over time
    const dyEarly = pts[1].y - pts[0].y;
    const dyLate = pts[19].y - pts[18].y;
    expect(dyLate).toBeLessThan(dyEarly);
  });

  it('verifies reachability accurately for fair vs impossible jumps', () => {
    const start = makeHold({ id: 'h0', x: 210, y: 40, type: 'ledge' });
    const easy = makeHold({ id: 'h1', x: 250, y: 150, type: 'solid' });
    const impossible = makeHold({ id: 'h2', x: 210, y: 420, type: 'solid' });

    expect(isHoldReachable(start, easy, 0)).toBe(true);
    expect(isHoldReachable(start, impossible, 0)).toBe(false);

    const okGraph = verifyMountainReachability([start, easy], 0);
    expect(okGraph.canReachSummit).toBe(true);
    expect(okGraph.unreachableIds).toEqual([]);

    const badGraph = verifyMountainReachability([start, impossible], 0);
    expect(badGraph.canReachSummit).toBe(false);
    expect(badGraph.unreachableIds).toContain('h2');
  });

  it('maps world Y cleanly to real elevation in meters', () => {
    expect(worldYToElevationM(0, 2000, 1000, 3000)).toBe(1000);
    expect(worldYToElevationM(1000, 2000, 1000, 3000)).toBe(2000);
    expect(worldYToElevationM(2000, 2000, 1000, 3000)).toBe(3000);
  });
});
