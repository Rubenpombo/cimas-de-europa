import { describe, expect, it } from 'vitest';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import { verifyMountainReachability, SAFE_X_MIN, SAFE_X_MAX } from '../src/core/physics';
import { COSMETIC_CATALOG } from '../src/economy/catalog';

describe('All 14 Mountains — Integrity, Uniqueness & Reachability', () => {
  it('contains all 14 required mountains with unique IDs and distinct signature mechanics', () => {
    expect(ALL_MOUNTAINS.length).toBe(14);
    const ids = new Set(ALL_MOUNTAINS.map((m) => m.id));
    expect(ids.size).toBe(14);

    const requiredIds = [
      'teide',
      'mulhacen',
      'aneto',
      'naranjo',
      'montserrat',
      'pedraforca',
      'penalara',
      'mont-blanc',
      'matterhorn',
      'eiger',
      'tre-cime',
      'triglav',
      'ben-nevis',
      'etna',
    ];
    for (const id of requiredIds) {
      expect(ids.has(id)).toBe(true);
    }

    // No two mountains share the same signature mechanic (no reskins!)
    const mechanics = new Set(ALL_MOUNTAINS.map((m) => m.signatureMechanic));
    expect(mechanics.size).toBe(14);

    // Distinct palettes (skyTop + rockBase combinations must be unique)
    const paletteFingerprints = new Set(
      ALL_MOUNTAINS.map((m) => `${m.palette.skyTop}|${m.palette.rockBase}|${m.palette.accent}`)
    );
    expect(paletteFingerprints.size).toBe(14);
  });

  for (const mountain of ALL_MOUNTAINS) {
    describe(`${mountain.name} (${mountain.summitElevationM} m)`, () => {
      it('has 3-5 altitude sections, landmarks, fauna, collectibles, and valid metadata', () => {
        expect(mountain.sections.length).toBeGreaterThanOrEqual(3);
        expect(mountain.sections.length).toBeLessThanOrEqual(5);
        expect(mountain.silhouetteProfile.length).toBe(16);
        expect(mountain.landmarks.length).toBeGreaterThanOrEqual(3);
        expect(mountain.fauna.length).toBeGreaterThanOrEqual(2);
        expect(mountain.collectibles.length).toBeGreaterThanOrEqual(2);
        expect(mountain.protectedArea.length).toBeGreaterThan(5);
        expect(mountain.culturalNote.length).toBeGreaterThan(20);
        expect(mountain.summitElevationM).toBeGreaterThan(mountain.baseElevationM);
        expect(mountain.estimatedTimeSec).toBeGreaterThanOrEqual(60);
        expect(mountain.estimatedTimeSec).toBeLessThanOrEqual(180);

        const catalogIds = new Set(COSMETIC_CATALOG.map((c) => c.id));
        if (mountain.summitReward.unlockGearId) {
          expect(catalogIds.has(mountain.summitReward.unlockGearId)).toBe(true);
        }
        if (mountain.summitReward.unlockOutfitId) {
          expect(catalogIds.has(mountain.summitReward.unlockOutfitId)).toBe(true);
        }
      });

      it('has branching safe/risky routes, checkpoints, rest ledges, and valid collectibles', () => {
        const holds = mountain.holds;
        expect(holds.length).toBeGreaterThanOrEqual(20);
        expect(holds[0].type).toBe('ledge');
        expect(holds[holds.length - 1].type).toBe('ledge');
        expect(holds[holds.length - 1].y).toBe(mountain.summitY);

        const safeCount = holds.filter((h) => h.branch === 'safe').length;
        const riskyCount = holds.filter((h) => h.branch === 'risky').length;
        expect(safeCount).toBeGreaterThanOrEqual(3);
        expect(riskyCount).toBeGreaterThanOrEqual(3);

        const cracks = holds.filter((h) => h.type === 'crack').length;
        const ledges = holds.filter((h) => h.type === 'ledge').length;
        expect(cracks).toBeGreaterThanOrEqual(1);
        expect(ledges).toBeGreaterThanOrEqual(3);

        const holdIds = new Set(holds.map((h) => h.id));
        expect(holdIds.size).toBe(holds.length);

        for (const h of holds) {
          expect(h.x).toBeGreaterThanOrEqual(SAFE_X_MIN);
          expect(h.x).toBeLessThanOrEqual(SAFE_X_MAX);
        }

        for (const col of mountain.collectibles) {
          expect(holdIds.has(col.holdId)).toBe(true);
        }
      });

      it('has an inviting first jump (< 10s success) and 100% mathematically reachable holds to summit', () => {
        const h0 = mountain.holds[0];
        const h1 = mountain.holds[1];
        expect(h1.y - h0.y).toBeGreaterThanOrEqual(70);
        expect(h1.y - h0.y).toBeLessThanOrEqual(130);
        expect(Math.abs(h1.x - h0.x)).toBeLessThanOrEqual(115);

        const reach = verifyMountainReachability(mountain.holds, 0);
        expect(reach.canReachSummit).toBe(true);
        expect(reach.unreachableIds).toEqual([]);
      });
    });
  }
});
