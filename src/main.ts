import './ui/styles.css';

import { ALL_MOUNTAINS, getMountainById, getNextMountain } from './mountains/index';
import { getSummitPanorama } from './mountains/summitViews';
import { ClimbEngine } from './core/engine';
import { InputController } from './core/controls';
import { computeOnboardingCue } from './core/onboarding';
import { CinematicController } from './core/cinematics';
import { EffectsManager, type ParticleKind } from './render/effects';
import { GameRenderer, type OnboardingCue as RenderOnboardingCue } from './render/renderer';
import { generateFallCardDataUrl, generateSummitPostcardDataUrl } from './render/postcard';
import { SoundEngine, type SfxName } from './audio/soundEngine';
import { HudController } from './ui/hud';
import { ShellController, type ShellViewModel } from './ui/shell';
import { copyTextToClipboard, shareImageOrDownload } from './ui/share';
import { t, formatMeters, formatTime, type Lang } from './i18n/strings';

import {
  exportSaveJson,
  getIsoWeekKey,
  getUtcDateKey,
  loadSave,
  persistSave,
} from './retention/storage';
import { evaluateStreakOnOpen, recordDailyClimbForStreak } from './retention/streaks';
import { buildDailyClimbMountain, getDailyLeaderboard } from './retention/dailyClimb';
import {
  claimMissionReward,
  generateDailyMissions,
  updateMissionProgress,
} from './retention/missions';
import { addLeaguePoints, syncLeagueWeek } from './retention/leagues';
import { claimSeasonNode, getSeasonNodes } from './retention/seasons';
import { decodeGhostCode, encodeGhostCode, generateRivalGhost } from './retention/ghosts';
import { requestSparseNotificationOptIn } from './retention/notifications';

import { COSMETIC_CATALOG, getCosmeticById } from './economy/catalog';
import { calculateRunCoins, equipCosmetic, purchaseCosmetic } from './economy/shop';
import {
  SimulatedAdProvider,
  SimulatedStoreProvider,
  canShowRewardedAd,
  recordRewardedAdWatched,
} from './economy/monetization';

import type { FallReport, GhostRun, SummitReport } from './types/game';
import type { MountainDefinition } from './types/mountain';
import type { SaveData } from './types/retention';

const SOUND_MAP: Record<string, SfxName> = {
  aim_tick: 'aim_tick',
  jump: 'jump',
  dyno: 'jump',
  grab_perfect: 'grab_perfect',
  grab_good: 'grab_good',
  grab_nearmiss: 'grab_nearmiss',
  grab_ice: 'grab_ice',
  grab_iron: 'grab_iron',
  launch_iron: 'grab_iron',
  clip_checkpoint: 'crack_clip',
  crack_clip: 'crack_clip',
  ledge_rest: 'ledge_rest',
  rest_ledge: 'ledge_rest',
  ice_slip: 'grab_ice',
  stamina_out: 'fall',
  crumble_warn: 'loose_crack',
  loose_crack: 'loose_crack',
  crumble: 'loose_break',
  loose_break: 'loose_break',
  hit_rock: 'loose_break',
  rockfall_drop: 'loose_break',
  whiff: 'whiff',
  fall: 'fall',
  rope_catch: 'rope_catch',
  rescue: 'rope_catch',
  rockfall_warn: 'rockfall_warn',
  tremor_warn: 'tremor',
  tremor: 'tremor',
  collectible: 'collectible',
  fauna: 'fauna',
  summit: 'summit',
  wall_kick: 'wall_kick',
  wall_bump: 'grab_good',
};

function getClimberVisualStyle(save: SaveData) {
  const outfit = getCosmeticById(save.equippedOutfitId);
  const chalk = getCosmeticById(save.equippedChalkId);
  const gear = getCosmeticById(save.equippedGearId);
  return {
    outfitPrimary: outfit?.primaryColor ?? '#d9483b',
    outfitSecondary: outfit?.secondaryColor ?? '#1e2c40',
    outfitAccent: outfit?.accentColor ?? '#f2c14e',
    chalkColor: chalk?.primaryColor ?? '#f8fafc',
    gearAccent: gear?.accentColor ?? '#cbd5e1',
  };
}

function getFlagColorsForMountain(save: SaveData, mountain: MountainDefinition): [string, string, string] {
  const equipped = getCosmeticById(save.equippedFlagId);
  if (equipped && equipped.category === 'flag') {
    return [equipped.primaryColor, equipped.secondaryColor, equipped.accentColor];
  }
  return mountain.summitReward.flagColors;
}

class CimasApp {
  private save: SaveData;
  private readonly todayKey: string;
  private readonly weekKey: string;
  private readonly dailyBuild: ReturnType<typeof buildDailyClimbMountain>;

  private readonly canvas: HTMLCanvasElement;
  private readonly sound: SoundEngine;
  private readonly effects: EffectsManager;
  private readonly renderer: GameRenderer;
  private readonly cinematics: CinematicController;
  private readonly adProvider: SimulatedAdProvider;
  private readonly storeProvider: SimulatedStoreProvider;
  private readonly hud: HudController;
  private readonly shell: ShellController;

  private engine: ClimbEngine;
  private input: InputController;

  private activeMountain: MountainDefinition;
  private isDailyRun = false;
  private titleActive = true;
  private lastFallCardUrl = '';
  private lastSummitPostcardUrl = '';
  private lastSummitReport: SummitReport | null = null;
  private lastFallReport: FallReport | null = null;
  private doubleCoinsClaimedForRun = false;
  private summitPanoramaActive = false;
  private summitPanoramaElapsedSec = 0;
  private lastFrameMs = 0;
  private rafId = 0;

  constructor() {
    this.todayKey = getUtcDateKey();
    this.weekKey = getIsoWeekKey();
    this.save = loadSave();

    // Daily climb build (deterministic per UTC day)
    this.dailyBuild = buildDailyClimbMountain(ALL_MOUNTAINS, this.todayKey);

    // Sync daily missions if date changed
    if (!this.save.dailyMissions.length || this.save.dailyMissions[0].dateKey !== this.todayKey) {
      this.save.dailyMissions = generateDailyMissions(this.todayKey);
    }

    // Sync daily climb progress for today
    if (!this.save.dailyClimb || this.save.dailyClimb.dateKey !== this.todayKey) {
      this.save.dailyClimb = {
        dateKey: this.todayKey,
        mountainId: this.dailyBuild.mountain.id,
        completed: false,
        bestTimeSec: null,
        attempts: 0,
        bestAltitudePct: 0,
      };
    }

    // Evaluate streak on open (applies 1 forgiven day rule!)
    const streakEval = evaluateStreakOnOpen(this.save.streak, this.todayKey);
    this.save.streak = streakEval.streak;

    // Sync weekly league rollover
    const leagueSync = syncLeagueWeek(this.save.league, this.weekKey, this.save.playerName);
    this.save.league = leagueSync.league;

    persistSave(this.save);

    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    const hudRoot = document.getElementById('hud-layer');
    const uiRoot = document.getElementById('ui-layer');
    const toastRoot = document.getElementById('toast-layer');
    if (!canvas || !hudRoot || !uiRoot || !toastRoot) {
      throw new Error('CIMAS root DOM elements missing');
    }
    this.canvas = canvas;

    this.sound = new SoundEngine();
    this.sound.setEnabled(this.save.soundEnabled, this.save.hapticsEnabled);

    this.effects = new EffectsManager();
    this.renderer = new GameRenderer(this.canvas, this.effects);
    this.cinematics = new CinematicController();
    this.adProvider = new SimulatedAdProvider(3, 1000);
    this.storeProvider = new SimulatedStoreProvider();

    // Pick initial mountain: first unsummited mountain so players always have a clear next peak!
    const nextUnsummited = ALL_MOUNTAINS.find((m) => !this.save.records[m.id]?.summited);
    this.activeMountain = nextUnsummited ?? ALL_MOUNTAINS[0];

    this.hud = new HudController(hudRoot, toastRoot, {
      onPause: () => this.pauseGame(),
      onResume: () => this.resumeGame(),
      onRetryStart: () => this.retryStart(),
      onRetryCheckpoint: () => this.retryCheckpoint(),
      onRewardedRescue: () => {
        void this.handleRewardedRescue();
      },
      onRewardedDoubleCoins: () => {
        void this.handleRewardedDoubleCoins();
      },
      onNextMountain: () => this.goToNextMountain(),
      onOpenMenu: (tab) => this.openMenu(tab),
      onShareFall: () => {
        void this.shareFallCard();
      },
      onShareSummit: () => {
        void this.shareSummitPostcard();
      },
      onCopyGhost: () => {
        void this.copyLastGhostCode();
      },
      onToggleMute: () => this.toggleSound(),
    });

    this.shell = new ShellController(uiRoot, {
      startClimb: (mountainId, isDaily) => this.startClimb(mountainId, isDaily),
      claimMission: (id) => this.handleClaimMission(id),
      claimSeason: (level) => this.handleClaimSeason(level),
      buyCosmetic: (id) => this.handleBuyCosmetic(id),
      equipCosmetic: (id) => this.handleEquipCosmetic(id),
      buyRemoveAds: () => {
        void this.handleBuyRemoveAds();
      },
      importGhost: (code) => this.handleImportGhost(code),
      toggleSound: () => this.toggleSound(),
      toggleHaptics: () => this.toggleHaptics(),
      setLang: (lang) => this.setLang(lang),
      setPlayerName: (name) => this.setPlayerName(name),
      toggleNotifications: () => {
        void this.handleToggleNotifications();
      },
      updateNotificationPref: (key, val) => this.handleUpdateNotificationPref(key, val),
      exportSave: () => {
        void this.handleExportSave();
      },
      dismissTitleAndPlay: () => this.dismissTitleAndPlay(),
    });

    this.engine = this.createEngine(this.activeMountain, false);
    this.input = new InputController(this.canvas, this.engine, {
      isBlocked: () =>
        this.titleActive || this.shell.isSheetOpen() || this.cinematics.isActive(),
      onRetry: () => {
        if (this.engine.climber.lastCheckpointHoldId && this.engine.climber.state !== 'summit') {
          this.retryCheckpoint();
        } else {
          this.retryStart();
        }
      },
    });

    // Unlock audio on very first gesture & dismiss title or skip active first-time animation cleanly!
    this.canvas.addEventListener(
      'pointerdown',
      (ev) => {
        this.sound.unlock();
        if (this.titleActive && !this.shell.isSheetOpen()) {
          ev.stopImmediatePropagation();
          this.dismissTitleAndPlay();
          return;
        }
        if (this.cinematics.isActive()) {
          ev.stopImmediatePropagation();
          this.cinematics.skip();
        }
      },
      { capture: true }
    );

    window.addEventListener('resize', () => this.renderer.resize());

    this.refreshShell();
    this.hud.setHudVisible(false);

    if (streakEval.status === 'forgiven') {
      this.hud.showToast(
        this.lang === 'es'
          ? 'Escudo de racha activado: 1 día perdonado'
          : 'Streak shield active: 1 missed day forgiven',
        'gold'
      );
    }

    if (leagueSync.promoted) {
      this.hud.showToast(
        this.lang === 'es'
          ? `¡Ascendiste de liga esta semana!`
          : `Promoted to the next weekly league!`,
        'gold'
      );
    }

    // Expose read-only / playtest verification handle
    (window as unknown as Record<string, unknown>).__CIMAS__ = {
      getState: () => ({
        mountainId: this.activeMountain.id,
        mountainName: this.activeMountain.name,
        isDaily: this.isDailyRun,
        titleActive: this.titleActive,
        climber: { ...this.engine.climber },
        altitudeM: this.engine.getAltitudeM(),
        progressPct: this.engine.getProgressPct(),
        holdCount: this.activeMountain.holds.length,
        saveCoins: this.save.coins,
        adFree: this.save.adFreePurchased,
      }),
      getMountains: () => ALL_MOUNTAINS.map((m) => ({ id: m.id, name: m.name, elevation: m.summitElevationM })),
      startClimb: (id: string, daily = false) => this.startClimb(id, daily),
      previewSummit: (mountainId?: string) => {
        const target = mountainId ? getMountainById(mountainId) ?? this.activeMountain : this.activeMountain;
        this.activeMountain = target;
        this.titleActive = false;
        this.shell.hideTitle();
        this.shell.closeSheet();
        this.cinematics.cancel();
        this.engine.paused = true;
        this.summitPanoramaActive = true;
        this.summitPanoramaElapsedSec = 0;
        this.hud.setHudVisible(false);
        const panorama = getSummitPanorama(target.id);
        const vistaSubtitle = this.lang === 'es' ? panorama.vistaTitleEs : panorama.vistaTitleEn;
        const previewReport: SummitReport = {
          mountainId: target.id,
          mountainName: target.name,
          summitElevationM: target.summitElevationM,
          timeSec: Math.max(42.3, target.estimatedTimeSec * 0.72),
          previousBestSec: null,
          isNewRecord: true,
          falls: 1,
          jumps: target.holds.length,
          perfectGrabs: Math.max(5, Math.floor(target.holds.length * 0.48)),
          nearMisses: 2,
          collectiblesFound: target.collectibles.slice(0, 1).map((c) => c.id),
          faunaSpotted: target.fauna.slice(0, 1).map((f) => f.id),
          coinsEarned: target.summitReward.coins,
          leaguePointsEarned: 120,
          seasonXpEarned: 95,
          isDaily: false,
          dateIso: new Date().toISOString(),
          ghostCode: '',
        };
        this.lastSummitReport = previewReport;
        this.hud.showSummitOverlay(previewReport, '', false, Boolean(getNextMountain(target.id)), this.lang, vistaSubtitle);
      },
    };

    this.registerServiceWorker();
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  private get lang(): Lang {
    return this.save.language;
  }

  private registerServiceWorker(): void {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Silent fallback in dev/unsupported environments
      });
    }
  }

  private getGhostsForMountain(mountain: MountainDefinition): GhostRun[] {
    const saved = this.save.ghosts.filter((g) => g.mountainId === mountain.id).slice(0, 2);
    if (saved.length > 0) return saved;
    return [generateRivalGhost(mountain)];
  }

  private createEngine(mountain: MountainDefinition, isDaily: boolean): ClimbEngine {
    const record = this.save.records[mountain.id];
    const style = getClimberVisualStyle(this.save);

    const engine = new ClimbEngine(
      mountain,
      {
        onSound: (sfx, intensity) => {
          const mapped = SOUND_MAP[sfx] ?? 'grab_good';
          this.sound.play(mapped, intensity ?? 1);
        },
        onHaptic: (kind) => {
          this.sound.haptic(kind);
        },
        onParticle: (kind, x, y, extra) => {
          this.spawnMappedParticle(kind, x, y, extra);
        },
        onGrab: (quality, hold, combo) => {
          if (!this.save.onboardingComplete && this.engine.climber.jumps >= 2) {
            this.save.onboardingComplete = true;
            persistSave(this.save);
          }

          if (quality === 'perfect') {
            this.save.stats.totalPerfectGrabs += 1;
            this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
              kind: 'perfect_grabs',
              delta: 1,
            });
          } else if (quality === 'nearmiss') {
            this.save.stats.totalNearMisses += 1;
            this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
              kind: 'near_misses',
              delta: 1,
            });
          }

          if (hold.type === 'ledge' && hold.y > 60) {
            this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
              kind: 'rest_ledges',
              delta: 1,
            });
          }
          if (hold.branch === 'risky') {
            this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
              kind: 'risky_holds',
              delta: 1,
            });
          }
        },
        onHitStop: (durationSec, shakeIntensity, slowMoFactor, slowMoSec) => {
          this.effects.triggerHitStop(
            durationSec,
            shakeIntensity ?? 0,
            slowMoFactor ?? 1,
            slowMoSec ?? 0
          );
        },
        onCollectible: (collectibleId, name, coins) => {
          if (!this.save.collectedRelicIds.includes(collectibleId)) {
            this.save.collectedRelicIds.push(collectibleId);
            this.save.coins += coins;
            persistSave(this.save);
          }
          this.hud.showToast(`${name} (+${coins})`, 'gold');
        },
        onFauna: (faunaId, name) => {
          if (!this.save.spottedFaunaIds.includes(faunaId)) {
            this.save.spottedFaunaIds.push(faunaId);
            persistSave(this.save);
            this.hud.showToast(
              this.lang === 'es' ? `Fauna avistada: ${name}` : `Wildlife spotted: ${name}`,
              'info'
            );
          }
        },
        onSectionChange: (sectionName, elevationM) => {
          if (!this.titleActive) {
            this.hud.showSectionBanner(sectionName, elevationM);
          }
        },
        onFall: (report) => this.handleFall(report),
        onSummit: (report) => this.handleSummit(report),
      },
      {
        isDaily,
        ghosts: this.getGhostsForMountain(mountain),
        previousBestSec: record?.bestTimeSec ?? null,
        playerName: this.save.playerName,
        outfitColor: style.outfitPrimary,
      }
    );

    return engine;
  }

  private spawnMappedParticle(
    kind: string,
    x: number,
    y: number,
    extra?: { color?: string; text?: string; dx?: number; dy?: number }
  ): void {
    const style = getClimberVisualStyle(this.save);

    switch (kind) {
      case 'chalk':
        this.effects.spawn('chalk', x, y, { color: extra?.color ?? style.chalkColor, count: 12 });
        if (extra?.text) {
          this.effects.addCallout(extra.text, x, y + 24, extra.color ?? '#f8fafc', 1.0);
        }
        break;
      case 'whiff':
        this.effects.spawn('chalk', x, y, { color: 'rgba(248, 250, 252, 0.55)', count: 5 });
        break;
      case 'perfect':
        this.effects.spawn('chalk', x, y, { color: style.chalkColor, count: 14 });
        this.effects.spawn('spark', x, y, { color: '#fde047', count: 10 });
        if (extra?.text) {
          this.effects.addCallout(extra.text, x, y + 26, '#fde047', 1.08);
        }
        break;
      case 'nearmiss':
        this.effects.spawn('spark', x, y, { color: '#fb923c', count: 18 });
        this.effects.addCallout(
          this.lang === 'es' ? '¡POR LOS PELOS!' : 'CLOSE CALL!',
          x,
          y + 30,
          '#fb923c',
          1.16
        );
        break;
      case 'checkpoint':
        this.effects.spawn('carabiner_spark', x, y, { color: '#34d399', count: 16 });
        this.effects.addCallout(
          this.lang === 'es' ? 'REUNIÓN ASEGURADA' : 'CHECKPOINT CLIPPED',
          x,
          y + 28,
          '#34d399',
          0.95
        );
        break;
      case 'rock_hit':
        this.effects.spawn('pebble', x, y, { count: 18, spread: 1.35 });
        this.effects.spawn('chalk', x, y, { color: '#f8fafc', count: 10, spread: 1.2 });
        this.effects.spawn('spark', x, y, { color: '#f87171', count: 10 });
        this.effects.addCallout(
          this.lang === 'es' ? '¡GOLPE DE PIEDRA!' : 'ROCK HIT!',
          x,
          y + 30,
          '#f87171',
          1.15
        );
        break;
      case 'crumble':
      case 'debris':
        this.effects.spawn('pebble', x, y, { count: 14 });
        break;
      case 'collectible':
        this.effects.spawn('spark', x, y, { color: '#ffd166', count: 18 });
        break;
      case 'dyno':
        this.effects.spawn('spark', x, y, { color: '#f97316', count: 12 });
        this.effects.addCallout('DYNO!', x, y + 24, '#fdba74', 1.02);
        break;
      case 'summit':
        this.effects.spawn('confetti', x, y, { count: 52 });
        break;
      default: {
        const safeKind: ParticleKind =
          kind === 'ice' || kind === 'snow' || kind === 'rain' || kind === 'ash' || kind === 'thermal' || kind === 'sweat'
            ? kind
            : 'spark';
        this.effects.spawn(safeKind, x, y, { color: extra?.color });
        if (extra?.text) {
          this.effects.addCallout(extra.text, x, y + 26, extra.color ?? '#f8fafc', 1.0);
        }
      }
    }
  }

  private ensureRecord(mountainId: string) {
    if (!this.save.records[mountainId]) {
      this.save.records[mountainId] = {
        mountainId,
        summited: false,
        bestTimeSec: null,
        bestProgressPct: 0,
        attempts: 0,
        falls: 0,
        collectiblesFound: [],
        faunaSpotted: [],
        lastPlayedIso: new Date().toISOString(),
      };
    }
    return this.save.records[mountainId];
  }

  private handleFall(report: FallReport): void {
    this.lastFallReport = report;
    const rec = this.ensureRecord(report.mountainId);
    rec.attempts += 1;
    rec.falls += 1;
    rec.bestProgressPct = Math.max(rec.bestProgressPct, report.progressPct);
    rec.lastPlayedIso = new Date().toISOString();

    const altitudeGained = Math.max(0, report.altitudeM - this.activeMountain.baseElevationM);
    this.save.stats.totalFalls += 1;
    this.save.stats.totalJumps += report.jumps;
    this.save.stats.totalAltitudeM += altitudeGained;

    const earnedCoins = calculateRunCoins({
      summited: false,
      progressPct: report.progressPct,
      perfectGrabs: report.perfectGrabs,
      nearMisses: report.nearMisses,
      difficulty: this.activeMountain.difficulty,
      isFirstSummit: false,
      isDaily: this.isDailyRun,
    });
    this.save.coins += earnedCoins;

    this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
      kind: 'altitude_total',
      delta: altitudeGained,
    });

    if (this.isDailyRun && this.save.dailyClimb) {
      this.save.dailyClimb.attempts += 1;
      this.save.dailyClimb.bestAltitudePct = Math.max(
        this.save.dailyClimb.bestAltitudePct,
        report.progressPct
      );
    }

    persistSave(this.save);
    this.refreshShell();

    this.lastFallCardUrl = generateFallCardDataUrl(this.activeMountain, report);
    const canWatchAd =
      report.canRewardedRescue && canShowRewardedAd(this.save, this.todayKey);

    this.hud.showFallOverlay(report, this.lastFallCardUrl, canWatchAd, this.lang);
  }

  private handleSummit(report: SummitReport): void {
    const rec = this.ensureRecord(report.mountainId);
    const isFirstSummit = !rec.summited;

    rec.attempts += 1;
    rec.summited = true;
    rec.bestProgressPct = 100;
    rec.lastPlayedIso = report.dateIso;
    if (rec.bestTimeSec === null || report.timeSec < rec.bestTimeSec) {
      rec.bestTimeSec = Number(report.timeSec.toFixed(2));
    }

    for (const cid of report.collectiblesFound) {
      if (!rec.collectiblesFound.includes(cid)) rec.collectiblesFound.push(cid);
      if (!this.save.collectedRelicIds.includes(cid)) this.save.collectedRelicIds.push(cid);
    }
    for (const fid of report.faunaSpotted) {
      if (!rec.faunaSpotted.includes(fid)) rec.faunaSpotted.push(fid);
      if (!this.save.spottedFaunaIds.includes(fid)) this.save.spottedFaunaIds.push(fid);
    }

    // Unlock mountain summit postcard, flag, and optional cosmetic reward!
    const reward = this.activeMountain.summitReward;
    if (!this.save.unlockedPostcards.includes(reward.postcardId)) {
      this.save.unlockedPostcards.push(reward.postcardId);
    }
    if (!this.save.unlockedFlags.includes(reward.flagId)) {
      this.save.unlockedFlags.push(reward.flagId);
    }
    if (reward.unlockOutfitId && !this.save.ownedItemIds.includes(reward.unlockOutfitId)) {
      this.save.ownedItemIds.push(reward.unlockOutfitId);
    }
    if (reward.unlockGearId && !this.save.ownedItemIds.includes(reward.unlockGearId)) {
      this.save.ownedItemIds.push(reward.unlockGearId);
    }

    const coinsEarned = calculateRunCoins({
      summited: true,
      progressPct: 100,
      perfectGrabs: report.perfectGrabs,
      nearMisses: report.nearMisses,
      difficulty: this.activeMountain.difficulty,
      isFirstSummit,
      isDaily: this.isDailyRun,
    });
    const leaguePoints = Math.round(
      55 + this.activeMountain.difficulty * 22 + (this.isDailyRun ? 45 : 0) + (report.falls === 0 ? 25 : 0)
    );
    const seasonXp = Math.round(
      40 + this.activeMountain.difficulty * 15 + (this.isDailyRun ? 35 : 0)
    );

    this.save.coins += coinsEarned;
    this.save.league = addLeaguePoints(this.save.league, leaguePoints, this.save.playerName);
    this.save.season.xp += seasonXp;

    this.save.stats.totalSummits += 1;
    this.save.stats.totalJumps += report.jumps;
    this.save.stats.totalAltitudeM +=
      this.activeMountain.summitElevationM - this.activeMountain.baseElevationM;

    // Update streak & daily climb
    this.save.streak = recordDailyClimbForStreak(this.save.streak, this.todayKey);
    if (this.isDailyRun && this.save.dailyClimb) {
      this.save.dailyClimb.completed = true;
      this.save.dailyClimb.attempts += 1;
      this.save.dailyClimb.bestAltitudePct = 100;
      if (
        this.save.dailyClimb.bestTimeSec === null ||
        report.timeSec < this.save.dailyClimb.bestTimeSec
      ) {
        this.save.dailyClimb.bestTimeSec = Number(report.timeSec.toFixed(2));
      }
      this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
        kind: 'daily_climb',
        delta: 1,
      });
    }

    this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
      kind: 'summits',
      delta: 1,
    });
    this.save.dailyMissions = updateMissionProgress(this.save.dailyMissions, {
      kind: 'altitude_total',
      delta: this.activeMountain.summitElevationM - this.activeMountain.baseElevationM,
    });

    // Build & store personal best ghost + shareable ghost code
    const ghostRun = this.engine.buildGhostRun(
      this.save.playerName,
      getClimberVisualStyle(this.save).outfitPrimary
    );
    const ghostCode = encodeGhostCode(ghostRun);
    const existingPbIdx = this.save.ghosts.findIndex(
      (g) => g.mountainId === this.activeMountain.id && !g.isFriend
    );
    if (existingPbIdx >= 0) {
      if (ghostRun.timeSec < this.save.ghosts[existingPbIdx].timeSec) {
        this.save.ghosts[existingPbIdx] = ghostRun;
      }
    } else {
      this.save.ghosts.push(ghostRun);
    }

    const enrichedReport: SummitReport = {
      ...report,
      coinsEarned,
      leaguePointsEarned: leaguePoints,
      seasonXpEarned: seasonXp,
      ghostCode,
    };
    this.lastSummitReport = enrichedReport;
    this.doubleCoinsClaimedForRun = false;

    const flagColors = getFlagColorsForMountain(this.save, this.activeMountain);
    this.lastSummitPostcardUrl = generateSummitPostcardDataUrl(
      this.activeMountain,
      enrichedReport,
      flagColors
    );

    const canDoubleAd = canShowRewardedAd(this.save, this.todayKey);
    const hasNext = Boolean(getNextMountain(this.activeMountain.id));
    const panorama = getSummitPanorama(this.activeMountain.id);
    const vistaSubtitle = this.lang === 'es' ? panorama.vistaTitleEs : panorama.vistaTitleEn;
    const presentSummitOverlay = () => {
      this.summitPanoramaActive = true;
      this.summitPanoramaElapsedSec = 0;
      this.hud.setHudVisible(false);
      this.hud.showSummitOverlay(
        enrichedReport,
        this.lastSummitPostcardUrl,
        canDoubleAd,
        hasNext,
        this.lang,
        vistaSubtitle
      );
    };

    // Short lightweight summit celebration ONLY the first time this peak is summited
    const startedFirstSummit = this.cinematics.triggerFirstSummitIfFirst(
      this.activeMountain,
      this.save,
      this.lang,
      flagColors,
      presentSummitOverlay
    );
    persistSave(this.save);
    this.refreshShell();

    if (startedFirstSummit) {
      const summitHold = this.activeMountain.holds[this.activeMountain.holds.length - 1];
      if (summitHold) {
        this.effects.spawn('confetti', summitHold.x, summitHold.y + 18, { count: 44 });
        this.effects.spawn('spark', summitHold.x, summitHold.y + 10, {
          color: '#fde047',
          count: 18,
        });
      }
    } else {
      presentSummitOverlay();
    }
  }

  private showFirstSectionBanner(): void {
    const firstSection = this.activeMountain.sections[0];
    if (firstSection) {
      this.hud.showSectionBanner(
        this.isDailyRun
          ? `${this.dailyBuild.modifierLabel} · ${firstSection.name}`
          : firstSection.name,
        firstSection.elevationStartM
      );
    }
  }

  private dismissTitleAndPlay(): void {
    this.sound.unlock();
    this.titleActive = false;
    this.summitPanoramaActive = false;
    this.shell.hideTitle();
    this.shell.closeSheet();
    this.hud.setHudVisible(true);
    this.effects.clear();
    this.input.reset();
    this.cinematics.cancel();
    this.engine.retryFromStart();
    this.engine.paused = false;

    const startedIntro = this.cinematics.triggerMountainIntroIfFirst(
      this.activeMountain,
      this.save,
      this.lang,
      () => this.showFirstSectionBanner()
    );
    if (startedIntro) {
      persistSave(this.save);
    } else {
      this.showFirstSectionBanner();
    }
  }

  private startClimb(mountainId: string, isDaily: boolean): void {
    this.sound.unlock();
    this.sound.play('ui_click');

    if (isDaily) {
      this.activeMountain = this.dailyBuild.mountain;
      this.isDailyRun = true;
    } else {
      const found = getMountainById(mountainId);
      if (!found) return;
      this.activeMountain = found;
      this.isDailyRun = false;
    }

    this.titleActive = false;
    this.summitPanoramaActive = false;
    this.shell.hideTitle();
    this.shell.closeSheet();
    this.hud.hideOverlays();
    this.hud.setHudVisible(true);
    this.effects.clear();
    this.input.reset();
    this.cinematics.cancel();

    this.engine = this.createEngine(this.activeMountain, this.isDailyRun);
    this.input.setEngine(this.engine);
    this.lastFallReport = null;
    this.lastSummitReport = null;

    const startedIntro = this.cinematics.triggerMountainIntroIfFirst(
      this.activeMountain,
      this.save,
      this.lang,
      () => this.showFirstSectionBanner()
    );
    if (startedIntro) {
      persistSave(this.save);
    } else {
      this.showFirstSectionBanner();
    }
    this.refreshShell();
  }

  private retryStart(): void {
    this.sound.unlock();
    this.sound.play('ui_click');
    this.summitPanoramaActive = false;
    this.hud.hideOverlays();
    this.hud.setHudVisible(true);
    this.effects.clear();
    this.input.reset();
    this.cinematics.cancel();
    this.engine.retryFromStart();
    this.engine.paused = false;
  }

  private retryCheckpoint(): void {
    this.sound.unlock();
    this.sound.play('rope_catch');
    this.summitPanoramaActive = false;
    this.hud.hideOverlays();
    this.hud.setHudVisible(true);
    this.effects.clear();
    this.input.reset();
    this.cinematics.cancel();
    const ok = this.engine.respawnAtCheckpoint();
    if (!ok) {
      this.engine.retryFromStart();
    }
    this.engine.paused = false;
  }

  private async handleRewardedRescue(): Promise<void> {
    if (!canShowRewardedAd(this.save, this.todayKey)) return;
    this.engine.paused = true;
    const label =
      this.lang === 'es' ? 'Rescate en cuerda (Anuncio opcional)' : 'Rope Rescue (Optional Ad)';
    this.hud.showSimulatedAdOverlay(label, 3, this.lang);

    const res = await this.adProvider.showRewardedAd('checkpoint_rescue', (rem) => {
      if (rem > 0) this.hud.showSimulatedAdOverlay(label, rem, this.lang);
    });
    this.hud.hideSimulatedAdOverlay();

    if (res.completed) {
      recordRewardedAdWatched(this.save, this.todayKey);
      persistSave(this.save);
      this.hud.hideOverlays();
      this.engine.rewardedRescue();
      this.engine.paused = false;
      this.hud.showToast(
        this.lang === 'es' ? '¡Rescate completado! A por la cima' : 'Rescued! Keep climbing!',
        'gold'
      );
    }
  }

  private async handleRewardedDoubleCoins(): Promise<void> {
    if (this.doubleCoinsClaimedForRun || !this.lastSummitReport) return;
    if (!canShowRewardedAd(this.save, this.todayKey)) return;

    const label =
      this.lang === 'es' ? '+50% Monedas extra (Anuncio opcional)' : '+50% Bonus Coins (Optional Ad)';
    this.hud.showSimulatedAdOverlay(label, 3, this.lang);

    const res = await this.adProvider.showRewardedAd('post_run_coins', (rem) => {
      if (rem > 0) this.hud.showSimulatedAdOverlay(label, rem, this.lang);
    });
    this.hud.hideSimulatedAdOverlay();

    if (res.completed) {
      const bonus = Math.max(15, Math.round(this.lastSummitReport.coinsEarned * 0.5));
      this.save.coins += bonus;
      recordRewardedAdWatched(this.save, this.todayKey);
      this.doubleCoinsClaimedForRun = true;
      persistSave(this.save);
      this.refreshShell();
      this.hud.markDoubleCoinsClaimed(this.lang);
      this.sound.play('coin');
      this.hud.showToast(`+${bonus} ${t(this.lang, 'shop.coins')}`, 'gold');
    }
  }

  private goToNextMountain(): void {
    const next = getNextMountain(this.activeMountain.id);
    if (next) {
      this.startClimb(next.id, false);
    } else {
      this.openMenu('peaks');
    }
  }

  private pauseGame(): void {
    this.sound.play('ui_click');
    this.engine.paused = true;
    this.hud.showPauseOverlay(
      this.activeMountain.name,
      this.lang,
      Boolean(this.engine.climber.lastCheckpointHoldId)
    );
  }

  private resumeGame(): void {
    this.sound.play('ui_click');
    this.hud.hideOverlays();
    this.engine.paused = false;
  }

  private openMenu(tab?: string): void {
    this.sound.play('ui_click');
    this.summitPanoramaActive = false;
    this.hud.hideOverlays();
    this.engine.paused = true;
    this.refreshShell();
    if (tab) {
      this.shell.openTab(tab);
    } else {
      this.titleActive = true;
      this.hud.setHudVisible(false);
      this.shell.showTitle();
    }
  }

  private async shareFallCard(): Promise<void> {
    if (!this.lastFallReport || !this.lastFallCardUrl) return;
    const text =
      this.lang === 'es'
        ? `Caí a ${formatMeters(this.lastFallReport.altitudeM, 'es')} en ${this.lastFallReport.mountainName} (${this.lastFallReport.progressPct}%) jugando a CIMAS.`
        : `Fell at ${formatMeters(this.lastFallReport.altitudeM, 'en')} on ${this.lastFallReport.mountainName} (${this.lastFallReport.progressPct}%) in CIMAS.`;
    const result = await shareImageOrDownload(
      this.lastFallCardUrl,
      `cimas-caida-${this.lastFallReport.mountainId}.png`,
      `CIMAS · ${this.lastFallReport.mountainName}`,
      text
    );
    this.hud.showToast(
      result === 'shared'
        ? t(this.lang, 'share.shared')
        : t(this.lang, 'share.downloaded'),
      'info'
    );
  }

  private async shareSummitPostcard(): Promise<void> {
    if (!this.lastSummitReport || !this.lastSummitPostcardUrl) return;
    const text =
      this.lang === 'es'
        ? `¡Cumbre en ${this.lastSummitReport.mountainName} (${formatMeters(this.lastSummitReport.summitElevationM, 'es')}) en ${formatTime(this.lastSummitReport.timeSec)}! Postal de CIMAS.`
        : `Summited ${this.lastSummitReport.mountainName} (${formatMeters(this.lastSummitReport.summitElevationM, 'en')}) in ${formatTime(this.lastSummitReport.timeSec)}! CIMAS Postcard.`;
    const result = await shareImageOrDownload(
      this.lastSummitPostcardUrl,
      `cimas-postal-${this.lastSummitReport.mountainId}.png`,
      `CIMAS · ${this.lastSummitReport.mountainName}`,
      text
    );
    this.hud.showToast(
      result === 'shared'
        ? t(this.lang, 'share.shared')
        : t(this.lang, 'share.downloaded'),
      'gold'
    );
  }

  private async copyLastGhostCode(): Promise<void> {
    if (!this.lastSummitReport?.ghostCode) return;
    const ok = await copyTextToClipboard(this.lastSummitReport.ghostCode);
    this.hud.showToast(
      ok ? t(this.lang, 'share.ghostCopied') : t(this.lang, 'share.copyFailed'),
      ok ? 'gold' : 'warn'
    );
  }

  private handleClaimMission(id: string): void {
    const res = claimMissionReward(this.save, id);
    if (res.ok) {
      this.sound.play('coin');
      this.sound.haptic('success');
      persistSave(this.save);
      this.refreshShell();
      this.hud.showToast(`+${res.coins} · +${res.xp} XP`, 'gold');
    }
  }

  private handleClaimSeason(level: number): void {
    const res = claimSeasonNode(this.save, level);
    if (res.ok) {
      this.sound.play('coin');
      this.sound.haptic('success');
      persistSave(this.save);
      this.refreshShell();
      this.hud.showToast(res.rewardLabel ?? 'OK', 'gold');
    }
  }

  private handleBuyCosmetic(id: string): void {
    const res = purchaseCosmetic(this.save, id);
    if (res.ok) {
      equipCosmetic(this.save, id);
      this.sound.play('coin');
      this.sound.haptic('success');
      persistSave(this.save);
      this.refreshShell();
      this.hud.showToast(
        this.lang === 'es' ? 'Cosmético adquirido y equipado' : 'Cosmetic unlocked & equipped',
        'gold'
      );
    } else if (res.reason) {
      this.hud.showToast(res.reason, 'warn');
    }
  }

  private handleEquipCosmetic(id: string): void {
    if (equipCosmetic(this.save, id)) {
      this.sound.play('ui_click');
      persistSave(this.save);
      this.refreshShell();
    }
  }

  private async handleBuyRemoveAds(): Promise<void> {
    const res = await this.storeProvider.purchase('remove_ads_once');
    if (res.success) {
      this.save.adFreePurchased = true;
      this.sound.play('summit');
      persistSave(this.save);
      this.refreshShell();
      this.hud.showToast(
        this.lang === 'es'
          ? 'Sin Anuncios activado (compra simulada)'
          : 'Ad-Free unlocked (simulated purchase)',
        'gold'
      );
    }
  }

  private handleImportGhost(code: string): void {
    const decoded = decodeGhostCode(code);
    if (!decoded) {
      this.hud.showToast(
        this.lang === 'es' ? 'Código de fantasma no válido' : 'Invalid ghost code',
        'warn'
      );
      return;
    }
    this.save.ghosts = [
      decoded,
      ...this.save.ghosts.filter((g) => g.id !== decoded.id),
    ].slice(0, 24);
    persistSave(this.save);
    if (decoded.mountainId === this.activeMountain.id) {
      this.engine.setGhosts(this.getGhostsForMountain(this.activeMountain));
    }
    this.refreshShell();
    this.sound.play('collectible');
    this.hud.showToast(
      this.lang === 'es'
        ? `Fantasma de ${decoded.playerName} añadido`
        : `${decoded.playerName}'s ghost added`,
      'gold'
    );
  }

  private toggleSound(): void {
    this.save.soundEnabled = !this.save.soundEnabled;
    this.sound.setEnabled(this.save.soundEnabled, this.save.hapticsEnabled);
    persistSave(this.save);
    this.refreshShell();
  }

  private toggleHaptics(): void {
    this.save.hapticsEnabled = !this.save.hapticsEnabled;
    this.sound.setEnabled(this.save.soundEnabled, this.save.hapticsEnabled);
    if (this.save.hapticsEnabled) this.sound.haptic('light');
    persistSave(this.save);
    this.refreshShell();
  }

  private setLang(lang: Lang): void {
    this.save.language = lang;
    document.documentElement.lang = lang;
    persistSave(this.save);
    this.refreshShell();
  }

  private setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 20) || 'Alpinista';
    this.save.playerName = clean;
    for (const entry of this.save.league.entries) {
      if (entry.isPlayer) entry.name = clean;
    }
    persistSave(this.save);
    this.refreshShell();
  }

  private async handleToggleNotifications(): Promise<void> {
    if (this.save.notifications.enabled) {
      this.save.notifications.enabled = false;
      persistSave(this.save);
      this.refreshShell();
      return;
    }
    this.save.notifications = await requestSparseNotificationOptIn(this.save.notifications);
    persistSave(this.save);
    this.refreshShell();
    this.hud.showToast(
      this.save.notifications.enabled
        ? this.lang === 'es'
          ? 'Avisos escasos activados'
          : 'Sparse reminders enabled'
        : this.lang === 'es'
          ? 'Notificaciones no autorizadas por el navegador'
          : 'Notifications not granted by browser',
      this.save.notifications.enabled ? 'gold' : 'warn'
    );
  }

  private handleUpdateNotificationPref(
    key: 'dailyClimbReminder' | 'streakProtectionAlert' | 'weeklyLeagueSummary',
    val: boolean
  ): void {
    this.save.notifications[key] = val;
    persistSave(this.save);
    this.refreshShell();
  }

  private async handleExportSave(): Promise<void> {
    const raw = exportSaveJson(this.save);
    const copied = await copyTextToClipboard(raw);
    this.hud.showToast(
      copied
        ? this.lang === 'es'
          ? 'Partida copiada al portapapeles'
          : 'Save JSON copied to clipboard'
        : this.lang === 'es'
          ? 'No se pudo copiar la partida'
          : 'Could not copy save data',
      copied ? 'gold' : 'warn'
    );
  }

  private buildPostcardPreviewForCollection(mountainId: string): string | null {
    const mountain = getMountainById(mountainId);
    const record = this.save.records[mountainId];
    if (!mountain || !record?.summited) return null;
    const dummyReport: SummitReport = {
      mountainId: mountain.id,
      mountainName: mountain.name,
      summitElevationM: mountain.summitElevationM,
      timeSec: record.bestTimeSec ?? mountain.estimatedTimeSec,
      isNewRecord: false,
      previousBestSec: record.bestTimeSec,
      falls: 0,
      jumps: mountain.holds.length,
      perfectGrabs: Math.max(4, Math.floor(mountain.holds.length * 0.45)),
      nearMisses: 1,
      collectiblesFound: record.collectiblesFound,
      faunaSpotted: record.faunaSpotted,
      coinsEarned: mountain.summitReward.coins,
      leaguePointsEarned: 100,
      seasonXpEarned: 80,
      isDaily: false,
      dateIso: record.lastPlayedIso,
      ghostCode: '',
    };
    return generateSummitPostcardDataUrl(
      mountain,
      dummyReport,
      mountain.summitReward.flagColors
    );
  }

  private refreshShell(): void {
    const dailyPlayerEntry =
      this.save.dailyClimb?.completed && this.save.dailyClimb.bestTimeSec !== null
        ? {
            name: this.save.playerName,
            timeSec: this.save.dailyClimb.bestTimeSec,
            falls: 0,
          }
        : undefined;

    const vm: ShellViewModel = {
      save: this.save,
      mountains: ALL_MOUNTAINS,
      activeMountainId: this.activeMountain.id,
      dailyMountainId: this.dailyBuild.mountain.id,
      dailyDateKey: this.todayKey,
      dailyLeaderboard: getDailyLeaderboard(
        this.todayKey,
        this.dailyBuild.mountain,
        dailyPlayerEntry
      ),
      seasonNodes: getSeasonNodes(this.save.season),
      cosmetics: COSMETIC_CATALOG,
      storeProducts: this.storeProvider.getProducts(),
      isStoreSimulated: this.storeProvider.isSimulated,
      getPostcardDataUrl: (mId) => this.buildPostcardPreviewForCollection(mId),
    };
    this.shell.update(vm);
  }

  private mapOnboardingCue(): RenderOnboardingCue {
    if (this.titleActive || this.shell.isSheetOpen()) return 'none';
    const cue = computeOnboardingCue(
      this.engine.climber,
      this.activeMountain.holds,
      this.save.onboardingComplete,
      this.engine.elapsedSec
    );
    if (cue.mode === 'drag_hint') {
      return {
        kind: 'drag',
        x: cue.fromX,
        y: cue.fromY,
        targetX: cue.toX,
        targetY: cue.toY,
      };
    }
    if (cue.mode === 'tap_hint') {
      return {
        kind: 'tap',
        x: cue.toX,
        y: cue.toY,
        targetX: cue.toX,
        targetY: cue.toY,
      };
    }
    if (cue.mode === 'stamina_hint') {
      return {
        kind: 'stamina',
        x: cue.fromX,
        y: cue.fromY,
        targetX: cue.toX,
        targetY: cue.toY,
      };
    }
    return 'none';
  }

  private loop(nowMs: number): void {
    const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    const effectiveDt = this.effects.update(rawDt);

    if (!this.engine.paused && !this.titleActive && !this.shell.isSheetOpen()) {
      this.cinematics.update(rawDt);
    }

    if (this.summitPanoramaActive && !this.shell.isSheetOpen()) {
      this.summitPanoramaElapsedSec += rawDt;
    }

    const introBlockingSim = this.cinematics.getActiveKind() === 'mountain_intro';

    // Freeze live simulation while on Title Screen, Menu Sheets, or First-Time Intro sweep
    if (!this.engine.paused && !this.titleActive && !this.shell.isSheetOpen() && !introBlockingSim) {
      this.engine.step(effectiveDt);
    }

    // Update altitude-reactive ambient audio smoothly
    const progressRatio = this.engine.getProgressPct() / 100;
    this.sound.updateAmbient(
      this.activeMountain.ambientAudioProfile,
      progressRatio,
      !this.engine.paused && !this.titleActive && !this.shell.isSheetOpen()
    );

    const metrics = this.renderer.getCanvasMetrics();
    const bottomCameraY =
      this.engine.cameraY - metrics.viewHeight * 0.34 + this.cinematics.getCameraOffsetY();
    const nextGoal = this.engine.getNextGoalInfo();
    const record = this.save.records[this.activeMountain.id];
    const pbY =
      record && record.bestProgressPct > 5 && record.bestProgressPct < 100
        ? (record.bestProgressPct / 100) * this.activeMountain.summitY
        : null;
    const cinematicState = this.cinematics.getRenderState();

    this.renderer.render({
      mountain: this.activeMountain,
      climber: this.engine.climber,
      aim: this.engine.aim,
      holdStates: this.engine.holdStates,
      hazards: this.engine.hazards,
      activeGhosts: this.titleActive || introBlockingSim ? [] : this.engine.activeGhosts,
      cameraY: bottomCameraY,
      elapsedSec:
        this.titleActive || this.cinematics.isActive()
          ? nowMs / 1000
          : this.engine.elapsedSec,
      activeWindX: this.engine.activeWindX,
      activeThermalY: this.engine.activeThermalY,
      activeFogAlpha: this.engine.activeFogAlpha,
      activeSunGlare: this.engine.activeSunGlare,
      activeTremorIntensity: this.engine.activeTremorIntensity,
      activeSquallIntensity: this.engine.activeSquallIntensity,
      onboardingCue: this.mapOnboardingCue(),
      nextGoal: {
        label: nextGoal.label,
        y: nextGoal.targetY,
      },
      personalBestY: pbY,
      climberStyle: getClimberVisualStyle(this.save),
      flagColors: getFlagColorsForMountain(this.save, this.activeMountain),
      lastLaunchedHoldId: this.engine.getLastLaunchedHoldId(),
      trajectoryPoints: this.engine.aim.valid ? this.engine.getTrajectoryPreview(13) : undefined,
      isTitlePreview: this.titleActive || introBlockingSim,
      cinematic: cinematicState,
      summitPanorama: this.summitPanoramaActive
        ? {
            elapsedSec: this.summitPanoramaElapsedSec,
            lang: this.lang,
            flagColors: getFlagColorsForMountain(this.save, this.activeMountain),
          }
        : null,
    });

    if (!this.titleActive && !this.shell.isSheetOpen() && !this.summitPanoramaActive) {
      const section = this.engine.getCurrentSection();
      this.hud.updateLiveHud({
        altitudeM: this.engine.getAltitudeM(),
        summitElevationM: this.activeMountain.summitElevationM,
        progressPct: this.engine.getProgressPct(),
        sectionName: section?.name ?? this.activeMountain.name,
        nextGoalLabel: nextGoal.label,
        nextGoalDistM: nextGoal.distanceM,
        combo: this.engine.climber.combo,
        elapsedSec: this.engine.elapsedSec,
        isDaily: this.isDailyRun,
        soundEnabled: this.save.soundEnabled,
        lang: this.lang,
      });
    }

    this.rafId = requestAnimationFrame((tMs) => this.loop(tMs));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CimasApp();
});
