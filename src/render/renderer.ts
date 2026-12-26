import type {
  Climber,
  DragAimState,
  GhostFrame,
  GhostRun,
  HazardEvent,
  Hold,
  HoldRuntimeState,
  Vec2,
} from '../types/game';
import type { MountainDefinition } from '../types/mountain';
import {
  GRAB_APPROACH_RADIUS,
  WORLD_WIDTH,
  clamp,
  lerp,
  predictTrajectory,
  worldYToElevationM,
  type TrajectoryPoint,
} from '../core/physics';
import { EffectsManager } from './effects';
import type { ActiveCinematicRenderState } from '../core/cinematics';
import { drawCuratedParkCinematic } from './parkCinematics';
import { drawSummitPanorama } from './summitPanorama';
import { DEFAULT_CLIMBER_STYLE, drawClimber, type ClimberVisualStyle } from './climberArt';
import type { Lang } from '../i18n/strings';
import {
  blendHex,
  drawFauna,
  drawHold,
  drawLandmarks,
  drawSkyAndParallax,
  drawWallFissures,
  hexWithAlpha,
} from './mountainArt';

export interface NextGoalMarker {
  label: string;
  y: number;
  color?: string;
}

export type OnboardingCue =
  | null
  | 'none'
  | 'drag'
  | 'tap'
  | 'stamina'
  | {
      kind: 'drag' | 'tap' | 'stamina';
      x?: number;
      y?: number;
      targetX?: number;
      targetY?: number;
    };

export interface RenderState {
  mountain: MountainDefinition;
  climber: Climber;
  aim: DragAimState;
  holdStates: Map<string, HoldRuntimeState> | Record<string, HoldRuntimeState>;
  hazards: HazardEvent[];
  activeGhosts: GhostRun[];
  cameraY: number;
  elapsedSec: number;
  activeWindX: number;
  activeThermalY: number;
  activeFogAlpha: number;
  activeSunGlare: number;
  activeTremorIntensity: number;
  activeSquallIntensity: number;
  onboardingCue: OnboardingCue;
  nextGoal: NextGoalMarker | null;
  personalBestY: number | null;
  climberStyle?: ClimberVisualStyle;
  flagColors?: [string, string, string];
  lastLaunchedHoldId?: string | null;
  trajectoryPoints?: TrajectoryPoint[];
  isTitlePreview?: boolean;
  cinematic?: ActiveCinematicRenderState | null;
  summitPanorama?: {
    elapsedSec: number;
    lang: Lang;
    flagColors: [string, string, string];
  } | null;
}

export interface CanvasMetrics {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  scale: number;
  viewWidth: number;
  viewHeight: number;
  offsetX: number;
}

function getHoldRuntime(
  holdStates: Map<string, HoldRuntimeState> | Record<string, HoldRuntimeState>,
  id: string
): HoldRuntimeState | undefined {
  if (holdStates instanceof Map) {
    return holdStates.get(id);
  }
  return holdStates[id];
}

function sampleGhostFrame(frames: GhostFrame[], elapsedSec: number): GhostFrame | null {
  if (frames.length === 0) return null;
  if (elapsedSec <= frames[0].t) return frames[0];
  const last = frames[frames.length - 1];
  if (elapsedSec >= last.t) return last;

  // Binary search for bracketing frames
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= elapsedSec) lo = mid;
    else hi = mid;
  }

  const a = frames[lo];
  const b = frames[hi];
  const span = Math.max(0.0001, b.t - a.t);
  const t = clamp((elapsedSec - a.t) / span, 0, 1);

  return {
    t: elapsedSec,
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    state: a.state,
  };
}

/**
 * High-DPI Canvas 2D portrait game renderer for CIMAS.
 * Uses a fixed 420-unit logical horizontal coordinate system with dynamic vertical viewport.
 */
export class GameRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  public readonly effects: EffectsManager;

  private metrics: CanvasMetrics;
  private lastCameraY = -120;

  constructor(canvas: HTMLCanvasElement, effects?: EffectsManager) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context for CIMAS renderer');
    }
    this.ctx = context;
    this.effects = effects ?? new EffectsManager();
    this.metrics = {
      cssWidth: WORLD_WIDTH,
      cssHeight: 780,
      dpr: 1,
      scale: 1,
      viewWidth: WORLD_WIDTH,
      viewHeight: 780,
      offsetX: 0,
    };
    this.resize();
  }

  public resize(): CanvasMetrics {
    const host = this.canvas.parentElement;
    const rect = host ? host.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(240, Math.round(rect.width || WORLD_WIDTH));
    const cssHeight = Math.max(400, Math.round(rect.height || 780));
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2.5);

    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const scale = cssWidth / WORLD_WIDTH;
    const viewHeight = cssHeight / scale;

    this.metrics = {
      cssWidth,
      cssHeight,
      dpr,
      scale,
      viewWidth: WORLD_WIDTH,
      viewHeight,
      offsetX: 0,
    };
    return this.metrics;
  }

  public getCanvasMetrics(): CanvasMetrics {
    return { ...this.metrics };
  }

  public screenToWorld(clientX: number, clientY: number, cameraY = this.lastCameraY): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    const scale = this.metrics.scale || 1;
    const localX = (clientX - rect.left - this.metrics.offsetX) / scale;
    const localY = (clientY - rect.top) / scale;
    return {
      x: localX,
      y: cameraY + (this.metrics.viewHeight - localY),
    };
  }

  public render(state: RenderState): void {
    // Auto-check resize cheaply if container changed
    const rect = this.canvas.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      (Math.abs(rect.width - this.metrics.cssWidth) > 2 ||
        Math.abs(rect.height - this.metrics.cssHeight) > 2)
    ) {
      this.resize();
    }

    this.lastCameraY = state.cameraY;

    const ctx = this.ctx;
    const { dpr, scale, viewWidth, viewHeight } = this.metrics;
    const worldToScreenY = (worldY: number) => viewHeight - (worldY - state.cameraY);

    const shake = this.effects.getShakeOffset();
    const tremorMag = state.activeTremorIntensity > 0.05 ? state.activeTremorIntensity * 3.8 : 0;
    const tremorX = tremorMag > 0 ? Math.sin(state.elapsedSec * 52) * tremorMag : 0;
    const tremorY = tremorMag > 0 ? Math.cos(state.elapsedSec * 47) * tremorMag * 0.7 : 0;
    const totalShakeX = shake.x + tremorX;
    const totalShakeY = shake.y + tremorY;

    ctx.save();
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, viewWidth, viewHeight);

    if (state.summitPanorama) {
      drawSummitPanorama(
        ctx,
        state.mountain,
        viewWidth,
        viewHeight,
        state.summitPanorama.elapsedSec,
        state.summitPanorama.flagColors,
        state.summitPanorama.lang
      );
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(totalShakeX, totalShakeY);

    // 1. Sky, Parallax Ranges & Sculpted Cliff Face
    drawSkyAndParallax(ctx, state.mountain, viewWidth, viewHeight, state.cameraY, state.elapsedSec, {
      windX: state.activeWindX,
      fogAlpha: state.activeFogAlpha,
      sunGlare: state.activeSunGlare,
      squallIntensity: state.activeSquallIntensity,
      tremorIntensity: state.activeTremorIntensity,
    });

    // 2. Landmarks & Animated Alpine Fauna
    drawLandmarks(
      ctx,
      state.mountain,
      state.cameraY,
      viewHeight,
      worldToScreenY,
      state.elapsedSec,
      !state.isTitlePreview
    );
    drawFauna(ctx, state.mountain, state.cameraY, viewHeight, worldToScreenY, state.elapsedSec);

    // 3. Back-layer Weather (Thermal updraft columns & volcanic heat haze)
    this.drawBackWeather(ctx, state, viewWidth, viewHeight, worldToScreenY);

    // 3.5. Impassable Wall Fissures & Overhang Roofs (carved into cliff wall behind holds)
    drawWallFissures(
      ctx,
      state.mountain,
      state.cameraY,
      viewHeight,
      worldToScreenY,
      state.elapsedSec
    );

    // 4. Elevation Markers on Cliff Edges (Personal Best & Next Goal)
    if (!state.isTitlePreview) {
      this.drawElevationMarkers(ctx, state, viewWidth, viewHeight, worldToScreenY);
    }

    // 5. Climbable Holds (with approach timing rings & recommended next highlight)
    const nextRecommendedId = this.findNextRecommendedHoldId(state);
    const summitHold = state.mountain.holds[state.mountain.holds.length - 1];
    const originalFlagColors = state.mountain.summitReward.flagColors;
    const activeMountain =
      state.flagColors && summitHold
        ? {
            ...state.mountain,
            summitReward: {
              ...state.mountain.summitReward,
              flagColors: state.flagColors,
            },
          }
        : state.mountain;

    const inFlight = state.climber.state === 'airborne' || state.climber.state === 'falling';
    const suppressOrigin = !(state.climber.airTime >= 0.30 && state.climber.vy < -40);

    for (let i = 0; i < activeMountain.holds.length; i++) {
      const hold = activeMountain.holds[i];
      const sy = worldToScreenY(hold.y);
      if (sy < -110 || sy > viewHeight + 110) continue;

      const runtime = getHoldRuntime(state.holdStates, hold.id);
      const isCurrent = state.climber.currentHoldId === hold.id;
      const isNextRecommended = nextRecommendedId === hold.id;
      const isSuppressedOrigin = suppressOrigin && hold.id === state.lastLaunchedHoldId;

      let approachFactor = 0;
      if (inFlight && !runtime?.broken && !isCurrent && !isSuppressedOrigin) {
        const dist = Math.hypot(state.climber.x - hold.x, state.climber.y - hold.y);
        if (dist < GRAB_APPROACH_RADIUS) {
          approachFactor = clamp(1 - dist / GRAB_APPROACH_RADIUS, 0, 1);
        }
      }

      drawHold(
        ctx,
        hold,
        runtime,
        activeMountain,
        isCurrent,
        isNextRecommended,
        approachFactor,
        state.elapsedSec,
        worldToScreenY
      );
    }

    // Silence unused variable lint if flagColors wasn't overridden
    void originalFlagColors;

    // 6. Friend / Rival Ghosts
    this.drawGhosts(ctx, state, viewHeight, worldToScreenY);

    // 7. Drag-Aim Parabolic Trajectory Preview Arc
    if (state.aim.active && state.aim.valid) {
      this.drawTrajectoryArc(ctx, state, worldToScreenY);
    }

    // 8. Articulated Realistic Mountaineer (with wall cast shadow, breath vapor & headlamp)
    const altitudeRatio = clamp(state.climber.y / Math.max(1, state.mountain.summitY), 0, 1);
    drawClimber(
      ctx,
      state.climber,
      state.aim,
      state.mountain.holds,
      state.climberStyle ?? DEFAULT_CLIMBER_STYLE,
      state.elapsedSec,
      worldToScreenY,
      {
        altitudeRatio,
        fogAlpha: state.activeFogAlpha,
        windX: state.activeWindX,
      }
    );

    // 9. Continuous Mountain-Specific Ambient Atmosphere (Spindrift, Sunlit Dust, Ash, Mist)
    this.drawAmbientAtmosphere(ctx, state, viewWidth, viewHeight, altitudeRatio);

    // 9.5. Foreground Weather Overlays & Active Hazards (Rockfall, Wind, Rain, Fog, Glare, Ash)
    this.drawForegroundWeatherAndHazards(ctx, state, viewWidth, viewHeight, worldToScreenY);

    // 10. Particles & Floating Gameplay Callouts
    this.effects.render(ctx, worldToScreenY, 0, 0);

    // 11. Zero-Text Onboarding Cue
    if (!state.cinematic) {
      this.drawOnboardingCue(ctx, state, worldToScreenY);
    }

    ctx.restore();

    // 11.5. Subtle cinematic alpine depth vignette (frames the vertical wall without dimming holds)
    const vig = ctx.createRadialGradient(
      viewWidth * 0.5,
      viewHeight * 0.48,
      viewWidth * 0.36,
      viewWidth * 0.5,
      viewHeight * 0.5,
      viewHeight * 0.68
    );
    vig.addColorStop(0, 'rgba(2, 6, 23, 0)');
    vig.addColorStop(1, 'rgba(2, 6, 23, 0.24)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // 12. Lightweight First-Time Key-Moment Animation (Screen-space crest & sunburst)
    if (state.cinematic) {
      this.drawCinematicOverlay(ctx, state.cinematic, viewWidth, viewHeight, worldToScreenY);
    }

    ctx.restore();
  }

  private findNextRecommendedHoldId(state: RenderState): string | null {
    const holds = state.mountain.holds;
    if (holds.length < 2) return null;

    let baseHold: Hold | null = null;
    if (state.climber.currentHoldId) {
      for (let i = 0; i < holds.length; i++) {
        if (holds[i].id === state.climber.currentHoldId) {
          baseHold = holds[i];
          break;
        }
      }
    }

    const refX = baseHold ? baseHold.x : state.climber.x;
    const refY = baseHold ? baseHold.y : state.climber.y;

    let bestId: string | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < holds.length; i++) {
      const h = holds[i];
      if (h.id === state.climber.currentHoldId) continue;
      const runtime = getHoldRuntime(state.holdStates, h.id);
      if (runtime?.broken) continue;

      const dy = h.y - refY;
      if (dy < 30 || dy > 210) continue;
      const dx = Math.abs(h.x - refX);
      if (dx > 210) continue;

      // Prefer main/safe branch holds slightly above the climber
      const branchPenalty = h.branch === 'risky' ? 40 : 0;
      const score = Math.hypot(dx * 0.9, dy - 115) + branchPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestId = h.id;
      }
    }

    return bestId;
  }

  private drawElevationMarkers(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    viewWidth: number,
    viewHeight: number,
    worldToScreenY: (worldY: number) => number
  ): void {
    const { mountain, personalBestY, nextGoal } = state;

    // Personal Best horizontal flag line on left edge
    if (personalBestY !== null && personalBestY > 20) {
      const sy = worldToScreenY(personalBestY);
      if (sy >= -24 && sy <= viewHeight + 24) {
        const elevM = worldYToElevationM(
          personalBestY,
          mountain.summitY,
          mountain.baseElevationM,
          mountain.summitElevationM
        );
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(22, sy);
        ctx.lineTo(viewWidth - 22, sy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Small alpine pennant tag on left wall edge
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(10, sy - 9);
        ctx.lineTo(84, sy - 9);
        ctx.lineTo(92, sy);
        ctx.lineTo(84, sy + 9);
        ctx.lineTo(10, sy + 9);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.font = '800 9px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`PB · ${elevM.toLocaleString('es-ES')} m`, 15, sy + 0.5);
        ctx.restore();
      }
    }

    // Next Goal marker on right wall edge (or pinned compact top beacon when above viewport)
    if (nextGoal && nextGoal.y > 0) {
      const sy = worldToScreenY(nextGoal.y);
      const accent = nextGoal.color ?? '#38BDF8';
      ctx.save();
      ctx.font = '700 9.5px "Inter", system-ui, sans-serif';
      const shortLabel =
        nextGoal.label.length > 22 ? `${nextGoal.label.slice(0, 21)}…` : nextGoal.label;

      if (sy >= 98 && sy <= viewHeight + 24) {
        ctx.strokeStyle = hexWithAlpha(accent, 0.42);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(24, sy);
        ctx.lineTo(viewWidth - 18, sy);
        ctx.stroke();
        ctx.setLineDash([]);

        const textW = Math.ceil(ctx.measureText(shortLabel).width) + 16;
        const rx = viewWidth - 36;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(rx - textW, sy - 9, textW, 18, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortLabel, rx - 8, sy + 0.5);
      }
      ctx.restore();
    }
  }

  private drawGhosts(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    viewHeight: number,
    worldToScreenY: (worldY: number) => number
  ): void {
    for (let i = 0; i < state.activeGhosts.length; i++) {
      const ghost = state.activeGhosts[i];
      const frame = sampleGhostFrame(ghost.frames, state.elapsedSec);
      if (!frame) continue;

      const sy = worldToScreenY(frame.y);
      if (sy < -60 || sy > viewHeight + 60) continue;

      ctx.save();
      ctx.translate(frame.x, sy);
      ctx.globalAlpha = 0.52;

      // Translucent stylized climber ghost silhouette
      ctx.fillStyle = ghost.outfitColor || '#38BDF8';
      // Head
      ctx.beginPath();
      ctx.arc(0, -14, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Torso
      ctx.beginPath();
      ctx.roundRect(-6, -7, 12, 16, 4);
      ctx.fill();
      // Limbs
      ctx.strokeStyle = ghost.outfitColor || '#38BDF8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (frame.state === 'a') {
        ctx.moveTo(-5, -4);
        ctx.lineTo(-12, -16);
        ctx.moveTo(5, -4);
        ctx.lineTo(12, -16);
      } else {
        ctx.moveTo(-5, -4);
        ctx.lineTo(-10, -11);
        ctx.moveTo(5, -4);
        ctx.lineTo(10, -11);
      }
      ctx.moveTo(-3.5, 8);
      ctx.lineTo(-6, 20);
      ctx.moveTo(3.5, 8);
      ctx.lineTo(6, 20);
      ctx.stroke();

      // Subtle crisp name badge above ghost
      ctx.globalAlpha = 0.85;
      const tag = ghost.isFriend ? `★ ${ghost.playerName}` : ghost.playerName;
      ctx.font = '700 9.5px "Inter", system-ui, sans-serif';
      const tw = ctx.measureText(tag).width + 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, -34, tw, 14, 7);
      ctx.fill();

      ctx.fillStyle = ghost.isFriend ? '#FDE047' : '#E2E8F0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, 0, -27);

      ctx.restore();
    }
  }

  private drawTrajectoryArc(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    worldToScreenY: (worldY: number) => number
  ): void {
    const { climber, aim, activeWindX, activeThermalY, mountain } = state;
    const pts: TrajectoryPoint[] =
      state.trajectoryPoints && state.trajectoryPoints.length > 0
        ? state.trajectoryPoints.slice(0, 14)
        : predictTrajectory(
            climber.x,
            climber.y,
            aim.launchVx,
            aim.launchVy,
            activeWindX,
            activeThermalY,
            13,
            0.04,
            mountain.fissures
          );

    if (pts.length === 0) return;

    const isBlocked = pts.length > 0 && Boolean(pts[pts.length - 1].blocked);

    // Gold aim-assist tint reserved for Tier 1 onboarding mountains so harder peaks reward skill
    let hitsHold = false;
    if (mountain.difficulty === 1 && !isBlocked) {
      for (let i = 0; i < pts.length && !hitsHold; i++) {
        const p = pts[i];
        for (let j = 0; j < mountain.holds.length; j++) {
          const h = mountain.holds[j];
          if (h.id === climber.currentHoldId) continue;
          const rt = getHoldRuntime(state.holdStates, h.id);
          if (rt?.broken) continue;
          if (Math.hypot(p.x - h.x, p.y - h.y) <= h.radius + 22) {
            hitsHold = true;
            break;
          }
        }
      }
    }

    ctx.save();

    // Subtle slingshot pull tether below climber (never obscures target holds above)
    const startSy = worldToScreenY(climber.y);
    const pullLen = 18 + aim.power * 38;
    const speed = Math.hypot(aim.launchVx, aim.launchVy) || 1;
    const backX = climber.x - (aim.launchVx / speed) * pullLen;
    const backY = startSy + (aim.launchVy / speed) * pullLen;

    ctx.strokeStyle = isBlocked
      ? 'rgba(251, 146, 60, 0.62)'
      : hitsHold
        ? 'rgba(251, 191, 36, 0.55)'
        : 'rgba(248, 250, 252, 0.4)';
    ctx.lineWidth = isBlocked ? 2.5 : 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(climber.x, startSy + 8);
    ctx.lineTo(backX, backY + 8);
    ctx.stroke();

    // Power anchor knob
    const knobRadius = 4.2 + aim.power * 1.8;
    ctx.fillStyle = isBlocked ? '#FB923C' : hitsHold ? '#FBBF24' : '#F8FAFC';
    ctx.beginPath();
    ctx.arc(backX, backY + 8, knobRadius, 0, Math.PI * 2);
    ctx.fill();
    if (isBlocked) {
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Graduated parabolic trajectory dots showing wind & thermal curve!
    const blockedTailStart = Math.max(0, pts.length - 3);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const frac = i / pts.length;
      const inBlockedTail = isBlocked && i >= blockedTailStart;
      const alpha = inBlockedTail ? Math.max((1 - frac) * 0.9, 0.78) : (1 - frac) * 0.9;
      const dotR = inBlockedTail ? Math.max(lerp(4.2, 1.8, frac), 2.5) : lerp(4.2, 1.8, frac);
      const sy = worldToScreenY(p.y);

      ctx.globalAlpha = alpha;
      // Dark crisp halo for visibility over snow/glare
      ctx.fillStyle = inBlockedTail ? 'rgba(15, 23, 42, 0.72)' : 'rgba(15, 23, 42, 0.52)';
      ctx.beginPath();
      ctx.arc(p.x, sy, dotR + 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = inBlockedTail ? '#f87171' : hitsHold ? '#FDE047' : '#F8FAFC';
      ctx.beginPath();
      ctx.arc(p.x, sy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp pulsing '×' impact marker on the fissure lip when trajectory is blocked
    if (isBlocked) {
      const impact = pts[pts.length - 1];
      const impactSy = worldToScreenY(impact.y);
      const pulse = 1 + Math.sin(state.elapsedSec * 12) * 0.12;
      const ringR = 7.4 * pulse;
      const xHalf = 3.5 * pulse;

      ctx.globalAlpha = 1;

      // Soft pulsing coral outer alert halo
      ctx.fillStyle = 'rgba(248, 113, 113, 0.24)';
      ctx.beginPath();
      ctx.arc(impact.x, impactSy, ringR + 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Dark circular backing with crisp coral rim
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(impact.x, impactSy, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bright coral '×' impact strokes
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(impact.x - xHalf, impactSy - xHalf);
      ctx.lineTo(impact.x + xHalf, impactSy + xHalf);
      ctx.moveTo(impact.x + xHalf, impactSy - xHalf);
      ctx.lineTo(impact.x - xHalf, impactSy + xHalf);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawBackWeather(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    viewWidth: number,
    viewHeight: number,
    worldToScreenY: (worldY: number) => number
  ): void {
    // Rising thermal updraft streams (Teide)
    if (state.activeThermalY > 10) {
      const intensity = clamp(state.activeThermalY / 260, 0.2, 1);
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const laneX = 58 + i * 60 + Math.sin(state.elapsedSec * 2 + i) * 14;
        const cycle = (state.elapsedSec * (0.45 + (i % 3) * 0.14) + i * 0.21) % 1;
        const y0 = viewHeight * (1 - cycle);
        const h = 85 + (i % 2) * 35;

        const grad = ctx.createLinearGradient(laneX, y0 + h, laneX, y0);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0)');
        grad.addColorStop(0.5, `rgba(251, 191, 36, ${(0.22 * intensity).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(laneX, y0 + h);
        ctx.quadraticCurveTo(laneX + 12 * Math.sin(state.elapsedSec * 4 + i), y0 + h * 0.5, laneX, y0);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Active thermal hazard zones
    for (let i = 0; i < state.hazards.length; i++) {
      const hz = state.hazards[i];
      if (hz.kind !== 'thermal') continue;
      const sy = worldToScreenY(hz.y);
      const grad = ctx.createRadialGradient(hz.x, sy, 6, hz.x, sy, hz.radius);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hz.x, sy, hz.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Volcanic magma underglow when seismic tremor rises (Etna)
    if (state.activeTremorIntensity > 0.05) {
      const alpha = clamp(state.activeTremorIntensity * 0.34, 0, 0.38);
      const grad = ctx.createLinearGradient(0, viewHeight * 0.58, 0, viewHeight);
      grad.addColorStop(0, 'rgba(234, 88, 12, 0)');
      grad.addColorStop(1, `rgba(234, 88, 12, ${alpha.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, viewHeight * 0.58, viewWidth, viewHeight * 0.42);
    }
  }

  private drawAmbientAtmosphere(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    viewWidth: number,
    viewHeight: number,
    altitudeRatio: number
  ): void {
    const t = state.elapsedSec;
    const profile = state.mountain.ambientAudioProfile;
    const windBias = state.activeWindX * 0.25;

    ctx.save();

    if (profile === 'high_glacier' || (profile === 'alpine_wind' && altitudeRatio > 0.35)) {
      // Wind-driven alpine spindrift snow crystals streaming diagonally across the cliff
      const count = profile === 'high_glacier' ? 26 : 16;
      const driftX = (windBias !== 0 ? windBias : -34) * 1.4;
      for (let i = 0; i < count; i++) {
        const depth = 0.55 + (i % 3) * 0.3;
        const px =
          (((i * 73 + t * (driftX * depth + Math.sin(t * 1.3 + i) * 14)) % (viewWidth + 40)) +
            (viewWidth + 40)) %
            (viewWidth + 40) -
          20;
        const py =
          (((i * 107 + t * (28 + (i % 4) * 16) * depth) % (viewHeight + 40)) + (viewHeight + 40)) %
            (viewHeight + 40) -
          20;
        const r = (0.9 + (i % 3) * 0.55) * depth;
        const alpha = (0.24 + (i % 3) * 0.14) * (profile === 'high_glacier' ? 1 : clamp(altitudeRatio * 1.3, 0.2, 1));
        ctx.fillStyle = `rgba(241, 245, 249, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (profile === 'volcanic') {
      // Subtle volcanic ash & warm sunlit pumice flecks drifting in thermal drafts
      for (let i = 0; i < 16; i++) {
        const px =
          (((i * 89 + Math.sin(t * 1.1 + i * 2.1) * 24 + t * (10 + windBias * 0.3)) % (viewWidth + 40)) +
            (viewWidth + 40)) %
            (viewWidth + 40) -
          20;
        const py =
          (((i * 127 - t * (18 + (i % 3) * 10)) % (viewHeight + 40)) + (viewHeight + 40)) %
            (viewHeight + 40) -
          20;
        const warm = i % 4 === 0 && state.mountain.id === 'etna';
        ctx.fillStyle = warm ? 'rgba(251, 146, 60, 0.38)' : 'rgba(226, 232, 240, 0.20)';
        ctx.beginPath();
        ctx.arc(px, py, warm ? 1.5 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (profile === 'atlantic_storm') {
      // Fine drifting Highland mist specks between squalls
      for (let i = 0; i < 18; i++) {
        const px =
          (((i * 67 + t * (-28 + windBias * 0.4)) % (viewWidth + 30)) + (viewWidth + 30)) %
            (viewWidth + 30) -
          15;
        const py =
          (((i * 97 + t * (62 + (i % 4) * 18)) % (viewHeight + 30)) + (viewHeight + 30)) %
            (viewHeight + 30) -
          15;
        ctx.fillStyle = 'rgba(203, 213, 225, 0.24)';
        ctx.beginPath();
        ctx.arc(px, py, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Mediterranean / Dolomite / sunny alpine golden dust motes floating in sunbeams
      for (let i = 0; i < 16; i++) {
        const px =
          (((i * 83 + Math.sin(t * 0.9 + i * 1.7) * 22 + t * (7 + windBias * 0.25)) % (viewWidth + 40)) +
            (viewWidth + 40)) %
            (viewWidth + 40) -
          20;
        const py =
          (((i * 119 + Math.cos(t * 0.7 + i) * 16 - t * 9) % (viewHeight + 40)) + (viewHeight + 40)) %
            (viewHeight + 40) -
          20;
        const twinkle = 0.45 + 0.55 * Math.sin(t * 2.4 + i * 1.9);
        ctx.fillStyle = hexWithAlpha(state.mountain.palette.sunOrMoon, 0.26 * twinkle);
        ctx.beginPath();
        ctx.arc(px, py, 1.0 + (i % 2) * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawForegroundWeatherAndHazards(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    viewWidth: number,
    viewHeight: number,
    worldToScreenY: (worldY: number) => number
  ): void {
    const t = state.elapsedSec;

    // 1. Wind ribbons (Pedraforca / Aneto crosswind corridors)
    if (Math.abs(state.activeWindX) > 15) {
      const dir = state.activeWindX >= 0 ? 1 : -1;
      const strength = clamp(Math.abs(state.activeWindX) / 260, 0.2, 1);
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const speed = (180 + i * 38) * (0.65 + strength * 0.65);
        const span = viewWidth + 160;
        const raw = ((t * speed + i * 97) % span) - 80;
        const x = dir > 0 ? raw : viewWidth - raw;
        const y = ((i * 131 + 60) % (viewHeight - 80)) + 40;
        const len = 48 + strength * 52;

        ctx.strokeStyle = `rgba(241, 245, 249, ${(0.18 + strength * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.6 + strength * 1.1;
        ctx.beginPath();
        ctx.moveTo(x - dir * len, y);
        ctx.quadraticCurveTo(x - dir * len * 0.45, y - 8 * Math.sin(t * 5 + i), x, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Scottish squall diagonal multi-depth rain streaks & rock-splash mist (Ben Nevis)
    if (state.activeSquallIntensity > 0.05) {
      const sq = clamp(state.activeSquallIntensity, 0, 1);
      ctx.save();
      ctx.fillStyle = `rgba(15, 23, 42, ${(sq * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      const slantX = -18 - sq * 20;
      for (let layer = 0; layer < 2; layer++) {
        const count = Math.round((layer === 0 ? 20 : 14) + sq * (layer === 0 ? 28 : 18));
        const dropLen = (layer === 0 ? 20 : 30) + sq * 16;
        ctx.strokeStyle =
          layer === 0
            ? `rgba(186, 230, 253, ${(0.16 + sq * 0.24).toFixed(3)})`
            : `rgba(224, 242, 254, ${(0.24 + sq * 0.34).toFixed(3)})`;
        ctx.lineWidth = layer === 0 ? 1.0 : 1.5;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const rx = ((i * (79 + layer * 17) + t * (190 + layer * 80 + (i % 4) * 40)) % (viewWidth + 80)) - 20;
          const ry = ((i * (113 + layer * 29) + t * (540 + layer * 180 + (i % 5) * 85)) % (viewHeight + 60)) - 30;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + slantX * 0.36, ry + dropLen);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Falling alpine stones: natural gravel precursors always; red danger band ONLY when climber is in the impact line
    for (let i = 0; i < state.hazards.length; i++) {
      const hz = state.hazards[i];
      if (hz.kind === 'rockfall') {
        const climberInLane =
          (state.climber.state === 'hanging' ||
            state.climber.state === 'aiming' ||
            state.climber.state === 'airborne') &&
          Math.abs(state.climber.x - hz.x) <= hz.radius + 18;

        if (hz.phase === 'warning') {
          const pulse = 0.55 + 0.45 * Math.sin(t * 16);
          const laneW = Math.max(26, hz.radius * 2.1);
          const warnFrac = clamp(hz.timer / Math.max(0.01, hz.duration), 0, 1);

          ctx.save();

          // Red warning corridor & danger badge ONLY when the climber is actually inside the line of impact
          if (climberInLane) {
            const warnGrad = ctx.createLinearGradient(0, 0, 0, viewHeight);
            warnGrad.addColorStop(0, `rgba(239, 68, 68, ${(0.38 * pulse).toFixed(3)})`);
            warnGrad.addColorStop(0.65, `rgba(239, 68, 68, ${(0.16 * pulse).toFixed(3)})`);
            warnGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = warnGrad;
            ctx.fillRect(hz.x - laneW * 0.5, 0, laneW, viewHeight);

            // Dashed corridor borders
            ctx.strokeStyle = `rgba(248, 113, 113, ${(0.75 * pulse).toFixed(3)})`;
            ctx.lineWidth = 1.8;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(hz.x - laneW * 0.5, 0);
            ctx.lineTo(hz.x - laneW * 0.5, viewHeight * 0.82);
            ctx.moveTo(hz.x + laneW * 0.5, 0);
            ctx.lineTo(hz.x + laneW * 0.5, viewHeight * 0.82);
            ctx.stroke();
            ctx.setLineDash([]);

            // Urgent pulsing danger ring around climber's hold
            const csy = worldToScreenY(state.climber.y);
            ctx.strokeStyle = `rgba(248, 113, 113, ${(0.58 + 0.42 * pulse).toFixed(3)})`;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(state.climber.x, csy, 29 + (1 - pulse) * 8, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Always visible: realistic cascading loose gravel, tumbling pebbles & rock dust falling before the boulder
          const gravelBase = blendHex('#475569', state.mountain.palette.rockShadow, 0.35);
          const gravelLit = blendHex('#CBD5E1', state.mountain.palette.rockHighlight, 0.35);

          // Soft dusty stream pouring from upper rock rim
          const dustGrad = ctx.createLinearGradient(0, 0, 0, viewHeight * 0.52);
          dustGrad.addColorStop(0, `rgba(226, 232, 240, ${(0.24 + warnFrac * 0.14).toFixed(3)})`);
          dustGrad.addColorStop(0.55, `rgba(203, 213, 225, ${(0.10 + warnFrac * 0.06).toFixed(3)})`);
          dustGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
          ctx.fillStyle = dustGrad;
          ctx.fillRect(hz.x - laneW * 0.38, 0, laneW * 0.76, viewHeight * 0.52);

          // 11 crisp tumbling angular pebbles with dark outlines & motion streaks
          for (let g = 0; g < 11; g++) {
            const speedMult = 1.45 + (g % 4) * 0.38;
            const gCycle = (warnFrac * speedMult + g * 0.137) % 1;
            const spread = Math.sin(g * 5.17 + hz.x * 0.13) * (laneW * 0.44);
            const gx = hz.x + spread + Math.sin(t * 7 + g * 2.1) * 2.2;
            const gy = -8 + gCycle * gCycle * (viewHeight * 0.96);
            const pr = 2.4 + (g % 3) * 1.15;
            const alpha = clamp(Math.sin(gCycle * Math.PI) * 1.35, 0.25, 0.96);

            // Subtle vertical motion streak behind each falling pebble
            ctx.strokeStyle = `rgba(226, 232, 240, ${(alpha * 0.38).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, pr * 0.42);
            ctx.beginPath();
            ctx.moveTo(gx, gy - pr * 4.2);
            ctx.lineTo(gx, gy);
            ctx.stroke();

            // Tumbling angular stone shard with high-contrast outline
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(gx, gy);
            ctx.rotate(t * (7 + (g % 3) * 3) + g * 1.7);
            ctx.fillStyle = g % 2 === 0 ? gravelBase : gravelLit;
            ctx.strokeStyle = '#0B1324';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-pr, -pr * 0.35);
            ctx.lineTo(-pr * 0.2, -pr * 0.95);
            ctx.lineTo(pr * 0.92, -pr * 0.2);
            ctx.lineTo(pr * 0.45, pr * 0.85);
            ctx.lineTo(-pr * 0.72, pr * 0.65);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Sunlit micro-glint facet
            ctx.fillStyle = 'rgba(248, 250, 252, 0.52)';
            ctx.beginPath();
            ctx.moveTo(-pr * 0.7, -pr * 0.3);
            ctx.lineTo(-pr * 0.15, -pr * 0.82);
            ctx.lineTo(pr * 0.45, -pr * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Top danger triangle badge ONLY when climber is inside the line of impact
          if (climberInLane) {
            const wy = 48;
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(hz.x, wy + 1, 18, -Math.PI * 0.5, -Math.PI * 0.5 + warnFrac * Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#EF4444';
            ctx.strokeStyle = '#FEF2F2';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(hz.x, wy - 13);
            ctx.lineTo(hz.x + 13, wy + 9);
            ctx.lineTo(hz.x - 13, wy + 9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '900 13px "Inter", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', hz.x, wy + 1);
          }

          ctx.restore();
        } else if (hz.phase === 'active') {
          const sy = worldToScreenY(hz.y);
          // Only show dashed red impact line while rock is still above a climber standing in its path
          if (climberInLane && hz.y > state.climber.y - 12) {
            ctx.save();
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.42)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 7]);
            ctx.beginPath();
            ctx.moveTo(hz.x, Math.max(0, sy));
            ctx.lineTo(hz.x, worldToScreenY(state.climber.y));
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          if (sy >= -60 && sy <= viewHeight + 60) {
            const rockBase = blendHex('#334155', state.mountain.palette.rockShadow, 0.42);
            const rockLit = blendHex('#94A3B8', state.mountain.palette.rockHighlight, 0.42);
            ctx.save();
            // Cast shadow onto rock face offset from falling boulder
            ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
            ctx.beginPath();
            ctx.arc(hz.x + 9, sy + 11, hz.radius * 0.92, 0, Math.PI * 2);
            ctx.fill();

            // Dust plume + trailing grit chips above falling boulder
            const trail = ctx.createLinearGradient(hz.x, sy - 62, hz.x, sy);
            trail.addColorStop(0, 'rgba(148, 163, 184, 0)');
            trail.addColorStop(0.55, 'rgba(148, 163, 184, 0.28)');
            trail.addColorStop(1, 'rgba(203, 213, 225, 0.50)');
            ctx.fillStyle = trail;
            ctx.beginPath();
            ctx.moveTo(hz.x - hz.radius * 0.35, sy - 62);
            ctx.lineTo(hz.x + hz.radius * 0.35, sy - 62);
            ctx.lineTo(hz.x + hz.radius * 0.95, sy);
            ctx.lineTo(hz.x - hz.radius * 0.95, sy);
            ctx.closePath();
            ctx.fill();

            // Trailing rock shards in wake
            ctx.fillStyle = rockLit;
            for (let k = 0; k < 3; k++) {
              const kx = hz.x + Math.sin(t * 14 + k * 2.3) * (hz.radius * 0.65);
              const ky = sy - 16 - k * 13;
              ctx.fillRect(kx - 1.8, ky - 1.8, 3.2, 3.2);
            }

            // Tumbling sculpted alpine boulder harmonized with local mountain geology
            ctx.translate(hz.x, sy);
            ctx.rotate(t * 7.5 + hz.x);
            const r = hz.radius;
            ctx.fillStyle = rockBase;
            ctx.strokeStyle = '#0B1324';
            ctx.lineWidth = 2.0;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-r, -r * 0.25);
            ctx.lineTo(-r * 0.45, -r * 0.95);
            ctx.lineTo(r * 0.55, -r * 0.8);
            ctx.lineTo(r, 0.1 * r);
            ctx.lineTo(r * 0.4, r * 0.92);
            ctx.lineTo(-r * 0.65, r * 0.72);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Sunlit upper rock facet
            ctx.fillStyle = rockLit;
            ctx.beginPath();
            ctx.moveTo(-r * 0.45, -r * 0.9);
            ctx.lineTo(r * 0.5, -r * 0.75);
            ctx.lineTo(0, -r * 0.05);
            ctx.lineTo(-r * 0.85, -r * 0.2);
            ctx.closePath();
            ctx.fill();

            // Shadowed underside plane + fracture vein
            ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.05);
            ctx.lineTo(r * 0.94, 0.08 * r);
            ctx.lineTo(r * 0.38, r * 0.88);
            ctx.lineTo(-r * 0.6, r * 0.68);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-r * 0.35, -r * 0.45);
            ctx.lineTo(0.05 * r, 0.05 * r);
            ctx.lineTo(r * 0.45, r * 0.38);
            ctx.stroke();
            ctx.restore();
          }
        }
      } else if (hz.kind === 'thin_air' && hz.phase === 'active') {
        // High-altitude crisp frost vignette (Mont Blanc)
        ctx.save();
        const vig = ctx.createRadialGradient(
          viewWidth * 0.5,
          viewHeight * 0.5,
          viewWidth * 0.3,
          viewWidth * 0.5,
          viewHeight * 0.5,
          viewHeight * 0.62
        );
        vig.addColorStop(0, 'rgba(186, 230, 253, 0)');
        vig.addColorStop(1, 'rgba(186, 230, 253, 0.24)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        ctx.restore();
      }
    }

    // 3b. Tre Cime chimney wall-kick affordance chevron
    if (
      state.climber.wallKickAvailable &&
      (state.climber.state === 'airborne' || state.climber.state === 'falling')
    ) {
      const onLeft = state.climber.x < viewWidth * 0.5;
      const wx = onLeft ? 20 : viewWidth - 20;
      const wy = worldToScreenY(state.climber.y);
      const dir = onLeft ? 1 : -1;
      const pulse = 0.75 + Math.sin(t * 18) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = 0; k < 2; k++) {
        const ox = wx + dir * k * 8;
        ctx.beginPath();
        ctx.moveTo(ox, wy - 10);
        ctx.lineTo(ox + dir * 7, wy);
        ctx.lineTo(ox, wy + 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3c. Matterhorn Hörnli ridge sunlit vs cold North-face directional split
    if (state.mountain.signatureMechanic === 'arete_switchback') {
      const leftExposed = Math.sin(t * 0.52) >= 0;
      const expX = leftExposed ? 0 : viewWidth * 0.5;
      const shX = leftExposed ? viewWidth * 0.5 : 0;
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
      ctx.fillRect(expX, 0, viewWidth * 0.5, viewHeight);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(shX, 0, viewWidth * 0.5, viewHeight);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.moveTo(viewWidth * 0.5, 0);
      ctx.lineTo(viewWidth * 0.5, viewHeight);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Volcanic drifting ash & ember flecks (Etna)
    if (state.activeTremorIntensity > 0.05) {
      const tr = clamp(state.activeTremorIntensity, 0, 1);
      ctx.save();
      const count = Math.round(14 + tr * 18);
      for (let i = 0; i < count; i++) {
        const ax = ((i * 67 + Math.sin(t * 1.4 + i) * 28 + t * 18) % (viewWidth + 40)) - 20;
        const ay = ((i * 97 + t * (45 + (i % 3) * 18)) % (viewHeight + 40)) - 20;
        const isEmber = i % 3 === 0;
        ctx.fillStyle = isEmber
          ? `rgba(251, 146, 60, ${(0.45 + tr * 0.4).toFixed(2)})`
          : `rgba(30, 41, 59, ${(0.35 + tr * 0.3).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ax, ay, isEmber ? 2.1 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Rolling alpine mist banks (Peñalara)
    if (state.activeFogAlpha > 0.02) {
      const fog = clamp(state.activeFogAlpha, 0, 0.85);
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const bx = ((t * (14 + i * 7) * (i % 2 === 0 ? 1 : -1) + i * 140) % (viewWidth + 240)) - 120;
        const by = viewHeight * (0.18 + i * 0.22);
        const bw = 240 + i * 45;
        const bh = 95 + (i % 2) * 35;

        const mistGrad = ctx.createRadialGradient(bx, by, 10, bx, by, bw * 0.55);
        mistGrad.addColorStop(0, hexWithAlpha(state.mountain.palette.fogTint, fog * 0.65));
        mistGrad.addColorStop(1, hexWithAlpha(state.mountain.palette.fogTint, 0));
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(bx, by, bw * 0.55, bh * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Sun glare rays (Mulhacén)
    if (state.activeSunGlare > 0.05) {
      const gl = clamp(state.activeSunGlare, 0, 1);
      ctx.save();
      const sunX = viewWidth * 0.82;
      const sunY = viewHeight * 0.14;
      const beamGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, viewWidth * 1.15);
      beamGrad.addColorStop(0, `rgba(254, 249, 195, ${(gl * 0.42).toFixed(3)})`);
      beamGrad.addColorStop(0.45, `rgba(253, 224, 71, ${(gl * 0.16).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // Crisp diagonal stylized sunbeam polygons
      ctx.fillStyle = `rgba(255, 251, 235, ${(gl * 0.12).toFixed(3)})`;
      for (let i = 0; i < 3; i++) {
        const spread = 0.25 + i * 0.34;
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(sunX - viewWidth * (0.55 + spread), viewHeight);
        ctx.lineTo(sunX - viewWidth * (0.38 + spread), viewHeight);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawOnboardingCue(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    worldToScreenY: (worldY: number) => number
  ): void {
    const cue = state.onboardingCue;
    if (!cue || cue === 'none') return;

    const kind = typeof cue === 'string' ? cue : cue.kind;
    const t = state.elapsedSec;

    if (kind === 'drag') {
      // Zero-text animated translucent finger pulling DOWN-OPPOSITE to next hold!
      const startHold = state.mountain.holds[0];
      const nextHold = state.mountain.holds[1];
      const originX =
        typeof cue === 'object' && cue.x !== undefined
          ? cue.x
          : startHold
          ? startHold.x
          : state.climber.x;
      const originWorldY =
        typeof cue === 'object' && cue.y !== undefined
          ? cue.y
          : startHold
          ? startHold.y
          : state.climber.y;
      const originY = worldToScreenY(originWorldY) + 28;

      // Compute pull vector opposite to hold 0 -> hold 1
      let aimDx = 0;
      let aimDy = 1;
      if (typeof cue === 'object' && cue.targetX !== undefined && cue.targetY !== undefined) {
        aimDx = cue.targetX - originX;
        aimDy = cue.targetY - originWorldY;
      } else if (startHold && nextHold) {
        aimDx = nextHold.x - startHold.x;
        aimDy = nextHold.y - startHold.y;
      }
      const len = Math.hypot(aimDx, aimDy) || 1;
      // Slingshot pull goes opposite X and downward (+screenY)
      const pullX = -(aimDx / len) * 68;
      const pullY = Math.max(46, (aimDy / len) * 76);

      const cycle = (t * 0.72) % 1;
      // Smooth ease-in-out drag then brief hold & reset
      const moveT = cycle < 0.65 ? clamp(cycle / 0.65, 0, 1) : 1;
      const eased = 1 - Math.pow(1 - moveT, 3);
      const fade = cycle > 0.82 ? clamp(1 - (cycle - 0.82) / 0.18, 0, 1) : clamp(cycle / 0.12, 0, 1);

      const fx = originX + pullX * eased;
      const fy = originY + pullY * eased;

      ctx.save();
      ctx.globalAlpha = fade * 0.88;

      // Dotted pull path
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Translucent touch ripple around finger tip
      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.beginPath();
      ctx.arc(fx, fy, 18 + Math.sin(t * 6) * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle directional chevron at tail
      const ang = Math.atan2(pullY, pullX);
      ctx.translate(fx, fy);
      ctx.rotate(ang);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-3, -3.5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-3, 3.5);
      ctx.stroke();

      ctx.restore();
    } else if (kind === 'tap') {
      // Zero-text pulsing golden ripple cue on approached hold during first jump
      let cx = state.climber.x;
      let cy = worldToScreenY(state.climber.y);

      if (typeof cue === 'object' && cue.x !== undefined && cue.y !== undefined) {
        cx = cue.x;
        cy = worldToScreenY(cue.y);
      } else {
        // Highlight nearest hold above climber
        let bestDist = Infinity;
        for (let i = 0; i < state.mountain.holds.length; i++) {
          const h = state.mountain.holds[i];
          if (h.id === state.climber.currentHoldId) continue;
          const d = Math.hypot(h.x - state.climber.x, h.y - state.climber.y);
          if (d < bestDist) {
            bestDist = d;
            cx = h.x;
            cy = worldToScreenY(h.y);
          }
        }
      }

      ctx.save();
      for (let i = 0; i < 2; i++) {
        const p = (t * 1.9 + i * 0.5) % 1;
        const rad = 16 + p * 38;
        ctx.strokeStyle = `rgba(253, 224, 71, ${((1 - p) * 0.92).toFixed(2)})`;
        ctx.lineWidth = 3.2 - p * 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp pulsing center tap disc (zero text!)
      const coreScale = 0.85 + Math.sin(t * 14) * 0.2;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy, 8 * coreScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (kind === 'stamina' && typeof cue === 'object' && cue.targetX !== undefined && cue.targetY !== undefined) {
      const tx = cue.targetX;
      const ty = worldToScreenY(cue.targetY);
      const pulse = 0.65 + Math.sin(t * 7) * 0.35;
      ctx.save();
      ctx.strokeStyle = `rgba(52, 211, 153, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, 30 + (1 - pulse) * 10, 0, Math.PI * 2);
      ctx.stroke();

      // Upward emerald rest chevron
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(tx - 8, ty - 34);
      ctx.lineTo(tx, ty - 42);
      ctx.lineTo(tx + 8, ty - 34);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCinematicOverlay(
    ctx: CanvasRenderingContext2D,
    cin: ActiveCinematicRenderState,
    viewWidth: number,
    viewHeight: number,
    worldToScreenY: (worldY: number) => number
  ): void {
    drawCuratedParkCinematic(ctx, cin, viewWidth, viewHeight, worldToScreenY);
  }
}
