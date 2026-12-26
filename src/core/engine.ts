import type {
  Climber,
  DragAimState,
  FallReport,
  GhostFrame,
  GhostRun,
  GrabQuality,
  HazardEvent,
  Hold,
  HoldRuntimeState,
  SummitReport,
} from '../types/game';
import type { AltitudeSection, MountainDefinition } from '../types/mountain';
import {
  GRAB_APPROACH_RADIUS,
  GRAB_BUFFER_SEC,
  GRAB_GOOD_RADIUS,
  GRAB_NEARMISS_RADIUS,
  GRAB_PERFECT_RADIUS,
  GRAVITY,
  STAMINA_DRAIN_ICE,
  STAMINA_DRAIN_LOOSE,
  STAMINA_DRAIN_SOLID,
  STAMINA_JUMP_COST,
  STAMINA_PERFECT_BONUS,
  STAMINA_RECOVER_CRACK,
  STAMINA_RECOVER_LEDGE,
  WHIFF_COOLDOWN_SEC,
  WORLD_WIDTH,
  type TrajectoryPoint,
  clamp,
  computeLaunchVelocity,
  lerp,
  predictTrajectory,
  segmentHitsFissure,
  worldYToElevationM,
} from './physics';

export type EngineEvent =
  | { type: 'launch'; x: number; y: number; vx: number; vy: number; dyno: boolean }
  | { type: 'grab'; quality: GrabQuality; holdId: string; combo: number }
  | { type: 'checkpoint'; holdId: string }
  | { type: 'wall_kick'; x: number; y: number }
  | { type: 'fall'; report: FallReport }
  | { type: 'summit'; report: SummitReport }
  | { type: 'collectible'; collectibleId: string; name: string; coins: number }
  | { type: 'fauna'; faunaId: string; name: string }
  | { type: 'section_change'; sectionName: string; elevationM: number }
  | { type: 'hazard_warning'; kind: HazardEvent['kind']; x: number; y: number }
  | { type: 'hazard_hit'; kind: HazardEvent['kind']; x: number; y: number };

export interface EngineCallbacks {
  onSound?: (sfx: string, intensity?: number) => void;
  onHaptic?: (kind: 'tick' | 'light' | 'medium' | 'heavy' | 'success' | 'warn') => void;
  onParticle?: (
    kind: string,
    x: number,
    y: number,
    extra?: { color?: string; text?: string; dx?: number; dy?: number }
  ) => void;
  onFall?: (report: FallReport) => void;
  onSummit?: (report: SummitReport) => void;
  onCollectible?: (collectibleId: string, name: string, coins: number) => void;
  onFauna?: (faunaId: string, name: string) => void;
  onSectionChange?: (sectionName: string, elevationM: number) => void;
  onGrab?: (quality: GrabQuality, hold: Hold, combo: number) => void;
  onHitStop?: (
    durationSec: number,
    shakeIntensity?: number,
    slowMoFactor?: number,
    slowMoSec?: number
  ) => void;
}

export interface NextGoalInfo {
  label: string;
  targetY: number;
  distanceM: number;
  kind: 'checkpoint' | 'ledge' | 'section' | 'collectible' | 'summit';
}

export interface ClimbEngineOptions {
  isDaily?: boolean;
  ghosts?: GhostRun[];
  previousBestSec?: number | null;
  playerName?: string;
  outfitColor?: string;
}

const DEFAULT_CRUMBLE_SEC = 1.65;
const HOLD_RESPAWN_SEC = 4.5;
const GHOST_RECORD_INTERVAL_SEC = 0.15;
const DYNO_WINDOW_SEC = 1.4;
const DYNO_STAMINA_REFUND = 8;
const DYNO_LAUNCH_BOOST = 1.07;
const IRON_PEG_LAUNCH_BOOST = 1.14;
const ROCKFALL_WARNING_SEC = 1.6;
const ROCKFALL_SPEED = 435;
const MAX_STEP_DT = 0.05;

function createEmptyAim(): DragAimState {
  return {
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
}

function createInitialHoldState(): HoldRuntimeState {
  return {
    crumbleProgress: 0,
    broken: false,
    respawnTimer: 0,
    clipped: false,
    visited: false,
    wetness: 0,
    highlightPulse: 0,
    collectibleTaken: false,
  };
}

export class ClimbEngine {
  public mountain: MountainDefinition;
  public climber: Climber;
  public aim: DragAimState;
  public holdStates: Map<string, HoldRuntimeState>;
  public hazards: HazardEvent[];
  public activeGhosts: GhostRun[];
  public recordedFrames: GhostFrame[];
  public cameraY: number;
  public elapsedSec: number;
  public paused: boolean;
  public isDaily: boolean;
  public activeWindX: number;
  public activeThermalY: number;
  public activeFogAlpha: number;
  public activeSunGlare: number;
  public activeTremorIntensity: number;
  public activeSquallIntensity: number;
  public currentSectionIndex: number;
  public spottedFauna: Set<string>;
  public collectedIds: Set<string>;
  public bestHoldY: number;
  public lastFallReport: FallReport | null;
  public lastSummitReport: SummitReport | null;

  private callbacks: EngineCallbacks;
  private holdMap: Map<string, Hold>;
  private previousBestSec: number | null;
  private playerName: string;
  private outfitColor: string;
  private ghostSampleTimer: number;
  private lastLaunchedHoldId: string | null;
  private lastAnchorY: number;
  private lastLaunchSide: -1 | 1;
  private pendingFallCause: FallReport['cause'];
  private boloPerchedOnTop: boolean;
  private chalkPulseTimer: number;
  private rockfallCooldown: number;
  private hazardCounter: number;
  private tremorWarnedCycle: number;
  private pendingBufferedTap: boolean;
  private wallKickUsedSinceGrab: boolean;
  private crumbleWarnHalfSent: boolean;
  private crumbleWarnCritSent: boolean;
  private clearedFissureIds: Set<string>;

  constructor(
    mountain: MountainDefinition,
    callbacks: EngineCallbacks = {},
    options: ClimbEngineOptions = {}
  ) {
    this.mountain = mountain;
    this.callbacks = callbacks;
    this.isDaily = options.isDaily ?? false;
    this.activeGhosts = options.ghosts ? [...options.ghosts] : [];
    this.previousBestSec = options.previousBestSec ?? null;
    this.playerName = options.playerName ?? 'Alpinista';
    this.outfitColor = options.outfitColor ?? '#e86f3a';

    this.holdMap = new Map();
    this.holdStates = new Map();
    this.hazards = [];
    this.recordedFrames = [];
    this.spottedFauna = new Set();
    this.collectedIds = new Set();
    this.clearedFissureIds = new Set();

    this.aim = createEmptyAim();
    this.cameraY = 0;
    this.elapsedSec = 0;
    this.paused = false;
    this.activeWindX = 0;
    this.activeThermalY = 0;
    this.activeFogAlpha = 0;
    this.activeSunGlare = 0;
    this.activeTremorIntensity = 0;
    this.activeSquallIntensity = 0;
    this.currentSectionIndex = 0;
    this.bestHoldY = 0;
    this.lastFallReport = null;
    this.lastSummitReport = null;

    this.ghostSampleTimer = 0;
    this.lastLaunchedHoldId = null;
    this.lastAnchorY = 0;
    this.lastLaunchSide = 1;
    this.pendingFallCause = 'missed_grab';
    this.boloPerchedOnTop = false;
    this.chalkPulseTimer = 0;
    this.rockfallCooldown = 5.2;
    this.hazardCounter = 0;
    this.tremorWarnedCycle = -1;
    this.pendingBufferedTap = false;
    this.wallKickUsedSinceGrab = false;
    this.crumbleWarnHalfSent = false;
    this.crumbleWarnCritSent = false;

    this.climber = this.createInitialClimber();
    this.rebuildHoldMaps();
    this.retryFromStart();
  }

  public setCallbacks(callbacks: EngineCallbacks): void {
    this.callbacks = callbacks;
  }

  public setGhosts(ghosts: GhostRun[]): void {
    this.activeGhosts = [...ghosts];
  }

  public getHoldById(id: string | null): Hold | undefined {
    if (!id) return undefined;
    return this.holdMap.get(id);
  }

  public getCurrentHold(): Hold | undefined {
    return this.getHoldById(this.climber.currentHoldId);
  }

  public getLastLaunchedHoldId(): string | null {
    return this.lastLaunchedHoldId;
  }

  public getCurrentSection(): AltitudeSection | undefined {
    return this.mountain.sections[this.currentSectionIndex] ?? this.mountain.sections[0];
  }

  public getAltitudeM(): number {
    return worldYToElevationM(
      Math.max(0, this.climber.y),
      this.mountain.summitY,
      this.mountain.baseElevationM,
      this.mountain.summitElevationM
    );
  }

  public getProgressPct(): number {
    return Math.round(
      clamp(Math.max(0, this.climber.y) / Math.max(1, this.mountain.summitY), 0, 1) * 100
    );
  }

  /**
   * Calcula el multiplicador de impulso vigente según la presa actual (clavijas, desplomes dyno).
   */
  public getLaunchBoost(): number {
    const hold = this.getCurrentHold();
    if (!hold) return 1.0;

    let boost = 1.0;
    if (hold.special === 'iron_peg') {
      boost *= IRON_PEG_LAUNCH_BOOST;
    }
    if (
      hold.special === 'overhang' &&
      this.climber.hangTimeOnHold <= DYNO_WINDOW_SEC
    ) {
      boost *= DYNO_LAUNCH_BOOST;
    }
    return boost;
  }

  /**
   * Predice la trayectoria balística actual para que el renderizador dibuje la parábola guía.
   */
  public getTrajectoryPreview(steps = 22): TrajectoryPoint[] {
    if (!this.aim.active || !this.aim.valid) return [];
    const localThermal = this.computeLocalThermalLift(this.climber.x, this.climber.y);
    return predictTrajectory(
      this.climber.x,
      this.climber.y,
      this.aim.launchVx,
      this.aim.launchVy,
      this.activeWindX,
      this.activeThermalY + localThermal * 0.5,
      steps,
      0.04,
      this.mountain.fissures
    );
  }

  /**
   * Inicia el apuntado de tirachinas cuando el escalador está colgado.
   */
  public beginAim(screenX: number, screenY: number, pointerId: number): void {
    if (this.paused) return;
    if (this.climber.state !== 'hanging' && this.climber.state !== 'aiming') return;

    this.climber.state = 'aiming';
    this.aim = {
      active: true,
      pointerId,
      startX: screenX,
      startY: screenY,
      currentX: screenX,
      currentY: screenY,
      launchVx: 0,
      launchVy: 0,
      power: 0,
      valid: false,
    };
  }

  /**
   * Actualiza la dirección y potencia de lanzamiento a partir del arrastre en píxeles CSS escalados.
   */
  public updateAim(screenX: number, screenY: number, dragScale = 1): void {
    if (!this.aim.active || this.climber.state !== 'aiming') return;

    this.aim.currentX = screenX;
    this.aim.currentY = screenY;

    const dx = (screenX - this.aim.startX) * dragScale;
    const dy = (screenY - this.aim.startY) * dragScale;
    const prevValid = this.aim.valid;

    const launch = computeLaunchVelocity(dx, dy, this.getLaunchBoost());
    this.aim.launchVx = launch.vx;
    this.aim.launchVy = launch.vy;
    this.aim.power = launch.power;
    this.aim.valid = launch.valid;

    if (launch.valid) {
      if (Math.abs(launch.vx) > 8) {
        this.climber.facing = launch.vx >= 0 ? 1 : -1;
      }
      if (!prevValid) {
        this.callbacks.onHaptic?.('tick');
      }
    }
  }

  /**
   * Cancela el apuntado actual y devuelve al escalador a estado colgado sin penalización.
   */
  public cancelAim(): void {
    this.aim = createEmptyAim();
    if (this.climber.state === 'aiming') {
      this.climber.state = 'hanging';
    }
  }

  /**
   * Suelta el tirachinas y lanza al escalador si el vector supera la zona muerta.
   */
  public releaseAim(): boolean {
    if (!this.aim.active || this.climber.state !== 'aiming') {
      this.cancelAim();
      return false;
    }

    if (!this.aim.valid) {
      this.cancelAim();
      return false;
    }

    const originHold = this.getCurrentHold();
    const isOverhangDyno =
      originHold?.special === 'overhang' &&
      this.climber.hangTimeOnHold <= DYNO_WINDOW_SEC;
    const isIronPeg = originHold?.special === 'iron_peg';

    if (isOverhangDyno) {
      this.climber.stamina = Math.min(
        this.climber.maxStamina,
        this.climber.stamina + DYNO_STAMINA_REFUND
      );
      this.climber.lastGrabPopupText = '¡DYNO!';
      this.climber.lastGrabPopupTimer = 0.85;
      this.callbacks.onSound?.('dyno', 1.0);
      this.callbacks.onHaptic?.('medium');
      this.callbacks.onParticle?.('dyno', this.climber.x, this.climber.y, {
        color: '#ff9d2e',
        text: '¡DYNO!',
      });
    } else if (isIronPeg) {
      this.callbacks.onSound?.('launch_iron', 0.95);
      this.callbacks.onHaptic?.('medium');
      this.callbacks.onParticle?.('spark', this.climber.x, this.climber.y, {
        color: '#b8e2ff',
      });
    } else {
      this.callbacks.onSound?.('jump', 0.65 + this.aim.power * 0.35);
      this.callbacks.onHaptic?.('light');
    }

    this.climber.stamina = Math.max(0, this.climber.stamina - STAMINA_JUMP_COST);
    this.climber.vx = this.aim.launchVx;
    this.climber.vy = this.aim.launchVy;
    this.climber.state = 'airborne';
    this.climber.jumps++;
    this.climber.airTime = 0;
    this.climber.hangTimeOnHold = 0;
    this.climber.reachTarget = null;
    this.climber.angularVel = clamp(this.aim.launchVx * 0.0022, -1.6, 1.6);

    this.lastLaunchedHoldId = this.climber.currentHoldId;
    this.lastAnchorY = originHold ? originHold.y : this.climber.y;
    this.lastLaunchSide = this.climber.x < WORLD_WIDTH * 0.5 ? -1 : 1;
    this.climber.currentHoldId = null;
    this.pendingFallCause = 'missed_grab';
    this.wallKickUsedSinceGrab = false;
    this.chalkPulseTimer = 1.6;

    this.callbacks.onParticle?.('chalk', this.climber.x, this.climber.y, {
      color: '#f5f2ea',
      dx: -this.aim.launchVx * 0.12,
      dy: -this.aim.launchVy * 0.12,
    });

    this.aim = createEmptyAim();
    return true;
  }

  /**
   * Intenta agarrar la presa más cercana (o ejecutar rebote de chimenea en Tre Cime).
   * Activa el buffer de toque para que pulsar una fracción de segundo antes de llegar conecte limpio.
   */
  public tryGrab(): GrabQuality | null {
    if (this.paused) return null;
    if (this.climber.state !== 'airborne' && this.climber.state !== 'falling') {
      return null;
    }

    this.climber.grabBufferTimer = GRAB_BUFFER_SEC;
    this.pendingBufferedTap = true;

    if (this.climber.whiffCooldown > 0) {
      return null;
    }

    return this.evaluateGrab(false);
  }

  /**
   * Reinicio instantáneo desde la base (<1 ms) sin recargar escena ni activos.
   */
  public retryFromStart(): void {
    this.rebuildHoldMaps();
    this.hazards = [];
    this.recordedFrames = [];
    this.spottedFauna.clear();
    this.collectedIds.clear();
    this.clearedFissureIds.clear();

    this.aim = createEmptyAim();
    this.elapsedSec = 0;
    this.paused = false;
    this.activeWindX = 0;
    this.activeThermalY = 0;
    this.activeFogAlpha = 0;
    this.activeSunGlare = 0;
    this.activeTremorIntensity = 0;
    this.activeSquallIntensity = 0;
    this.currentSectionIndex = 0;
    this.lastFallReport = null;
    this.lastSummitReport = null;

    this.ghostSampleTimer = 0;
    this.lastLaunchedHoldId = null;
    this.pendingFallCause = 'missed_grab';
    this.boloPerchedOnTop = false;
    this.chalkPulseTimer = 0;
    this.rockfallCooldown = 5.2;
    this.tremorWarnedCycle = -1;
    this.pendingBufferedTap = false;
    this.wallKickUsedSinceGrab = false;
    this.crumbleWarnHalfSent = false;
    this.crumbleWarnCritSent = false;

    const startHold = this.mountain.holds[0];
    this.climber = this.createInitialClimber();

    if (startHold) {
      this.climber.x = startHold.x;
      this.climber.y = startHold.y;
      this.climber.currentHoldId = startHold.id;
      this.bestHoldY = startHold.y;
      this.lastAnchorY = startHold.y;
      this.cameraY = startHold.y;
      const startState = this.holdStates.get(startHold.id);
      if (startState) {
        startState.visited = true;
      }
    } else {
      this.bestHoldY = 0;
      this.lastAnchorY = 0;
      this.cameraY = 0;
    }

    this.recordGhostFrame();
  }

  /**
   * Reaparición instantánea en la última fisura asegurada con resistencia al 100%
   * y todas las presas superiores restauradas (<1 ms).
   */
  public respawnAtCheckpoint(): boolean {
    const cpHold = this.getHoldById(this.climber.lastCheckpointHoldId);
    if (!cpHold) return false;

    this.restoreHoldsAtOrAbove(cpHold.y - 40);
    if (this.mountain.fissures) {
      for (const f of this.mountain.fissures) {
        if (f.y > cpHold.y) {
          this.clearedFissureIds.delete(f.id);
        }
      }
    }
    this.clearActiveProjectiles();
    this.lastLaunchedHoldId = null;
    this.climber.combo = 0;
    this.snapClimberSafelyToHold(cpHold);
    this.lastFallReport = null;
    this.callbacks.onSound?.('clip_checkpoint', 0.85);
    this.callbacks.onHaptic?.('light');
    return true;
  }

  /**
   * Rescate opcional (una sola vez por intento): coloca al escalador con 100% de resistencia
   * en la presa más alta visitada o en el último seguro.
   */
  public rewardedRescue(): boolean {
    if (this.climber.rescueUsedThisRun) return false;

    let targetHold: Hold | undefined;
    let highestY = -Infinity;

    for (const hold of this.mountain.holds) {
      const state = this.holdStates.get(hold.id);
      if (state?.visited && hold.y > highestY) {
        highestY = hold.y;
        targetHold = hold;
      }
    }

    if (!targetHold) {
      targetHold =
        this.getHoldById(this.climber.lastCheckpointHoldId) ?? this.mountain.holds[0];
    }
    if (!targetHold) return false;

    this.climber.rescueUsedThisRun = true;
    this.restoreHoldsAtOrAbove(targetHold.y - 40);
    this.clearActiveProjectiles();
    this.lastLaunchedHoldId = null;
    this.snapClimberSafelyToHold(targetHold);
    this.lastFallReport = null;
    this.callbacks.onSound?.('rescue', 1.0);
    this.callbacks.onHaptic?.('success');
    this.callbacks.onParticle?.('perfect', targetHold.x, targetHold.y, {
      color: '#5ce0a8',
      text: '¡RESCATE!',
    });
    return true;
  }

  /**
   * Devuelve siempre un próximo objetivo concreto y visible para motivar al jugador.
   */
  public getNextGoalInfo(): NextGoalInfo {
    const currentY = Math.max(0, this.climber.y);
    const summitY = Math.max(1, this.mountain.summitY);
    const metersTo = (targetY: number): number => {
      const fromM = worldYToElevationM(
        currentY,
        summitY,
        this.mountain.baseElevationM,
        this.mountain.summitElevationM
      );
      const toM = worldYToElevationM(
        targetY,
        summitY,
        this.mountain.baseElevationM,
        this.mountain.summitElevationM
      );
      return Math.max(1, toM - fromM);
    };

    // Prioridad 1: si la resistencia es baja, apuntar a la repisa o fisura de descanso más cercana arriba
    if (this.climber.stamina < 40) {
      let nearestRest: Hold | null = null;
      for (const hold of this.mountain.holds) {
        const isRestHold =
          hold.type === 'ledge' ||
          (hold.type === 'crack' && !this.holdStates.get(hold.id)?.clipped);
        if (!isRestHold) continue;
        if (hold.y <= currentY + 16 || hold.y > currentY + 460) continue;
        if (!nearestRest || hold.y < nearestRest.y) {
          nearestRest = hold;
        }
      }
      if (nearestRest) {
        return {
          label: nearestRest.type === 'crack' ? 'Seguro (descanso)' : 'Repisa de descanso',
          targetY: nearestRest.y,
          distanceM: metersTo(nearestRest.y),
          kind: nearestRest.type === 'crack' ? 'checkpoint' : 'ledge',
        };
      }
    }

    // Recopilar hitos cercanos por encima y elegir el más próximo
    const candidates: NextGoalInfo[] = [];

    // Próxima fisura (checkpoint) sin chapar
    let nextCrack: Hold | null = null;
    for (const hold of this.mountain.holds) {
      if (hold.type !== 'crack') continue;
      if (hold.y <= currentY + 24) continue;
      const state = this.holdStates.get(hold.id);
      if (state?.clipped) continue;
      if (!nextCrack || hold.y < nextCrack.y) {
        nextCrack = hold;
      }
    }
    if (nextCrack && nextCrack.y - currentY <= 580) {
      candidates.push({
        label: 'Seguro (fisura)',
        targetY: nextCrack.y,
        distanceM: metersTo(nextCrack.y),
        kind: 'checkpoint',
      });
    }

    // Próximo coleccionable no recogido
    for (const col of this.mountain.collectibles) {
      if (this.collectedIds.has(col.id)) continue;
      const hold = this.holdMap.get(col.holdId);
      if (!hold || hold.y <= currentY + 20 || hold.y - currentY > 380) continue;
      candidates.push({
        label: col.name,
        targetY: hold.y,
        distanceM: metersTo(hold.y),
        kind: 'collectible',
      });
    }

    // Próximo cambio de sector de altitud
    for (const sec of this.mountain.sections) {
      if (sec.startY > currentY + 35 && sec.startY < summitY - 40) {
        candidates.push({
          label: sec.name,
          targetY: sec.startY,
          distanceM: metersTo(sec.startY),
          kind: 'section',
        });
      }
    }

    // Cumbre (siempre presente como objetivo garantizado)
    candidates.push({
      label: `Cumbre · ${this.mountain.name}`,
      targetY: summitY,
      distanceM: metersTo(summitY),
      kind: 'summit',
    });

    candidates.sort((a, b) => a.targetY - b.targetY);
    return candidates[0];
  }

  /**
   * Construye un objeto GhostRun con el recorrido grabado hasta el momento.
   */
  public buildGhostRun(
    playerName = this.playerName,
    outfitColor = this.outfitColor
  ): GhostRun {
    const nowIso = new Date().toISOString();
    return {
      id: `ghost_${this.mountain.id}_${Date.now()}`,
      playerName,
      mountainId: this.mountain.id,
      dateIso: nowIso,
      timeSec: Math.round(this.elapsedSec * 100) / 100,
      outfitColor,
      frames: [...this.recordedFrames],
    };
  }

  /**
   * Avanza la simulación física, mecánicas de montaña, peligros y cámara.
   */
  public step(rawDt: number): void {
    if (this.paused) return;
    if (this.climber.state === 'summit' || this.climber.state === 'rope_catch') {
      return;
    }

    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, MAX_STEP_DT);
    if (dt <= 0) return;

    this.elapsedSec += dt;

    // Temporizadores del escalador
    this.climber.timeSinceLastGrab += dt;
    if (this.climber.whiffCooldown > 0) {
      this.climber.whiffCooldown = Math.max(0, this.climber.whiffCooldown - dt);
    }
    if (this.climber.lastGrabPopupTimer > 0) {
      this.climber.lastGrabPopupTimer = Math.max(0, this.climber.lastGrabPopupTimer - dt);
    }
    if (this.chalkPulseTimer > 0) {
      this.chalkPulseTimer = Math.max(0, this.chalkPulseTimer - dt);
    }

    // Actualizar estados de presas (reaparición y pulsos visuales)
    this.updateHoldRuntimeStates(dt);

    // Actualizar las 14 mecánicas propias de cada cumbre y peligros activos
    this.updateSignatureMechanics(dt);
    this.updateHazards(dt);

    // Simulación según estado del escalador
    if (this.climber.state === 'hanging' || this.climber.state === 'aiming') {
      this.stepHanging(dt);
    } else if (this.climber.state === 'airborne' || this.climber.state === 'falling') {
      this.stepAirborne(dt);
    }

    // Seguimiento de cámara con anticipación hacia arriba
    const lookAhead =
      this.climber.state === 'hanging' || this.climber.state === 'aiming'
        ? 95
        : this.climber.vy > 0
          ? 125
          : 40;
    const targetCamY = Math.max(0, this.climber.y + lookAhead);
    const camSmooth = 1 - Math.exp(-6.5 * dt);
    this.cameraY = lerp(this.cameraY, targetCamY, camSmooth);

    // Comprobar cambios de sector y avistamientos de fauna
    this.checkSectionAndFauna();

    // Grabar fotogramas del fantasma
    this.ghostSampleTimer += dt;
    if (this.ghostSampleTimer >= GHOST_RECORD_INTERVAL_SEC) {
      this.ghostSampleTimer = 0;
      this.recordGhostFrame();
    }
  }

  private createInitialClimber(): Climber {
    return {
      x: WORLD_WIDTH * 0.5,
      y: 0,
      vx: 0,
      vy: 0,
      state: 'hanging',
      currentHoldId: null,
      lastCheckpointHoldId: null,
      stamina: 100,
      maxStamina: 100,
      facing: 1,
      combo: 0,
      perfectGrabs: 0,
      nearMisses: 0,
      falls: 0,
      jumps: 0,
      timeSinceLastGrab: 0,
      grabBufferTimer: 0,
      whiffCooldown: 0,
      rotation: 0,
      angularVel: 0,
      reachTarget: null,
      wallKickAvailable: false,
      lastGrabQuality: null,
      lastGrabPopupTimer: 0,
      lastGrabPopupText: '',
      hangTimeOnHold: 0,
      rescueUsedThisRun: false,
      airTime: 0,
    };
  }

  private rebuildHoldMaps(): void {
    this.holdMap.clear();
    this.holdStates.clear();
    for (const hold of this.mountain.holds) {
      this.holdMap.set(hold.id, hold);
      this.holdStates.set(hold.id, createInitialHoldState());
    }
  }

  private updateHoldRuntimeStates(dt: number): void {
    for (const state of this.holdStates.values()) {
      if (state.highlightPulse > 0) {
        state.highlightPulse = Math.max(0, state.highlightPulse - dt * 1.6);
      }
      if (state.broken) {
        state.respawnTimer -= dt;
        if (state.respawnTimer <= 0) {
          state.broken = false;
          state.crumbleProgress = 0;
          state.respawnTimer = 0;
        }
      }
    }
  }

  private stepHanging(dt: number): void {
    const hold = this.getCurrentHold();
    if (!hold) {
      this.enterFalling('stamina');
      return;
    }

    const holdState = this.holdStates.get(hold.id);
    if (!holdState || holdState.broken) {
      this.enterFalling('loose');
      return;
    }

    this.climber.hangTimeOnHold += dt;

    // Calcular variación de resistencia según tipo de presa y mecánica de la montaña
    const progress = clamp(this.climber.y / Math.max(1, this.mountain.summitY), 0, 1);
    const isThinAirZone =
      this.mountain.signatureMechanic === 'altitude_thin_air' && progress > 0.55;
    const thinAirMult = isThinAirZone ? 1.25 : 1.0;

    if (hold.type === 'ledge') {
      const oxyBonus = hold.special === 'oxygen_pocket' ? 14 : 0;
      this.climber.stamina = Math.min(
        this.climber.maxStamina,
        this.climber.stamina + (STAMINA_RECOVER_LEDGE + oxyBonus) * dt
      );
    } else if (hold.type === 'crack') {
      const oxyBonus = hold.special === 'oxygen_pocket' ? 14 : 0;
      this.climber.stamina = Math.min(
        this.climber.maxStamina,
        this.climber.stamina + (STAMINA_RECOVER_CRACK + oxyBonus) * dt
      );
    } else if (hold.special === 'oxygen_pocket') {
      // Bolsillo de oxígeno del Mont Blanc: permite recuperar el aliento
      this.climber.stamina = Math.min(
        this.climber.maxStamina,
        this.climber.stamina + 24 * dt
      );
    } else {
      let drain = STAMINA_DRAIN_SOLID;
      if (hold.type === 'loose') drain = STAMINA_DRAIN_LOOSE;
      else if (hold.type === 'ice') drain = STAMINA_DRAIN_ICE;

      // Sol/escarcha (Mulhacén): superficie helada o seca según el ciclo solar
      if (hold.special === 'sun_frost' && holdState.wetness > 0.25) {
        drain = lerp(drain, STAMINA_DRAIN_ICE, holdState.wetness);
      }

      // Roca húmeda por chubasco atlántico (Ben Nevis): medio hielo al mojarse
      if (hold.special === 'wet_rock' && holdState.wetness > 0.2) {
        drain = lerp(drain, STAMINA_DRAIN_ICE, holdState.wetness * 0.72);
      }

      // Desplome calizo (Naranjo): drena 1.35x en estático para premiar el encadene dyno
      if (hold.special === 'overhang') {
        drain *= 1.35;
      }

      // Bolos de conglomerado (Montserrat): más estable desde arriba, más exigente por debajo
      if (hold.special === 'bolo') {
        drain *= this.boloPerchedOnTop ? 0.82 : 1.22;
      }

      // Cornisa expuesta (Aneto): las rachas del glaciar exigen más agarre
      if (hold.special === 'cornice' && Math.abs(this.activeWindX) > 95) {
        drain *= 1.18;
      }

      // Temblor volcánico (Etna): sacude la corteza volcánica
      if (hold.special === 'volcanic_crust' && this.activeTremorIntensity > 0.45) {
        drain *= 1.3;
      }

      // Aire fino en altura (Mont Blanc)
      drain *= thinAirMult;

      // No drenar en la presa de salida antes del primer salto para que el jugador explore tranquilo
      if (this.climber.jumps === 0 && hold.id === this.mountain.holds[0]?.id) {
        drain = 0;
      }

      this.climber.stamina = Math.max(0, this.climber.stamina - drain * dt);
    }

    // Desprendimiento progresivo en presas quebradizas y corteza volcánica en temblor
    const isCrumblingCrust =
      hold.special === 'volcanic_crust' && this.activeTremorIntensity > 0.45;
    if (hold.type === 'loose' || isCrumblingCrust) {
      const baseCrumble = hold.crumbleTime ?? DEFAULT_CRUMBLE_SEC;
      const tremorMult = this.activeTremorIntensity > 0.45 ? 1.85 : 1.0;
      holdState.crumbleProgress = clamp(
        holdState.crumbleProgress + (dt / Math.max(0.45, baseCrumble)) * tremorMult,
        0,
        1
      );

      if (holdState.crumbleProgress >= 0.5 && !this.crumbleWarnHalfSent) {
        this.crumbleWarnHalfSent = true;
        this.callbacks.onSound?.('crumble_warn', 0.65);
        this.callbacks.onHaptic?.('tick');
        this.callbacks.onParticle?.('debris', hold.x, hold.y, { color: '#9c8c7a' });
      }
      if (holdState.crumbleProgress >= 0.82 && !this.crumbleWarnCritSent) {
        this.crumbleWarnCritSent = true;
        this.callbacks.onSound?.('crumble_warn', 1.0);
        this.callbacks.onHaptic?.('warn');
        this.callbacks.onParticle?.('debris', hold.x, hold.y, { color: '#7d6e5d' });
      }

      if (holdState.crumbleProgress >= 1) {
        holdState.broken = true;
        holdState.respawnTimer = HOLD_RESPAWN_SEC;
        this.callbacks.onSound?.('crumble', 1.0);
        this.callbacks.onHaptic?.('heavy');
        this.callbacks.onParticle?.('crumble', hold.x, hold.y, { color: '#8a7967' });
        this.enterFalling('loose');
        return;
      }
    }

    // Pérdida de agarre por fatiga
    if (this.climber.stamina <= 0) {
      const isSlip = hold.type === 'ice' || holdState.wetness > 0.55;
      this.callbacks.onSound?.(isSlip ? 'ice_slip' : 'stamina_out', 1.0);
      this.callbacks.onHaptic?.('warn');
      this.enterFalling(isSlip ? 'ice_slip' : 'stamina');
      return;
    }
  }

  private stepAirborne(dt: number): void {
    this.climber.airTime += dt;

    const localThermal = this.computeLocalThermalLift(this.climber.x, this.climber.y);
    const totalThermal = this.activeThermalY + localThermal;

    const prevX = this.climber.x;
    const prevY = this.climber.y;

    this.climber.vx += this.activeWindX * dt;
    this.climber.vy += (-GRAVITY + totalThermal) * dt;
    let nextX = prevX + this.climber.vx * dt;
    let nextY = prevY + this.climber.vy * dt;

    // Colisión con grietas/techos infranqueables de la pared (desvío físico justo, nunca muerte instantánea)
    const fissurePad = 8;
    const hitFissure = segmentHitsFissure(
      prevX,
      prevY,
      nextX,
      nextY,
      this.mountain.fissures,
      fissurePad
    );
    if (hitFissure) {
      const halfH = hitFissure.height * 0.5 + fissurePad;
      const fBottom = hitFissure.y - halfH;
      const fTop = hitFissure.y + halfH;
      const fLeft = hitFissure.xMin - fissurePad;
      const fRight = hitFissure.xMax + fissurePad;

      const openSideDir: -1 | 1 =
        hitFissure.side === 'left'
          ? 1
          : hitFissure.side === 'right'
            ? -1
            : prevX < (hitFissure.xMin + hitFissure.xMax) * 0.5
              ? -1
              : 1;

      const dxStep = nextX - prevX;
      const dyStep = nextY - prevY;
      const tx =
        prevX < fLeft && dxStep > 0
          ? (fLeft - prevX) / dxStep
          : prevX > fRight && dxStep < 0
            ? (fRight - prevX) / dxStep
            : -Infinity;
      const ty =
        prevY < fBottom && dyStep > 0
          ? (fBottom - prevY) / dyStep
          : prevY > fTop && dyStep < 0
            ? (fTop - prevY) / dyStep
            : -Infinity;

      if (tx > ty) {
        // Impacto lateral contra el borde de la grieta: desviar hacia el lado abierto
        nextX = openSideDir > 0 ? fRight + 1 : fLeft - 1;
        this.climber.vx = openSideDir * Math.max(115, Math.abs(this.climber.vx) * 0.6);
      } else if (prevY <= hitFissure.y) {
        // Impacto desde abajo contra el techo/grieta: rebotar hacia abajo en caída recuperable
        nextY = fBottom - 1;
        this.climber.vy = -Math.max(140, Math.abs(this.climber.vy) * 0.42);
        this.climber.vx *= 0.6;
        this.climber.state = 'falling';
        this.climber.angularVel = this.climber.facing * 2.2;
        this.climber.combo = 0;
      } else {
        // Impacto desde arriba: deslizar/rebotar hacia el lado abierto para evitar bloqueo
        nextY = fTop + 1;
        this.climber.vy = Math.max(95, Math.abs(this.climber.vy) * 0.3);
        this.climber.vx = openSideDir * Math.max(115, Math.abs(this.climber.vx) * 0.6);
      }

      this.climber.x = nextX;
      this.climber.y = nextY;

      this.callbacks.onSound?.('hit_rock', 0.9);
      this.callbacks.onHaptic?.('heavy');
      this.callbacks.onHitStop?.(0.035, 5.5);
      this.callbacks.onParticle?.('debris', this.climber.x, this.climber.y, {
        text: '¡GRIETA!',
      });
    } else {
      this.climber.x = nextX;
      this.climber.y = nextY;
    }

    // Rebote elástico suave en paredes laterales del corredor
    if (this.climber.x < 24) {
      this.climber.x = 24 + (24 - this.climber.x);
      this.climber.vx = Math.abs(this.climber.vx) * 0.55;
      this.callbacks.onSound?.('wall_bump', 0.45);
    } else if (this.climber.x > WORLD_WIDTH - 24) {
      this.climber.x = WORLD_WIDTH - 24 - (this.climber.x - (WORLD_WIDTH - 24));
      this.climber.vx = -Math.abs(this.climber.vx) * 0.55;
      this.callbacks.onSound?.('wall_bump', 0.45);
    }

    if (this.climber.state === 'airborne') {
      // Inclinación corporal suave acorde a la parábola
      const targetRot = clamp(this.climber.vx * 0.0007, -0.35, 0.35);
      this.climber.rotation = lerp(this.climber.rotation, targetRot, 1 - Math.exp(-8 * dt));
    } else {
      this.climber.rotation += this.climber.angularVel * dt;
    }

    // Disponibilidad de rebote de pared en chimenea dolomítica (Tre Cime)
    if (
      this.mountain.signatureMechanic === 'dolomite_chimney' &&
      this.climber.state === 'airborne' &&
      !this.wallKickUsedSinceGrab
    ) {
      const nearCorridorEdge =
        this.climber.x <= 58 || this.climber.x >= WORLD_WIDTH - 58;
      let nearChimneyHold = false;
      if (!nearCorridorEdge) {
        for (const h of this.mountain.holds) {
          if (h.special !== 'chimney_wall') continue;
          if (Math.hypot(h.x - this.climber.x, h.y - this.climber.y) <= 88) {
            nearChimneyHold = true;
            break;
          }
        }
      }
      this.climber.wallKickAvailable = nearCorridorEdge || nearChimneyHold;
    } else {
      this.climber.wallKickAvailable = false;
    }

    // Actualizar mano que alcanza visualmente la presa más cercana dentro del radio de aproximación
    const nearestApproach = this.findNearestGrabbableHold(GRAB_APPROACH_RADIUS);
    this.climber.reachTarget = nearestApproach
      ? { x: nearestApproach.hold.x, y: nearestApproach.hold.y }
      : null;

    // Procesar buffer de toque de agarre
    if (this.climber.grabBufferTimer > 0) {
      this.climber.grabBufferTimer = Math.max(0, this.climber.grabBufferTimer - dt);
      if (this.climber.whiffCooldown <= 0) {
        const result = this.evaluateGrab(true);
        if (result === 'perfect' || result === 'good' || result === 'nearmiss') {
          return;
        }
      }
      if (this.climber.grabBufferTimer <= 0 && this.pendingBufferedTap) {
        this.pendingBufferedTap = false;
        this.climber.whiffCooldown = WHIFF_COOLDOWN_SEC;
        this.callbacks.onSound?.('whiff', 0.45);
        this.callbacks.onHaptic?.('tick');
      }
    }

    // Comprobar caída fuera del encuadre seguro -> retención de cuerda
    const catchFloorY = Math.max(-90, this.cameraY - 260);
    if (this.climber.y < catchFloorY && this.climber.vy < 0) {
      this.triggerRopeCatch();
    }
  }

  private evaluateGrab(isBufferedCheck: boolean): GrabQuality | null {
    const candidate = this.findBestGrabCandidate();

    if (candidate) {
      const { hold, distance } = candidate;
      const quality = this.classifyGrabQuality(hold, distance);
      this.pendingBufferedTap = false;
      this.completeGrab(hold, quality);
      return quality;
    }

    // Sin presa al alcance: comprobar rebote de chimenea en Tre Cime
    if (
      !isBufferedCheck &&
      this.mountain.signatureMechanic === 'dolomite_chimney' &&
      this.climber.wallKickAvailable &&
      this.climber.state === 'airborne'
    ) {
      this.executeWallKick();
      this.climber.grabBufferTimer = 0;
      this.pendingBufferedTap = false;
      return 'good';
    }

    if (isBufferedCheck) {
      return null;
    }

    // Si hay una presa aproximándose, mantener vivo el buffer sin castigar con cooldown aún
    const approaching = this.findNearestGrabbableHold(GRAB_APPROACH_RADIUS * 1.35);
    if (approaching) {
      return null;
    }

    // Toque al vacío lejos de cualquier presa: whiff breve para evitar aporrear
    this.pendingBufferedTap = false;
    this.climber.grabBufferTimer = 0;
    this.climber.whiffCooldown = WHIFF_COOLDOWN_SEC;
    this.callbacks.onSound?.('whiff', 0.6);
    this.callbacks.onHaptic?.('tick');
    this.callbacks.onParticle?.('whiff', this.climber.x, this.climber.y);
    return 'miss';
  }

  private findNearestGrabbableHold(
    maxRadius: number
  ): { hold: Hold; distance: number } | null {
    let bestHold: Hold | null = null;
    let bestDist = Infinity;

    for (const hold of this.mountain.holds) {
      const state = this.holdStates.get(hold.id);
      if (state?.broken) continue;
      const d = Math.hypot(hold.x - this.climber.x, hold.y - this.climber.y);
      if (
        hold.id === this.lastLaunchedHoldId &&
        !(this.climber.airTime >= 0.30 && this.climber.vy < -40) &&
        d <= maxRadius + 16
      ) {
        continue;
      }

      if (d <= maxRadius && d < bestDist) {
        bestDist = d;
        bestHold = hold;
      }
    }

    return bestHold ? { hold: bestHold, distance: bestDist } : null;
  }

  private findBestGrabCandidate(): { hold: Hold; distance: number } | null {
    let bestHold: Hold | null = null;
    let bestDist = Infinity;

    const gentleDescent = this.climber.vy <= 80 && this.climber.vy >= -320;

    for (const hold of this.mountain.holds) {
      const state = this.holdStates.get(hold.id);
      if (state?.broken) continue;

      const radiusBonus = hold.radius > 24 ? (hold.radius - 24) * 0.5 : 0;
      const ledgeBonus = hold.type === 'ledge' && gentleDescent ? 10 : 0;
      const maxReach = GRAB_NEARMISS_RADIUS + radiusBonus + ledgeBonus;

      const d = Math.hypot(hold.x - this.climber.x, hold.y - this.climber.y);
      if (
        hold.id === this.lastLaunchedHoldId &&
        !(this.climber.airTime >= 0.30 && this.climber.vy < -40)
      ) {
        continue;
      }

      if (d <= maxReach && d < bestDist) {
        bestDist = d;
        bestHold = hold;
      }
    }

    return bestHold ? { hold: bestHold, distance: bestDist } : null;
  }

  private classifyGrabQuality(hold: Hold, distance: number): GrabQuality {
    const fastFall = this.climber.vy < -280;
    const criticalStamina = this.climber.stamina < 15;
    const edgeReach = distance > GRAB_GOOD_RADIUS;

    if (edgeReach || fastFall || criticalStamina) {
      return 'nearmiss';
    }
    if (distance <= GRAB_PERFECT_RADIUS) {
      return 'perfect';
    }
    return 'good';
  }

  private completeGrab(hold: Hold, quality: GrabQuality): void {
    const prevY = this.climber.y;
    const prevAnchorY = this.lastAnchorY;
    const state = this.holdStates.get(hold.id);

    this.climber.x = hold.x;
    this.climber.y = hold.y;
    this.climber.vx = 0;
    this.climber.vy = 0;
    this.climber.rotation = 0;
    this.climber.angularVel = 0;
    this.climber.state = 'hanging';
    this.climber.currentHoldId = hold.id;
    this.climber.grabBufferTimer = 0;
    this.climber.whiffCooldown = 0;
    this.climber.timeSinceLastGrab = 0;
    this.climber.hangTimeOnHold = 0;
    this.climber.airTime = 0;
    this.climber.reachTarget = null;
    this.climber.wallKickAvailable = false;
    this.climber.lastGrabQuality = quality;
    this.climber.lastGrabPopupTimer = 1.15;

    this.wallKickUsedSinceGrab = false;
    this.crumbleWarnHalfSent = false;
    this.crumbleWarnCritSent = false;
    this.lastAnchorY = hold.y;
    this.bestHoldY = Math.max(this.bestHoldY, hold.y);
    this.chalkPulseTimer = 1.6;

    if (state) {
      state.visited = true;
      state.highlightPulse = 1.0;
    }

    // Recompensas y sensaciones táctiles por calidad de agarre
    if (quality === 'perfect') {
      this.climber.combo++;
      this.climber.perfectGrabs++;
      this.climber.stamina = Math.min(
        this.climber.maxStamina,
        this.climber.stamina + STAMINA_PERFECT_BONUS
      );
      const popup =
        this.climber.combo >= 2
          ? `¡CLAVADO x${this.climber.combo}!`
          : '¡CLAVADO!';
      this.climber.lastGrabPopupText = popup;
      this.callbacks.onHitStop?.(0.03, 2.4);
      this.callbacks.onSound?.('grab_perfect', Math.min(1.4, 0.9 + this.climber.combo * 0.1));
      this.callbacks.onHaptic?.('medium');
      this.callbacks.onParticle?.('perfect', hold.x, hold.y, {
        color: '#f5c542',
        text: popup,
      });
    } else if (quality === 'nearmiss') {
      this.climber.combo = 0;
      this.climber.nearMisses++;
      this.climber.stamina = Math.min(
        this.climber.maxStamina,
        Math.max(this.climber.stamina + 8, 18)
      );
      this.climber.lastGrabPopupText = '¡POR LOS PELOS!';
      this.callbacks.onHitStop?.(0.04, 4.5, 0.3, 0.16);
      this.callbacks.onSound?.('grab_nearmiss', 1.0);
      this.callbacks.onHaptic?.('heavy');
      this.callbacks.onParticle?.('nearmiss', hold.x, hold.y, {
        color: '#ff7a33',
        text: '¡POR LOS PELOS!',
      });
    } else {
      this.climber.combo = 0;
      this.climber.lastGrabPopupText = '';
      const grabSfx =
        hold.type === 'ice'
          ? 'grab_ice'
          : hold.special === 'iron_peg'
            ? 'grab_iron'
            : hold.type === 'ledge'
              ? 'rest_ledge'
              : 'grab_good';
      this.callbacks.onSound?.(grabSfx, 0.85);
      this.callbacks.onHaptic?.('light');
      this.callbacks.onParticle?.('chalk', hold.x, hold.y, { color: '#f5f2ea' });
    }

    // Efectos especiales por tipo de presa y característica de montaña
    if (hold.special === 'bolo') {
      if (prevY >= hold.y - 4) {
        this.boloPerchedOnTop = true;
        this.climber.stamina = Math.min(this.climber.maxStamina, this.climber.stamina + 10);
        this.callbacks.onParticle?.('perfect', hold.x, hold.y, {
          color: '#e5b869',
          text: '+10 ESTABILIDAD',
        });
      } else {
        this.boloPerchedOnTop = false;
      }
    } else {
      this.boloPerchedOnTop = false;
    }

    if (hold.special === 'ridge_switch') {
      const currentSide: -1 | 1 = hold.x < WORLD_WIDTH * 0.5 ? -1 : 1;
      if (currentSide !== this.lastLaunchSide) {
        this.climber.stamina = Math.min(this.climber.maxStamina, this.climber.stamina + 6);
        this.callbacks.onParticle?.('chalk', hold.x, hold.y, {
          color: '#a8d5ff',
          text: 'CAMBIO DE CARA',
        });
      }
    }

    if (hold.special === 'iron_peg' && quality !== 'good') {
      this.callbacks.onSound?.('grab_iron', 0.9);
    }

    if (hold.type === 'crack') {
      const wasClipped = state?.clipped ?? false;
      if (state) state.clipped = true;
      this.climber.lastCheckpointHoldId = hold.id;
      if (!wasClipped) {
        this.callbacks.onSound?.('clip_checkpoint', 1.0);
        this.callbacks.onHaptic?.('success');
        this.callbacks.onParticle?.('checkpoint', hold.x, hold.y, {
          color: '#4de09a',
          text: '¡SEGURO!',
        });
      }
    }

    // Despejar niebla cercana al agarrar en Peñalara
    if (this.mountain.signatureMechanic === 'granite_fog_clear') {
      for (const h of this.mountain.holds) {
        if (h.special !== 'mist_veiled') continue;
        if (Math.hypot(h.x - hold.x, h.y - hold.y) <= 230) {
          const hs = this.holdStates.get(h.id);
          if (hs) hs.highlightPulse = 1.0;
        }
      }
    }

    // Recompensa positiva al leer la pared y superar un paso clave (grieta/techo)
    if (this.mountain.fissures && this.mountain.fissures.length > 0) {
      for (const fissure of this.mountain.fissures) {
        if (this.clearedFissureIds.has(fissure.id)) continue;
        const clearY = fissure.y + fissure.height * 0.5 + 8;
        if (hold.y > clearY && prevAnchorY <= clearY) {
          this.clearedFissureIds.add(fissure.id);
          this.climber.stamina = Math.min(
            this.climber.maxStamina,
            this.climber.stamina + 10
          );
          this.callbacks.onSound?.('collectible', 0.65);
          this.callbacks.onHaptic?.('light');
          this.callbacks.onParticle?.('spark', hold.x, hold.y, {
            color: '#38bdf8',
            text: '¡PASO CLAVE!',
          });
        }
      }
    }

    // Recoger coleccionable si esta presa tiene uno
    this.checkCollectibleOnHold(hold, state);

    this.callbacks.onGrab?.(quality, hold, this.climber.combo);
    this.recordGhostFrame();

    // Comprobar si hemos alcanzado la cumbre (última presa)
    const summitHold = this.mountain.holds[this.mountain.holds.length - 1];
    if (summitHold && hold.id === summitHold.id) {
      this.completeSummit();
    }
  }

  private executeWallKick(): void {
    const pushDir = this.climber.x < WORLD_WIDTH * 0.5 ? 1 : -1;
    this.climber.vx = pushDir * 245;
    this.climber.vy = Math.max(this.climber.vy * 0.25, 0) + 415;
    this.climber.facing = pushDir;
    this.climber.wallKickAvailable = false;
    this.wallKickUsedSinceGrab = true;
    this.climber.lastGrabPopupText = '¡REBOTE!';
    this.climber.lastGrabPopupTimer = 0.75;

    this.callbacks.onSound?.('wall_kick', 0.95);
    this.callbacks.onHaptic?.('medium');
    this.callbacks.onParticle?.('chalk', this.climber.x, this.climber.y, {
      color: '#ffd79a',
      text: '¡REBOTE!',
      dx: -pushDir * 60,
      dy: -40,
    });
  }

  private checkCollectibleOnHold(
    hold: Hold,
    state: HoldRuntimeState | undefined
  ): void {
    if (state?.collectibleTaken) return;

    const collectible = this.mountain.collectibles.find(
      (c) => c.holdId === hold.id || (hold.collectibleId && c.id === hold.collectibleId)
    );
    if (!collectible || this.collectedIds.has(collectible.id)) return;

    if (state) state.collectibleTaken = true;
    this.collectedIds.add(collectible.id);
    this.callbacks.onCollectible?.(
      collectible.id,
      collectible.name,
      collectible.rewardCoins
    );
    this.callbacks.onSound?.('collectible', 1.0);
    this.callbacks.onHaptic?.('success');
    this.callbacks.onParticle?.('collectible', hold.x, hold.y, {
      color: '#ffd84d',
      text: `+${collectible.rewardCoins}`,
    });
  }

  private enterFalling(cause: FallReport['cause']): void {
    this.aim = createEmptyAim();
    const hold = this.getCurrentHold();
    if (hold) {
      this.lastAnchorY = hold.y;
    }
    this.pendingFallCause = cause;
    this.climber.currentHoldId = null;
    this.climber.state = 'falling';
    this.climber.vy = Math.min(this.climber.vy, -45);
    this.climber.angularVel = this.climber.facing * 2.4;
    this.climber.combo = 0;
  }

  private triggerRopeCatch(): void {
    this.aim = createEmptyAim();
    this.climber.state = 'rope_catch';
    this.climber.vx = 0;
    this.climber.vy = 0;
    this.climber.angularVel = 0;
    this.climber.falls++;
    this.climber.combo = 0;

    const refY = Math.max(0, this.bestHoldY, this.lastAnchorY);
    const section = this.findSectionForY(refY);
    const altitudeM = worldYToElevationM(
      refY,
      this.mountain.summitY,
      this.mountain.baseElevationM,
      this.mountain.summitElevationM
    );
    const progressPct = Math.round(
      clamp(refY / Math.max(1, this.mountain.summitY), 0, 1) * 100
    );

    const startY = this.mountain.holds[0]?.y ?? 0;
    const report: FallReport = {
      mountainId: this.mountain.id,
      mountainName: this.mountain.name,
      altitudeM,
      summitElevationM: this.mountain.summitElevationM,
      progressPct,
      sectionName: section?.name ?? this.mountain.name,
      cause: this.pendingFallCause,
      timeSec: Math.round(this.elapsedSec * 100) / 100,
      jumps: this.climber.jumps,
      perfectGrabs: this.climber.perfectGrabs,
      nearMisses: this.climber.nearMisses,
      canCheckpointRespawn: this.climber.lastCheckpointHoldId !== null,
      canRewardedRescue: !this.climber.rescueUsedThisRun && this.bestHoldY > startY,
      x: this.climber.x,
      y: this.climber.y,
    };

    this.lastFallReport = report;
    this.recordGhostFrame();
    this.callbacks.onHitStop?.(0.05, 6.0);
    this.callbacks.onSound?.('rope_catch', 1.0);
    this.callbacks.onHaptic?.('heavy');
    this.callbacks.onFall?.(report);
  }

  private completeSummit(): void {
    this.aim = createEmptyAim();
    this.climber.state = 'summit';
    this.climber.vx = 0;
    this.climber.vy = 0;
    this.climber.stamina = this.climber.maxStamina;
    this.recordGhostFrame();

    const timeSec = Math.round(this.elapsedSec * 100) / 100;
    const isNewRecord =
      this.previousBestSec === null || timeSec < this.previousBestSec;

    const collectiblesCoins = this.mountain.collectibles
      .filter((c) => this.collectedIds.has(c.id))
      .reduce((acc, c) => acc + c.rewardCoins, 0);
    const cleanBonus = this.climber.falls === 0 ? 25 : 0;
    const dailyBonus = this.isDaily ? 35 : 0;
    const perfectBonus = Math.min(30, this.climber.perfectGrabs * 3);
    const coinsEarned =
      this.mountain.summitReward.coins +
      collectiblesCoins +
      cleanBonus +
      dailyBonus +
      perfectBonus;

    const leaguePointsEarned =
      40 +
      this.mountain.difficulty * 18 +
      (this.climber.falls === 0 ? 25 : 0) +
      (this.isDaily ? 30 : 0) +
      Math.min(25, this.climber.perfectGrabs * 2);

    const seasonXpEarned =
      50 +
      this.mountain.difficulty * 20 +
      this.collectedIds.size * 15 +
      this.spottedFauna.size * 10 +
      (this.isDaily ? 40 : 0);

    const report: SummitReport = {
      mountainId: this.mountain.id,
      mountainName: this.mountain.name,
      summitElevationM: this.mountain.summitElevationM,
      timeSec,
      isNewRecord,
      previousBestSec: this.previousBestSec,
      falls: this.climber.falls,
      jumps: this.climber.jumps,
      perfectGrabs: this.climber.perfectGrabs,
      nearMisses: this.climber.nearMisses,
      collectiblesFound: Array.from(this.collectedIds),
      faunaSpotted: Array.from(this.spottedFauna),
      coinsEarned,
      leaguePointsEarned,
      seasonXpEarned,
      isDaily: this.isDaily,
      dateIso: new Date().toISOString(),
      ghostCode: this.encodeGhostCode(timeSec),
    };

    this.lastSummitReport = report;
    this.callbacks.onHitStop?.(0.06, 3.0);
    this.callbacks.onSound?.('summit', 1.0);
    this.callbacks.onHaptic?.('success');
    this.callbacks.onParticle?.('summit', this.climber.x, this.climber.y, {
      color: '#ffd84d',
      text: '¡CUMBRE!',
    });
    this.callbacks.onSummit?.(report);
  }

  /**
   * Simulación auténtica de las 14 mecánicas propias de cada montaña.
   */
  private updateSignatureMechanics(dt: number): void {
    const section = this.getCurrentSection();
    const windBase = section?.windBase ?? 0;
    const hazardIntensity = section?.hazardIntensity ?? 0.35;
    const t = this.elapsedSec;
    const progress = clamp(this.climber.y / Math.max(1, this.mountain.summitY), 0, 1);

    // Reiniciar canales ambientales antes de calcular los de la montaña actual
    this.activeWindX = windBase * 45;
    this.activeThermalY = 0;
    this.activeFogAlpha = 0;
    this.activeSunGlare = 0;
    this.activeTremorIntensity = 0;
    this.activeSquallIntensity = 0;

    switch (this.mountain.signatureMechanic) {
      case 'volcanic_thermal': {
        // Teide: corrientes térmicas periódicas en chimeneas volcánicas
        const thermalPulse = Math.max(0, Math.sin(t * 1.15));
        this.activeThermalY = thermalPulse * (120 + hazardIntensity * 110);
        this.syncAmbientThermalHazards(thermalPulse);
        break;
      }

      case 'sun_glare_melt': {
        // Mulhacén: ciclo rítmico de sol/sombra que derrite y vuelve resbaladizas las presas sun_frost
        const sunWave = 0.5 + 0.5 * Math.sin(t * 0.65);
        this.activeSunGlare = sunWave * (0.45 + hazardIntensity * 0.55);
        const targetWet = clamp((sunWave - 0.35) / 0.55, 0, 1);
        for (const hold of this.mountain.holds) {
          if (hold.special !== 'sun_frost') continue;
          const st = this.holdStates.get(hold.id);
          if (st) st.wetness = lerp(st.wetness, targetWet, 1 - Math.exp(-3 * dt));
        }
        break;
      }

      case 'glacier_bridge': {
        // Aneto: rachas periódicas del glaciar sobre cornisas expuestas
        const gustWave = Math.sin(t * 0.9) * (0.6 + 0.4 * Math.cos(t * 0.41));
        this.activeWindX =
          windBase * 55 + gustWave * (85 + hazardIntensity * 95);
        break;
      }

      case 'limestone_overhang': {
        // Naranjo de Bulnes: brisa ligera de Picos; el protagonismo está en los desplomes y el dyno
        this.activeWindX = windBase * 40 + Math.sin(t * 0.5) * 28;
        break;
      }

      case 'conglomerate_bolas': {
        // Montserrat: brisa mediterránea suave; la mecánica clave está en dominar los bolos desde arriba
        this.activeWindX = windBase * 35 + Math.sin(t * 0.45) * 24;
        break;
      }

      case 'twin_saddle_wind': {
        // Pedraforca: oleadas rítmicas de viento cruzado en la Enforcadura con pausas claras para saltar
        const rawWave = Math.sin(t * 0.85);
        const shaped = Math.sign(rawWave) * Math.pow(Math.abs(rawWave), 1.35);
        const nearGate = this.isNearSpecialHold('wind_gate', 180);
        const gateMult = nearGate ? 1.22 : 0.85;
        this.activeWindX =
          (windBase * 50 + shaped * (105 + hazardIntensity * 95)) * gateMult;
        break;
      }

      case 'granite_fog_clear': {
        // Peñalara: niebla cambiante que se despeja por pulsos y al usar magnesio
        const fogWave = 0.5 + 0.5 * Math.sin(t * 0.55);
        const chalkClear = clamp(this.chalkPulseTimer / 1.6, 0, 1) * 0.45;
        const rawFog = 0.14 + fogWave * (0.42 + hazardIntensity * 0.3);
        this.activeFogAlpha = clamp(rawFog - chalkClear, 0.05, 0.86);
        break;
      }

      case 'altitude_thin_air': {
        // Mont Blanc: aire fino por encima del 55% + viento constante de alta montaña
        this.activeWindX =
          windBase * 65 + Math.sin(t * 0.6) * (35 + progress * 45);
        const hasThinAir = this.hazards.some((h) => h.kind === 'thin_air');
        if (progress > 0.55 && !hasThinAir) {
          this.hazards.push({
            id: 'mont_blanc_thin_air',
            kind: 'thin_air',
            x: WORLD_WIDTH * 0.5,
            y: this.climber.y,
            vx: 0,
            vy: 0,
            radius: 220,
            phase: 'active',
            timer: 0,
            duration: 9999,
          });
        } else if (progress <= 0.55 && hasThinAir) {
          this.hazards = this.hazards.filter((h) => h.kind !== 'thin_air');
        }
        break;
      }

      case 'arete_switchback': {
        // Matterhorn: alternancia de exposición entre la cara izquierda (<210) y derecha (>=210)
        const faceCycle = Math.sin(t * 0.52);
        const leftExposed = faceCycle >= 0;
        const climberOnLeft = this.climber.x < WORLD_WIDTH * 0.5;
        const isExposed = climberOnLeft === leftExposed;
        const exposureMag = Math.abs(faceCycle) * (105 + hazardIntensity * 90);
        this.activeWindX = isExposed
          ? (leftExposed ? 1 : -1) * exposureMag
          : (leftExposed ? 1 : -1) * exposureMag * 0.22;
        this.activeSunGlare = isExposed ? 0.35 : 0.08;
        break;
      }

      case 'north_face_rockfall': {
        // Eiger: cara Norte con viento constante y desprendimientos más intensos (gestionados abajo con cadencia potenciada)
        this.activeWindX = windBase * 55 + Math.sin(t * 0.72) * 38;
        break;
      }

      case 'dolomite_chimney': {
        // Tre Cime: chimenea vertical con eco y rebotes de pared
        this.activeWindX = windBase * 32 + Math.sin(t * 0.62) * 26;
        break;
      }

      case 'via_ferrata_iron': {
        // Triglav: clavijas metálicas + ráfagas de tormenta cerca de la arista cimera
        const stormWeight = clamp((progress - 0.35) / 0.5, 0.2, 1.0);
        const gust = Math.sin(t * 1.1) * Math.sin(t * 0.38);
        this.activeWindX =
          windBase * 50 + gust * (120 + hazardIntensity * 85) * stormWeight;
        break;
      }

      case 'scottish_squall': {
        // Ben Nevis: claros alternados con chubascos atlánticos que empapan wet_rock
        const squallWave = clamp(Math.sin(t * 0.55) * 1.35 - 0.15, 0, 1);
        this.activeSquallIntensity = squallWave * (0.45 + hazardIntensity * 0.55);
        this.activeWindX =
          windBase * 60 + this.activeSquallIntensity * 135;
        this.activeFogAlpha = this.activeSquallIntensity * 0.32;

        for (const hold of this.mountain.holds) {
          if (hold.special !== 'wet_rock') continue;
          const st = this.holdStates.get(hold.id);
          if (!st) continue;
          if (this.activeSquallIntensity > 0.35) {
            st.wetness = clamp(st.wetness + dt * 0.42 * this.activeSquallIntensity, 0, 1);
          } else {
            st.wetness = clamp(st.wetness - dt * 0.28, 0, 1);
          }
        }
        break;
      }

      case 'lava_tremor': {
        // Etna: ciclos sísmicos con aviso (1.4s) -> temblor activo (2.1s) -> calma (4.0s)
        const cycleLen = 7.5;
        const cycleIdx = Math.floor(t / cycleLen);
        const phaseT = t % cycleLen;

        if (phaseT < 1.4) {
          // Fase de aviso sísmico
          this.activeTremorIntensity = 0.25 * (phaseT / 1.4);
          if (this.tremorWarnedCycle !== cycleIdx) {
            this.tremorWarnedCycle = cycleIdx;
            this.callbacks.onSound?.('tremor_warn', 0.75);
            this.callbacks.onHaptic?.('warn');
          }
        } else if (phaseT < 3.5) {
          // Temblor activo
          const activePhase = (phaseT - 1.4) / 2.1;
          const envelope = Math.sin(activePhase * Math.PI);
          this.activeTremorIntensity = 0.55 + envelope * (0.35 + hazardIntensity * 0.15);
        } else {
          this.activeTremorIntensity = 0;
        }
        this.activeWindX = windBase * 45 + Math.sin(t * 0.7) * 32;
        break;
      }
    }

    // Presión externa de desprendimientos en las 14 cumbres (escalada por dificultad, altitud y tiempo en presa)
    this.updateUniversalRockfalls(dt, hazardIntensity, progress);
  }

  private updateUniversalRockfalls(
    dt: number,
    hazardIntensity: number,
    progress: number
  ): void {
    // Tregua en la repisa de salida hasta el primer salto y al coronar / caer
    if (this.climber.jumps <= 0) return;
    if (
      this.climber.state !== 'hanging' &&
      this.climber.state !== 'aiming' &&
      this.climber.state !== 'airborne'
    ) {
      return;
    }

    const isEiger = this.mountain.signatureMechanic === 'north_face_rockfall';
    const isCamping =
      (this.climber.state === 'hanging' || this.climber.state === 'aiming') &&
      this.climber.hangTimeOnHold > 2.4;

    // Si el escalador se queda quieto demasiado tiempo en la misma presa, la presión se acelera
    const rateMult = isCamping ? 1.6 : 1.0;
    this.rockfallCooldown -= dt * rateMult;

    if (this.rockfallCooldown <= 0) {
      this.spawnRockfallHazard(isCamping);

      // En el Eiger (tramos duros) pueden caer dos piedras casi seguidas por canales distintos
      if (isEiger && hazardIntensity >= 0.72 && this.hazardCounter % 3 === 0) {
        this.spawnRockfallHazard(false, 68);
      }

      if (isEiger) {
        this.rockfallCooldown = Math.max(3.7, 7.7 - hazardIntensity * 2.9);
      } else {
        const diff = this.mountain.difficulty;
        const baseInterval = 5.35 - diff * 0.46 - hazardIntensity * 1.05 - progress * 0.45;
        this.rockfallCooldown = clamp(baseInterval * 2, 4.5, 9.8);
      }
    }
  }

  private computeLocalThermalLift(x: number, y: number): number {
    if (this.mountain.signatureMechanic !== 'volcanic_thermal') return 0;

    for (const hold of this.mountain.holds) {
      if (hold.special !== 'thermal_vent') continue;
      const dx = Math.abs(hold.x - x);
      const dy = y - hold.y;
      if (dx <= 105 && dy >= -70 && dy <= 185) {
        const proximity = 1 - dx / 105;
        return 250 * proximity;
      }
    }
    return 0;
  }

  private isNearSpecialHold(special: Hold['special'], radius: number): boolean {
    for (const hold of this.mountain.holds) {
      if (hold.special !== special) continue;
      if (Math.hypot(hold.x - this.climber.x, hold.y - this.climber.y) <= radius) {
        return true;
      }
    }
    return false;
  }

  private syncAmbientThermalHazards(thermalPulse: number): void {
    // Mantener eventos visuales de chimeneas térmicas visibles alrededor de la cámara
    this.hazards = this.hazards.filter((h) => h.kind !== 'thermal');
    if (thermalPulse <= 0.15) return;

    for (const hold of this.mountain.holds) {
      if (hold.special !== 'thermal_vent') continue;
      if (Math.abs(hold.y - this.cameraY) > 460) continue;
      this.hazards.push({
        id: `thermal_${hold.id}`,
        kind: 'thermal',
        x: hold.x,
        y: hold.y + 40,
        vx: 0,
        vy: 140 * thermalPulse,
        radius: 56,
        phase: 'active',
        timer: thermalPulse,
        duration: 1,
      });
    }
  }

  private spawnRockfallHazard(forceDirectTarget = false, xOffset = 0): void {
    const isEiger = this.mountain.signatureMechanic === 'north_face_rockfall';
    const diff = this.mountain.difficulty;
    const isGripping = this.climber.state === 'hanging' || this.climber.state === 'aiming';

    // 75% de las piedras (o 100% si el jugador se queda mucho tiempo en su presa) apuntan a la línea del escalador
    const aimAtClimber =
      xOffset === 0 && (forceDirectTarget || (isGripping && this.hazardCounter % 4 !== 2));

    let laneX: number;
    if (aimAtClimber) {
      const microJitter = ((this.hazardCounter % 3) - 1) * 5;
      laneX = clamp(this.climber.x + microJitter, 54, WORLD_WIDTH - 54);
    } else {
      const laneHolds = this.mountain.holds.filter(
        (h) =>
          (isEiger ? h.special === 'chute_lane' : true) &&
          h.y >= this.climber.y + 30 &&
          h.y <= this.climber.y + 460
      );
      if (laneHolds.length > 0 && xOffset === 0) {
        laneX = clamp(laneHolds[this.hazardCounter % laneHolds.length].x, 54, WORLD_WIDTH - 54);
      } else {
        const side = this.hazardCounter % 2 === 0 ? 1 : -1;
        const shift = xOffset !== 0 ? side * xOffset : side * 56;
        laneX = clamp(this.climber.x + shift, 54, WORLD_WIDTH - 54);
      }
    }

    this.hazardCounter++;
    const spawnY = Math.max(this.climber.y + 520, this.cameraY + 560);
    const speed = isEiger
      ? ROCKFALL_SPEED + 45 + (this.hazardCounter % 3) * 20
      : 380 + diff * 22 + (this.hazardCounter % 3) * 14;
    const radius = isEiger
      ? 17 + (this.hazardCounter % 3) * 2
      : 14 + Math.floor(diff * 0.7) + (this.hazardCounter % 2) * 2;
    const warningSec = isEiger
      ? Math.max(1.25, ROCKFALL_WARNING_SEC - 0.2)
      : clamp(1.8 - diff * 0.08, 1.35, 1.75);

    this.hazards.push({
      id: `rockfall_${this.hazardCounter}`,
      kind: 'rockfall',
      x: laneX,
      y: spawnY,
      vx: 0,
      vy: -speed,
      radius,
      phase: 'warning',
      timer: 0,
      duration: warningSec,
    });

    this.callbacks.onSound?.('rockfall_warn', 0.85);
    this.callbacks.onHaptic?.('warn');
  }

  private updateHazards(dt: number): void {
    const remaining: HazardEvent[] = [];

    for (const h of this.hazards) {
      if (h.kind === 'thermal') {
        remaining.push(h);
        continue;
      }

      h.timer += dt;

      if (h.kind === 'rockfall') {
        if (h.phase === 'warning') {
          if (h.timer >= h.duration) {
            h.phase = 'active';
            h.timer = 0;
            this.callbacks.onSound?.('rockfall_drop', 0.9);
          }
          remaining.push(h);
        } else if (h.phase === 'active') {
          h.x += h.vx * dt;
          h.y += h.vy * dt;

          // Comprobar impacto con el escalador (si está agarrado, apuntando o en el aire)
          const vulnerable =
            this.climber.state === 'hanging' ||
            this.climber.state === 'aiming' ||
            this.climber.state === 'airborne';

          if (vulnerable) {
            const dist = Math.hypot(h.x - this.climber.x, h.y - this.climber.y);
            if (dist <= h.radius + 17) {
              const knockedHoldId = this.climber.currentHoldId;
              const knockDir = this.climber.x < h.x ? -1 : 1;

              this.callbacks.onSound?.('hit_rock', 1.0);
              this.callbacks.onHaptic?.('heavy');
              this.callbacks.onHitStop?.(0.065, 8.5);
              this.callbacks.onParticle?.('rock_hit', this.climber.x, this.climber.y, {
                color: '#f87171',
                text: '¡IMPACTO!',
              });

              // Impide re-agarrar en el mismo frame la piedra de la que acaba de ser derribado
              if (knockedHoldId) {
                this.lastLaunchedHoldId = knockedHoldId;
              }
              this.climber.airTime = 0;
              this.climber.vx = knockDir * 125;
              this.climber.vy = -115;
              this.enterFalling('hazard');
              continue;
            }
          }

          if (h.y >= this.cameraY - 260 && h.y >= -140) {
            remaining.push(h);
          }
        }
        continue;
      }

      if (h.timer < h.duration) {
        remaining.push(h);
      }
    }

    this.hazards = remaining;
  }

  private checkSectionAndFauna(): void {
    const y = Math.max(0, this.climber.y);

    // Sectores de altitud
    for (let i = 0; i < this.mountain.sections.length; i++) {
      const sec = this.mountain.sections[i];
      if (y >= sec.startY && (y < sec.endY || i === this.mountain.sections.length - 1)) {
        if (i !== this.currentSectionIndex) {
          this.currentSectionIndex = i;
          const elevM = worldYToElevationM(
            y,
            this.mountain.summitY,
            this.mountain.baseElevationM,
            this.mountain.summitElevationM
          );
          this.callbacks.onSectionChange?.(sec.name, elevM);
        }
        break;
      }
    }

    // Fauna autóctona
    for (const animal of this.mountain.fauna) {
      if (this.spottedFauna.has(animal.id)) continue;
      if (y >= animal.yRange[0] && y <= animal.yRange[1]) {
        this.spottedFauna.add(animal.id);
        this.callbacks.onFauna?.(animal.id, animal.name);
        this.callbacks.onSound?.('fauna', 0.7);
      }
    }
  }

  private findSectionForY(y: number): AltitudeSection | undefined {
    for (let i = 0; i < this.mountain.sections.length; i++) {
      const sec = this.mountain.sections[i];
      if (y >= sec.startY && (y < sec.endY || i === this.mountain.sections.length - 1)) {
        return sec;
      }
    }
    return this.mountain.sections[0];
  }

  private restoreHoldsAtOrAbove(minY: number): void {
    for (const hold of this.mountain.holds) {
      if (hold.y < minY) continue;
      const st = this.holdStates.get(hold.id);
      if (!st) continue;
      st.broken = false;
      st.crumbleProgress = 0;
      st.respawnTimer = 0;
    }
  }

  private clearActiveProjectiles(): void {
    this.hazards = this.hazards.filter((h) => h.kind !== 'rockfall');
    this.rockfallCooldown = 4.8;
  }

  private snapClimberSafelyToHold(hold: Hold): void {
    this.aim = createEmptyAim();
    this.climber.x = hold.x;
    this.climber.y = hold.y;
    this.climber.vx = 0;
    this.climber.vy = 0;
    this.climber.rotation = 0;
    this.climber.angularVel = 0;
    this.climber.state = 'hanging';
    this.climber.currentHoldId = hold.id;
    this.climber.stamina = this.climber.maxStamina;
    this.climber.grabBufferTimer = 0;
    this.climber.whiffCooldown = 0;
    this.climber.hangTimeOnHold = 0;
    this.climber.airTime = 0;
    this.climber.reachTarget = null;
    this.climber.wallKickAvailable = false;
    this.lastAnchorY = hold.y;
    this.cameraY = Math.max(0, hold.y + 80);
    this.crumbleWarnHalfSent = false;
    this.crumbleWarnCritSent = false;
    this.pendingBufferedTap = false;

    const st = this.holdStates.get(hold.id);
    if (st) {
      st.broken = false;
      st.crumbleProgress = 0;
      st.visited = true;
    }
  }

  private recordGhostFrame(): void {
    const stateCode: GhostFrame['state'] =
      this.climber.state === 'summit'
        ? 's'
        : this.climber.state === 'airborne'
          ? 'a'
          : this.climber.state === 'falling' || this.climber.state === 'rope_catch'
            ? 'f'
            : 'h';

    this.recordedFrames.push({
      t: Math.round(this.elapsedSec * 100) / 100,
      x: Math.round(this.climber.x * 10) / 10,
      y: Math.round(this.climber.y * 10) / 10,
      state: stateCode,
    });
  }

  private encodeGhostCode(timeSec: number): string {
    const idSlug = this.mountain.id.slice(0, 6).toUpperCase();
    const timeTag = Math.round(timeSec * 10).toString(36).toUpperCase();
    const jumpsTag = this.climber.jumps.toString(36).toUpperCase();
    const perfTag = this.climber.perfectGrabs.toString(36).toUpperCase();
    const checksum = (
      Math.round(timeSec * 100) +
      this.climber.jumps * 13 +
      this.climber.perfectGrabs * 7 +
      this.recordedFrames.length * 3
    )
      .toString(36)
      .slice(-3)
      .toUpperCase();
    return `CIMAS-${idSlug}-${timeTag}-${jumpsTag}J${perfTag}P-${checksum}`;
  }
}
