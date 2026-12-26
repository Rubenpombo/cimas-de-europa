import { describe, expect, it } from 'vitest';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import {
  pointHitsFissure,
  predictTrajectory,
  verifyMountainReachability,
} from '../src/core/physics';
import { ClimbEngine } from '../src/core/engine';
import type { WallFissure } from '../src/types/mountain';

describe('Tactical Wall Fissures — Physics, Reachability & Crux Reward', () => {
  it('blocks straight-up trajectory preview when aiming directly into a fissure', () => {
    const fissure: WallFissure = {
      id: 'test-fis',
      y: 130,
      height: 34,
      xMin: 0,
      xMax: 260,
      side: 'left',
      style: 'chasm',
    };

    // Aiming straight up from x=180 hits the fissure
    const blockedPts = predictTrajectory(180, 40, 0, 560, 0, 0, 20, 0.04, [fissure]);
    expect(blockedPts.length).toBeGreaterThan(0);
    expect(blockedPts[blockedPts.length - 1].blocked).toBe(true);

    // Launching up through the open right corridor (x=310 > xMax=260) clears the fissure cleanly
    const clearPts = predictTrajectory(310, 40, 10, 540, 0, 0, 20, 0.04, [fissure]);
    expect(clearPts.some((p) => p.blocked)).toBe(false);
  });

  it('deflects climber fairly off a fissure without clipping through it and awards Crux bonus when bypassed', () => {
    const base = ALL_MOUNTAINS[0];
    const testFissure: WallFissure = {
      id: 'crux-1',
      y: 96,
      height: 24,
      xMin: 0,
      xMax: 216,
      side: 'left',
      style: 'overhang_roof',
    };
    const mountain = {
      ...base,
      fissures: [testFissure],
    };

    let hitRockPlayed = false;
    let cruxCleared = false;
    const engine = new ClimbEngine(mountain, {
      onSound: (sfx) => {
        if (sfx === 'hit_rock') hitRockPlayed = true;
      },
      onParticle: (_kind, _x, _y, extra) => {
        if (extra?.text?.includes('PASO CLAVE')) cruxCleared = true;
      },
    });

    // Launch straight up from (210, 40) into the fissure spanning x: 0..216 at y: 96
    engine.beginAim(210, 300, 1);
    engine.updateAim(210, 420, 1);
    engine.releaseAim();

    for (let i = 0; i < 40; i++) {
      engine.step(1 / 60);
    }

    expect(hitRockPlayed).toBe(true);
    expect(engine.climber.y).toBeLessThan(testFissure.y + testFissure.height);

    // Retry and bypass clearly around the open right side to grab hold 1 (245, 135) above the fissure
    engine.retryFromStart();
    engine.beginAim(210, 300, 1);
    engine.updateAim(152, 392, 1); // pull down-left -> launch up-right clear of x=216
    engine.releaseAim();

    const h1 = mountain.holds[1];
    for (let i = 0; i < 70; i++) {
      engine.step(1 / 60);
      if (Math.hypot(engine.climber.x - h1.x, engine.climber.y - h1.y) < 48) {
        engine.tryGrab();
        break;
      }
    }
    expect(cruxCleared).toBe(true);
  });

  it('places curated, non-overlapping fissures on all 14 mountains while keeping 100% reachability', () => {
    for (const m of ALL_MOUNTAINS) {
      const fissures = m.fissures ?? [];
      expect(fissures.length, `${m.id} should have 1-3 tactical fissures`).toBeGreaterThanOrEqual(1);
      expect(fissures.length, `${m.id} should have at most 3 fissures`).toBeLessThanOrEqual(3);

      // No hold may overlap any fissure geometry
      for (const h of m.holds) {
        const overlap = pointHitsFissure(h.x, h.y, fissures, h.radius + 10);
        expect(overlap, `${m.id} hold ${h.id} overlaps fissure ${overlap?.id}`).toBeNull();
      }

      // Entire route to summit must remain 100% reachable when respecting fissures!
      const reach = verifyMountainReachability(m.holds, 0, fissures);
      expect(reach.canReachSummit, `${m.id} must remain summitable with fissures`).toBe(true);
      expect(reach.unreachableIds, `${m.id} unreachable holds with fissures`).toEqual([]);
    }
  });
});
