import { describe, expect, it, vi } from 'vitest';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import { getMountainGeology, getRockTextureSet } from '../src/render/rockTextures';
import { drawFauna, drawHold, drawSkyAndParallax } from '../src/render/mountainArt';
import { DEFAULT_CLIMBER_STYLE, drawClimber } from '../src/render/climberArt';
import type { Climber, DragAimState } from '../src/types/game';

function createMockCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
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
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
    createPattern: vi.fn(() => null),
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
  } as unknown as CanvasRenderingContext2D;
}

describe('Realistic Geology, Mountain Art & Climber Rendering', () => {
  it('assigns authentic European geological rock profiles across all 14 mountains', () => {
    const valid = new Set(['conglomerate', 'granite', 'limestone', 'dolomite', 'volcanic', 'schist']);
    const seen = new Set<string>();
    const ctx = createMockCtx();

    for (const m of ALL_MOUNTAINS) {
      const geo = getMountainGeology(m.id);
      expect(valid.has(geo)).toBe(true);
      seen.add(geo);
      const tex = getRockTextureSet(ctx, m);
      expect(tex.geology).toBe(geo);
      expect(tex.tileSize).toBeGreaterThan(0);
    }

    // All 6 geological rock classes are represented across the 14 mountains
    expect(seen.size).toBe(6);
  });

  it('renders sky, sculpted cliff, holds, wildlife, and climber cleanly for all 14 mountains', () => {
    const idleAim: DragAimState = {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      launchVx: 0,
      launchVy: 0,
      power: 0,
      valid: false,
    };

    for (const m of ALL_MOUNTAINS) {
      const ctx = createMockCtx();
      const firstHold = m.holds[0];
      const worldToScreenY = (wy: number) => 780 - (wy - 0);

      expect(() => {
        drawSkyAndParallax(ctx, m, 420, 780, m.summitY * 0.55, 3.2, {
          windX: 40,
          fogAlpha: 0.25,
          sunGlare: 0.3,
        });
        drawFauna(ctx, m, 0, 780, worldToScreenY, 3.2);
        for (const h of m.holds.slice(0, 6)) {
          drawHold(ctx, h, undefined, m, h.id === firstHold.id, false, 0.4, 3.2, worldToScreenY);
        }
        const climber: Climber = {
          x: firstHold.x,
          y: firstHold.y,
          vx: 0,
          vy: 0,
          state: 'hanging',
          currentHoldId: firstHold.id,
          lastCheckpointHoldId: firstHold.id,
          stamina: 74,
          maxStamina: 100,
          facing: 1,
          combo: 2,
          perfectGrabs: 2,
          nearMisses: 0,
          falls: 0,
          jumps: 3,
          timeSinceLastGrab: 0.4,
          grabBufferTimer: 0,
          whiffCooldown: 0,
          rotation: 0,
          angularVel: 0,
          reachTarget: null,
          wallKickAvailable: false,
          lastGrabQuality: 'perfect',
          lastGrabPopupTimer: 0,
          lastGrabPopupText: '',
          hangTimeOnHold: 0.6,
          rescueUsedThisRun: false,
          airTime: 0,
        };
        drawClimber(ctx, climber, idleAim, m.holds, DEFAULT_CLIMBER_STYLE, 3.2, worldToScreenY, {
          altitudeRatio: 0.72,
          fogAlpha: 0.2,
          windX: 30,
        });
      }).not.toThrow();
    }
  });
});
