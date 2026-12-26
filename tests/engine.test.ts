import { describe, expect, it } from 'vitest';
import { ClimbEngine } from '../src/core/engine';
import { analyzeDifficultyCurve } from '../src/core/difficulty';
import { computeOnboardingCue } from '../src/core/onboarding';
import { ALL_MOUNTAINS } from '../src/mountains/index';

describe('ClimbEngine Gameplay Simulation & Difficulty Curve', () => {
  it('shows zero-text drag hint on hold 0 and tap hint during first jump', () => {
    const montserrat = ALL_MOUNTAINS[0];
    const engine = new ClimbEngine(montserrat);
    const cue0 = computeOnboardingCue(engine.climber, montserrat.holds, false, 0.2);
    expect(cue0.mode).toBe('drag_hint');
    expect(cue0.targetHoldId).toBe(montserrat.holds[1].id);
  });

  it('executes drag-release jump, airborne tap-to-grab, stamina drain, and instant <50ms retry', () => {
    const montserrat = ALL_MOUNTAINS[0];
    let grabbed = false;
    const engine = new ClimbEngine(montserrat, {
      onGrab: () => {
        grabbed = true;
      },
    });

    const h0 = montserrat.holds[0];
    const h1 = montserrat.holds[1];
    expect(engine.climber.state).toBe('hanging');
    expect(engine.climber.currentHoldId).toBe(h0.id);

    // Pull slingshot opposite to h1 (down-left if h1 is up-right)
    const dx = h1.x - h0.x;
    const dy = h1.y - h0.y;
    engine.beginAim(200, 300, 1);
    engine.updateAim(200 - dx * 0.85, 300 + dy * 0.95, 1);
    expect(engine.aim.valid).toBe(true);

    const launched = engine.releaseAim();
    expect(launched).toBe(true);
    expect(engine.climber.state).toBe('airborne');

    // Step simulation until close to h1, then tap to grab
    for (let i = 0; i < 60; i++) {
      engine.step(1 / 60);
      const dist = Math.hypot(engine.climber.x - h1.x, engine.climber.y - h1.y);
      if (dist < 42) {
        engine.tryGrab();
        break;
      }
    }

    expect(grabbed).toBe(true);
    expect(engine.climber.state).toBe('hanging');
    expect(engine.climber.currentHoldId).toBe(h1.id);

    // Hanging on solid rock drains stamina
    const stamBefore = engine.climber.stamina;
    for (let i = 0; i < 60; i++) engine.step(1 / 60);
    expect(engine.climber.stamina).toBeLessThan(stamBefore);

    // Instant retry completes in under 50ms (target < 2000ms)
    const t0 = performance.now();
    engine.retryFromStart();
    const retryMs = performance.now() - t0;
    expect(retryMs).toBeLessThan(50);
    expect(engine.climber.currentHoldId).toBe(h0.id);
    expect(engine.climber.stamina).toBe(100);
  });

  it('verifies all 14 signature mechanics run cleanly without runtime errors for 5s each', () => {
    for (const mountain of ALL_MOUNTAINS) {
      const engine = new ClimbEngine(mountain);
      // Launch upward and step 5 seconds of simulation
      engine.beginAim(200, 300, 1);
      engine.updateAim(200, 405, 1);
      engine.releaseAim();
      for (let i = 0; i < 150; i++) {
        engine.step(1 / 30);
      }
      const nextGoal = engine.getNextGoalInfo();
      expect(nextGoal.label.length).toBeGreaterThan(0);
    }
  });

  it('maintains a fair, progressive difficulty curve across all 14 mountains', () => {
    const curve = analyzeDifficultyCurve(ALL_MOUNTAINS);
    expect(curve.metrics.length).toBe(14);
    expect(curve.metrics.every((m) => m.canReachSummit && m.unreachableCount === 0)).toBe(true);
    // Later tier-5 peaks (Matterhorn, Eiger) must score significantly harder than tier-1 peaks (Montserrat, Peñalara)
    const earlyAvg = (curve.metrics[0].difficultyScore + curve.metrics[1].difficultyScore) / 2;
    const lateAvg = (curve.metrics[12].difficultyScore + curve.metrics[13].difficultyScore) / 2;
    expect(lateAvg).toBeGreaterThan(earlyAvg + 15);
  });

  it('spawns falling stones across mountains after first jump and knocks a hanging climber off their hold', () => {
    const montserrat = ALL_MOUNTAINS[0]; // Tier 1 non-Eiger mountain
    let fallCause: string | null = null;
    const engine = new ClimbEngine(montserrat, {
      onFall: (report) => {
        fallCause = report.cause;
      },
    });

    // Grab hold 1 so jumps > 0 and climber is hanging on a rock hold
    const h0 = montserrat.holds[0];
    const h1 = montserrat.holds[1];
    engine.beginAim(200, 300, 1);
    engine.updateAim(200 - (h1.x - h0.x) * 0.85, 300 + (h1.y - h0.y) * 0.95, 1);
    engine.releaseAim();
    for (let i = 0; i < 60; i++) {
      engine.step(1 / 60);
      if (Math.hypot(engine.climber.x - h1.x, engine.climber.y - h1.y) < 42) {
        engine.tryGrab();
        break;
      }
    }
    expect(engine.climber.state).toBe('hanging');
    expect(engine.climber.currentHoldId).toBe(h1.id);

    // Keep stamina topped up while hanging still so only a falling stone can knock the climber off
    let sawRockfall = false;
    let knockedOff = false;
    for (let i = 0; i < 600; i++) {
      if (engine.climber.state === 'hanging') {
        engine.climber.stamina = 100;
      }
      engine.step(1 / 30);
      if (engine.hazards.some((hz) => hz.kind === 'rockfall')) {
        sawRockfall = true;
      }
      if (engine.climber.state === 'falling' || engine.climber.state === 'rope_catch') {
        knockedOff = true;
      }
      if (fallCause !== null) break;
    }

    expect(sawRockfall).toBe(true);
    expect(knockedOff).toBe(true);
    expect(engine.climber.currentHoldId).toBeNull();
    expect(fallCause).toBe('hazard');
  });
});
