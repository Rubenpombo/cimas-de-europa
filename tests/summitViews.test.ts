import { describe, expect, it, vi } from 'vitest';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import { SUMMIT_PANORAMAS, getSummitPanorama } from '../src/mountains/summitViews';
import { drawSummitPanorama } from '../src/render/summitPanorama';

function createMockCanvasContext(): CanvasRenderingContext2D {
  const gradientMock = { addColorStop: vi.fn() };
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 5.2 })),
    createLinearGradient: vi.fn(() => gradientMock),
    createRadialGradient: vi.fn(() => gradientMock),
    setLineDash: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe('Summit Panorama Views — All 14 Mountains', () => {
  it('defines a complete, geographically valid panorama spec for every mountain', () => {
    expect(Object.keys(SUMMIT_PANORAMAS).length).toBe(14);

    for (const mountain of ALL_MOUNTAINS) {
      const spec = getSummitPanorama(mountain.id);
      expect(spec.mountainId).toBe(mountain.id);
      expect(spec.vistaTitleEs.trim().length).toBeGreaterThan(10);
      expect(spec.vistaTitleEn.trim().length).toBeGreaterThan(10);
      expect(spec.sunX).toBeGreaterThan(0);
      expect(spec.sunX).toBeLessThan(1);
      expect(spec.sunY).toBeGreaterThan(0);
      expect(spec.sunY).toBeLessThan(0.6);

      expect(spec.surroundingPeaks.length).toBeGreaterThanOrEqual(5);
      expect(spec.surroundingPeaks.length).toBeLessThanOrEqual(6);

      const featuredCount = spec.surroundingPeaks.filter((p) => p.featured).length;
      expect(featuredCount).toBeGreaterThanOrEqual(3);

      for (const peak of spec.surroundingPeaks) {
        expect(peak.name.trim().length).toBeGreaterThan(2);
        expect(peak.elevationM).toBeGreaterThan(500);
        expect(peak.directionEs.trim().length).toBeGreaterThan(0);
        expect(peak.directionEn.trim().length).toBeGreaterThan(0);
        expect(peak.panX).toBeGreaterThanOrEqual(0.05);
        expect(peak.panX).toBeLessThanOrEqual(0.95);
        expect([0, 1, 2]).toContain(peak.layer);
        expect(peak.prominence).toBeGreaterThan(0.1);
        expect(peak.prominence).toBeLessThanOrEqual(1);
        expect(peak.width).toBeGreaterThan(0.05);
        expect(peak.width).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('renders drawSummitPanorama cleanly across timestamps for all 14 mountains', () => {
    const timestamps = [0, 0.5, 5.0];

    for (const mountain of ALL_MOUNTAINS) {
      for (const t of timestamps) {
        const ctx = createMockCanvasContext();
        expect(() => {
          drawSummitPanorama(
            ctx,
            mountain,
            420,
            780,
            t,
            mountain.summitReward.flagColors,
            t === 0.5 ? 'en' : 'es'
          );
        }).not.toThrow();

        // Ensure meaningful sky + mountain layers were drawn
        expect((ctx.fill as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(10);
        // After fade-in (t >= 0.5), featured peak labels should be rendered
        if (t >= 0.5) {
          expect((ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('defines realistic custom silhouettes and structural ridge lines for every surrounding peak', () => {
    for (const mountain of ALL_MOUNTAINS) {
      const spec = getSummitPanorama(mountain.id);
      for (const peak of spec.surroundingPeaks) {
        expect(peak.profile, `${mountain.id} -> ${peak.name} missing custom profile`).toBeDefined();
        const profile = peak.profile!;
        expect(profile.length).toBeGreaterThanOrEqual(9);
        expect(profile[0]).toEqual([-1.0, 0.0]);
        expect(profile[profile.length - 1]).toEqual([1.0, 0.0]);

        let maxH = 0;
        for (let i = 0; i < profile.length; i++) {
          const [u, h] = profile[i];
          expect(u).toBeGreaterThanOrEqual(-1);
          expect(u).toBeLessThanOrEqual(1);
          expect(h).toBeGreaterThanOrEqual(0);
          expect(h).toBeLessThanOrEqual(1);
          if (i > 0) {
            expect(u).toBeGreaterThan(profile[i - 1][0]);
          }
          if (h > maxH) maxH = h;
        }
        expect(maxH).toBeCloseTo(1.0, 5);

        expect(peak.ridgeLines, `${mountain.id} -> ${peak.name} missing ridgeLines`).toBeDefined();
        expect(peak.ridgeLines!.length).toBeGreaterThanOrEqual(1);
        for (const ridge of peak.ridgeLines!) {
          expect(ridge.length).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});

