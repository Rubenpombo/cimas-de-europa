export type SfxName =
  | 'aim_tick'
  | 'jump'
  | 'grab_perfect'
  | 'grab_good'
  | 'grab_nearmiss'
  | 'grab_ice'
  | 'grab_iron'
  | 'crack_clip'
  | 'ledge_rest'
  | 'loose_crack'
  | 'loose_break'
  | 'whiff'
  | 'fall'
  | 'rope_catch'
  | 'rockfall_warn'
  | 'tremor'
  | 'collectible'
  | 'fauna'
  | 'summit'
  | 'ui_click'
  | 'coin'
  | 'wall_kick';

export type HapticKind = 'tick' | 'light' | 'medium' | 'heavy' | 'success' | 'warn';

export type AmbientProfile =
  | 'volcanic'
  | 'alpine_wind'
  | 'mediterranean'
  | 'atlantic_storm'
  | 'dolomite_echo'
  | 'high_glacier';

interface AmbientProfileConfig {
  baseFreq: number;
  summitFreq: number;
  q: number;
  baseGain: number;
  summitGain: number;
  lfoRate: number;
  lfoDepth: number;
  subFreq: number;
  subGain: number;
  shimmerFreq: number;
  shimmerGain: number;
  usePinkNoise: boolean;
}

interface AmbientGraph {
  noiseSource: AudioBufferSourceNode;
  bandpass: BiquadFilterNode;
  subFilter: BiquadFilterNode;
  subGain: GainNode;
  shimmerFilter: BiquadFilterNode;
  shimmerGain: GainNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  busGain: GainNode;
  profile: AmbientProfile;
}

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  tick: 8,
  light: 14,
  medium: 26,
  heavy: [30, 20, 45],
  success: [15, 30, 25, 30, 40],
  warn: [20, 40, 20],
};

const AMBIENT_CONFIGS: Record<AmbientProfile, AmbientProfileConfig> = {
  volcanic: {
    baseFreq: 280,
    summitFreq: 680,
    q: 1.4,
    baseGain: 0.048,
    summitGain: 0.088,
    lfoRate: 0.14,
    lfoDepth: 85,
    subFreq: 72,
    subGain: 0.055,
    shimmerFreq: 1800,
    shimmerGain: 0.004,
    usePinkNoise: true,
  },
  alpine_wind: {
    baseFreq: 420,
    summitFreq: 1180,
    q: 2.3,
    baseGain: 0.042,
    summitGain: 0.095,
    lfoRate: 0.22,
    lfoDepth: 190,
    subFreq: 110,
    subGain: 0.014,
    shimmerFreq: 2400,
    shimmerGain: 0.012,
    usePinkNoise: true,
  },
  mediterranean: {
    baseFreq: 350,
    summitFreq: 780,
    q: 1.15,
    baseGain: 0.036,
    summitGain: 0.072,
    lfoRate: 0.16,
    lfoDepth: 110,
    subFreq: 100,
    subGain: 0.01,
    shimmerFreq: 2100,
    shimmerGain: 0.008,
    usePinkNoise: true,
  },
  atlantic_storm: {
    baseFreq: 310,
    summitFreq: 980,
    q: 1.6,
    baseGain: 0.062,
    summitGain: 0.112,
    lfoRate: 0.34,
    lfoDepth: 260,
    subFreq: 90,
    subGain: 0.038,
    shimmerFreq: 3200,
    shimmerGain: 0.022,
    usePinkNoise: false,
  },
  dolomite_echo: {
    baseFreq: 480,
    summitFreq: 1280,
    q: 3.1,
    baseGain: 0.038,
    summitGain: 0.082,
    lfoRate: 0.19,
    lfoDepth: 210,
    subFreq: 135,
    subGain: 0.012,
    shimmerFreq: 1650,
    shimmerGain: 0.018,
    usePinkNoise: true,
  },
  high_glacier: {
    baseFreq: 620,
    summitFreq: 1680,
    q: 2.8,
    baseGain: 0.044,
    summitGain: 0.096,
    lfoRate: 0.27,
    lfoDepth: 280,
    subFreq: 105,
    subGain: 0.016,
    shimmerFreq: 3800,
    shimmerGain: 0.024,
    usePinkNoise: false,
  },
};

const PENTATONIC_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16, 19];

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function semitoneRatio(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

function getAudioContextConstructor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  private soundEnabled = true;
  private hapticsEnabled = true;

  private ambient: AmbientGraph | null = null;
  private ambientActive = false;
  private ambientProfile: AmbientProfile = 'alpine_wind';
  private ambientAltitude = 0;
  private fadingAmbientCleanups = new Set<() => void>();

  private lastAimTickTime = -1;

  public unlock(): void {
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return;

    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();

        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.16;

        const masterGain = this.ctx.createGain();
        masterGain.gain.value = this.soundEnabled ? 0.85 : 0.0001;

        masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);

        this.masterGain = masterGain;
        this.compressor = compressor;

        this.whiteNoiseBuffer = this.createNoiseBuffer(this.ctx, 2.5, false);
        this.pinkNoiseBuffer = this.createNoiseBuffer(this.ctx, 3.0, true);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Ignore autoplay rejections until next user gesture
        });
      }

      // iOS Safari silent-buffer nudge to unlock Web Audio cleanly on first tap
      const silentBuffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const silentSource = this.ctx.createBufferSource();
      silentSource.buffer = silentBuffer;
      silentSource.connect(this.ctx.destination);
      silentSource.start(0);
      silentSource.onended = () => {
        try {
          silentSource.disconnect();
        } catch {
          // Already disconnected
        }
      };

      if (this.soundEnabled && this.ambientActive && !this.ambient) {
        this.startAmbientGraph(this.ambientProfile, this.ambientAltitude);
      }
    } catch {
      // Gracefully tolerate restricted or headless environments
    }
  }

  public setEnabled(soundEnabled: boolean, hapticsEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.hapticsEnabled = hapticsEnabled;

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(soundEnabled ? 0.85 : 0.0001, now, 0.03);
      } catch {
        // Ignore scheduling errors
      }
    }

    if (!soundEnabled) {
      this.stopAmbientGraph(true);
    } else if (this.ambientActive && this.ctx && this.ctx.state !== 'closed') {
      this.startAmbientGraph(this.ambientProfile, this.ambientAltitude);
    }
  }

  public haptic(kind: HapticKind): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate !== 'function') return;

    try {
      navigator.vibrate(HAPTIC_PATTERNS[kind]);
    } catch {
      // Ignore platforms that disallow vibrate without gesture
    }
  }

  public updateAmbient(
    profile: AmbientProfile,
    altitudeRatio: number,
    active: boolean,
  ): void {
    const clampedAlt = clamp(altitudeRatio, 0, 1);
    this.ambientProfile = profile;
    this.ambientAltitude = clampedAlt;
    this.ambientActive = active;

    if (!active || !this.soundEnabled) {
      this.stopAmbientGraph(false);
      return;
    }

    if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') {
      return;
    }

    if (!this.ambient || this.ambient.profile !== profile) {
      this.stopAmbientGraph(false);
      this.startAmbientGraph(profile, clampedAlt);
      return;
    }

    this.applyAmbientParameters(this.ambient, profile, clampedAlt, 0.35);
  }

  public play(sfx: SfxName, intensity = 1): void {
    if (!this.soundEnabled) return;
    if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') {
      this.unlock();
    }
    if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore if not triggered by user gesture
      });
    }

    const ctx = this.ctx;
    const out = this.masterGain;
    const now = ctx.currentTime;
    const safeIntensity = clamp(intensity, 0.2, 3.0);

    try {
      switch (sfx) {
        case 'aim_tick':
          this.playAimTick(ctx, out, now, safeIntensity);
          break;
        case 'jump':
          this.playJump(ctx, out, now, safeIntensity);
          break;
        case 'grab_perfect':
          this.playGrabPerfect(ctx, out, now, safeIntensity);
          break;
        case 'grab_good':
          this.playGrabGood(ctx, out, now, safeIntensity);
          break;
        case 'grab_nearmiss':
          this.playGrabNearMiss(ctx, out, now, safeIntensity);
          break;
        case 'grab_ice':
          this.playGrabIce(ctx, out, now, safeIntensity);
          break;
        case 'grab_iron':
          this.playGrabIron(ctx, out, now, safeIntensity);
          break;
        case 'crack_clip':
          this.playCrackClip(ctx, out, now, safeIntensity);
          break;
        case 'ledge_rest':
          this.playLedgeRest(ctx, out, now, safeIntensity);
          break;
        case 'loose_crack':
          this.playLooseCrack(ctx, out, now, safeIntensity);
          break;
        case 'loose_break':
          this.playLooseBreak(ctx, out, now, safeIntensity);
          break;
        case 'whiff':
          this.playWhiff(ctx, out, now, safeIntensity);
          break;
        case 'fall':
          this.playFall(ctx, out, now, safeIntensity);
          break;
        case 'rope_catch':
          this.playRopeCatch(ctx, out, now, safeIntensity);
          break;
        case 'rockfall_warn':
          this.playRockfallWarn(ctx, out, now, safeIntensity);
          break;
        case 'tremor':
          this.playTremor(ctx, out, now, safeIntensity);
          break;
        case 'collectible':
          this.playCollectible(ctx, out, now, safeIntensity);
          break;
        case 'fauna':
          this.playFauna(ctx, out, now, safeIntensity);
          break;
        case 'summit':
          this.playSummit(ctx, out, now, safeIntensity);
          break;
        case 'ui_click':
          this.playUiClick(ctx, out, now, safeIntensity);
          break;
        case 'coin':
          this.playCoin(ctx, out, now, safeIntensity);
          break;
        case 'wall_kick':
          this.playWallKick(ctx, out, now, safeIntensity);
          break;
        default: {
          const _exhaustive: never = sfx;
          void _exhaustive;
        }
      }
    } catch {
      // Never let an audio synthesis quirk interrupt gameplay
    }
  }

  public dispose(): void {
    this.stopAmbientGraph(true);
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.whiteNoiseBuffer = null;
    this.pinkNoiseBuffer = null;
  }

  // ---------------------------------------------------------------------------
  // Ambient Engine
  // ---------------------------------------------------------------------------

  private startAmbientGraph(profile: AmbientProfile, altitudeRatio: number): void {
    if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') return;
    const cfg = AMBIENT_CONFIGS[profile];
    const buffer = cfg.usePinkNoise ? this.pinkNoiseBuffer : this.whiteNoiseBuffer;
    if (!buffer) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(lerp(cfg.baseFreq, cfg.summitFreq, altitudeRatio), now);
    bandpass.Q.setValueAtTime(cfg.q, now);

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(cfg.subFreq, now);
    subFilter.Q.setValueAtTime(0.8, now);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(cfg.subGain, now);

    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.setValueAtTime(cfg.shimmerFreq, now);
    shimmerFilter.Q.setValueAtTime(3.2, now);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(cfg.shimmerGain * (0.4 + 0.6 * altitudeRatio), now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(cfg.lfoRate, now);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(cfg.lfoDepth * (0.65 + 0.35 * altitudeRatio), now);

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.0001, now);

    noiseSource.connect(bandpass);
    bandpass.connect(busGain);

    noiseSource.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(busGain);

    noiseSource.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(busGain);

    lfo.connect(lfoGain);
    lfoGain.connect(bandpass.frequency);

    busGain.connect(this.masterGain);

    noiseSource.start(now);
    lfo.start(now);

    this.ambient = {
      noiseSource,
      bandpass,
      subFilter,
      subGain,
      shimmerFilter,
      shimmerGain,
      lfo,
      lfoGain,
      busGain,
      profile,
    };

    this.applyAmbientParameters(this.ambient, profile, altitudeRatio, 0.55);
  }

  private applyAmbientParameters(
    graph: AmbientGraph,
    profile: AmbientProfile,
    altitudeRatio: number,
    timeConstant: number,
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const cfg = AMBIENT_CONFIGS[profile];
    const targetFreq = lerp(cfg.baseFreq, cfg.summitFreq, altitudeRatio);
    const targetGain = lerp(cfg.baseGain, cfg.summitGain, altitudeRatio);

    graph.bandpass.frequency.setTargetAtTime(targetFreq, now, timeConstant);
    graph.bandpass.Q.setTargetAtTime(cfg.q * lerp(0.9, 1.25, altitudeRatio), now, timeConstant);
    graph.lfo.frequency.setTargetAtTime(cfg.lfoRate * lerp(0.85, 1.3, altitudeRatio), now, timeConstant);
    graph.lfoGain.gain.setTargetAtTime(cfg.lfoDepth * lerp(0.55, 1.15, altitudeRatio), now, timeConstant);
    graph.subGain.gain.setTargetAtTime(cfg.subGain * lerp(1.15, 0.7, altitudeRatio), now, timeConstant);
    graph.shimmerGain.gain.setTargetAtTime(cfg.shimmerGain * lerp(0.25, 1.2, altitudeRatio), now, timeConstant);
    graph.busGain.gain.setTargetAtTime(targetGain, now, timeConstant);
  }

  private stopAmbientGraph(immediate: boolean): void {
    if (immediate) {
      for (const cleanup of Array.from(this.fadingAmbientCleanups)) {
        cleanup();
      }
      this.fadingAmbientCleanups.clear();
    }

    const graph = this.ambient;
    if (!graph) return;
    this.ambient = null;

    let tornDown = false;
    const tearDown = () => {
      if (tornDown) return;
      tornDown = true;
      try {
        graph.noiseSource.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        graph.lfo.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        graph.noiseSource.disconnect();
        graph.bandpass.disconnect();
        graph.subFilter.disconnect();
        graph.subGain.disconnect();
        graph.shimmerFilter.disconnect();
        graph.shimmerGain.disconnect();
        graph.lfo.disconnect();
        graph.lfoGain.disconnect();
        graph.busGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };

    if (immediate || !this.ctx || this.ctx.state === 'closed') {
      tearDown();
      return;
    }

    const now = this.ctx.currentTime;
    try {
      graph.busGain.gain.cancelScheduledValues(now);
      graph.busGain.gain.setTargetAtTime(0.0001, now, 0.08);
    } catch {
      tearDown();
      return;
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const cleanup = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      this.fadingAmbientCleanups.delete(cleanup);
      tearDown();
    };

    this.fadingAmbientCleanups.add(cleanup);
    timer = setTimeout(cleanup, 340);
  }

  // ---------------------------------------------------------------------------
  // Procedural Sound Synthesis
  // ---------------------------------------------------------------------------

  private playAimTick(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    if (this.lastAimTickTime >= 0 && now - this.lastAimTickTime < 0.028) return;
    this.lastAimTickTime = now;

    const tension = clamp(intensity, 0.2, 1.4);
    const freq = 520 + tension * 340;
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: freq,
      endFreq: freq * 0.72,
      startTime: now,
      duration: 0.024,
      attack: 0.002,
      peakGain: 0.065,
    });

    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 2600 + tension * 900,
      endFreq: 1900,
      q: 3.5,
      startTime: now,
      duration: 0.016,
      attack: 0.001,
      peakGain: 0.04,
    });
  }

  private playJump(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const scale = clamp(intensity, 0.5, 1.6);

    // Climbing shoe rubber push-off grit against rock face
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 1850,
      endFreq: 950,
      q: 2.2,
      startTime: now,
      duration: 0.042,
      attack: 0.002,
      peakGain: 0.085 * Math.min(1.2, scale),
    });

    // Upward filtered air whoosh & jacket rustle
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 260,
      endFreq: 1380 * Math.min(1.2, 0.85 + scale * 0.2),
      q: 1.8,
      startTime: now + 0.008,
      duration: 0.16,
      attack: 0.015,
      peakGain: 0.17 * Math.min(1.15, 0.75 + scale * 0.25),
    });

    // Subtle upward spring push
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 118,
      endFreq: 255,
      startTime: now,
      duration: 0.11,
      attack: 0.006,
      peakGain: 0.12,
    });

    // Faint authentic harness quickdraw clink on strong dynamic leaps
    if (scale >= 0.85) {
      this.spawnTone(ctx, out, {
        type: 'sine',
        startFreq: 3420,
        endFreq: 3360,
        startTime: now + 0.025,
        duration: 0.055,
        attack: 0.002,
        peakGain: 0.024,
      });
    }
  }

  private playGrabPerfect(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    // 1. Dry rock thud
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 162,
      endFreq: 56,
      startTime: now,
      duration: 0.085,
      attack: 0.002,
      peakGain: 0.26,
    });
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'lowpass',
      startFreq: 950,
      endFreq: 260,
      q: 0.9,
      startTime: now,
      duration: 0.06,
      attack: 0.002,
      peakGain: 0.18,
    });

    // 2. Short chalk noise puff
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 2900,
      endFreq: 1950,
      q: 1.6,
      startTime: now + 0.008,
      duration: 0.085,
      attack: 0.004,
      peakGain: 0.11,
    });

    // 3. Bright ascending pentatonic harmonic bell (scales smoothly with combo/intensity)
    const step = clamp(Math.round(Math.max(0, intensity - 1) * 5), 0, PENTATONIC_SEMITONES.length - 1);
    const nextStep = Math.min(PENTATONIC_SEMITONES.length - 1, step + 2);
    const baseFreq = 523.25 * semitoneRatio(PENTATONIC_SEMITONES[step]);
    const upperFreq = 523.25 * semitoneRatio(PENTATONIC_SEMITONES[nextStep]);

    this.spawnBell(ctx, out, baseFreq, now + 0.012, 0.34, 0.13);
    this.spawnBell(ctx, out, upperFreq, now + 0.055, 0.42, 0.11);
  }

  private playGrabGood(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const vol = clamp(intensity, 0.6, 1.25);

    // Crisp muted rock slap
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 138,
      endFreq: 58,
      startTime: now,
      duration: 0.075,
      attack: 0.002,
      peakGain: 0.21 * vol,
    });
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 860,
      endFreq: 380,
      q: 1.1,
      startTime: now,
      duration: 0.055,
      attack: 0.002,
      peakGain: 0.17 * vol,
    });

    // Soft chalk brush
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'highpass',
      startFreq: 2400,
      endFreq: 1800,
      q: 0.7,
      startTime: now + 0.01,
      duration: 0.07,
      attack: 0.006,
      peakGain: 0.065 * vol,
    });
  }

  private playGrabNearMiss(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // 1. Dramatic sub-bass swell
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 50,
      endFreq: 84,
      startTime: now,
      duration: 0.18,
      attack: 0.02,
      peakGain: 0.28,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 84,
      endFreq: 48,
      startTime: now + 0.14,
      duration: 0.26,
      attack: 0.01,
      peakGain: 0.22,
    });

    // 2. Crisp high spark snap
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'highpass',
      startFreq: 3600,
      endFreq: 2200,
      q: 1.2,
      startTime: now + 0.006,
      duration: 0.048,
      attack: 0.001,
      peakGain: 0.16,
    });
    this.spawnBell(ctx, out, 2349.32, now + 0.008, 0.18, 0.09);

    // 3. Tense chord resolving cleanly (suspended -> airy resolution)
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 392.0, // G4
      endFreq: 392.0,
      startTime: now + 0.02,
      duration: 0.42,
      attack: 0.015,
      peakGain: 0.085,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 523.25, // C5 (sus4) -> B4 -> D5 resolve
      endFreq: 587.33,
      startTime: now + 0.04,
      duration: 0.44,
      attack: 0.02,
      peakGain: 0.09,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 739.99, // F#5 subtle tension -> G5
      endFreq: 783.99,
      startTime: now + 0.09,
      duration: 0.38,
      attack: 0.025,
      peakGain: 0.075,
    });
  }

  private playGrabIce(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const vol = clamp(intensity, 0.6, 1.3);

    // High-passed crystalline scrape
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'highpass',
      startFreq: 3900,
      endFreq: 5800,
      q: 1.8,
      startTime: now,
      duration: 0.13,
      attack: 0.004,
      peakGain: 0.12 * vol,
    });

    // Shimmering icy partials
    const freqs = [2480, 3310, 4420];
    freqs.forEach((f, idx) => {
      this.spawnTone(ctx, out, {
        type: 'sine',
        startFreq: f,
        endFreq: f * (1 + (idx - 1) * 0.015),
        startTime: now + idx * 0.016,
        duration: 0.22 + idx * 0.05,
        attack: 0.005,
        peakGain: (0.06 - idx * 0.012) * vol,
      });
    });
  }

  private playGrabIron(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    // Metallic FM bell ping for Triglav via ferrata pegs
    const pitchMod = 1 + (clamp(intensity, 0.7, 1.5) - 1) * 0.12;
    const carrierFreq = 920 * pitchMod;
    const modFreq = carrierFreq * 2.76;

    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(carrierFreq, now);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(modFreq, now);

    modGain.gain.setValueAtTime(620, now);
    modGain.gain.exponentialRampToValueAtTime(18, now + 0.16);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.2, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(out);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + 0.44);
    mod.stop(now + 0.44);

    carrier.onended = () => {
      try {
        carrier.disconnect();
        mod.disconnect();
        modGain.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };

    // High metallic ring overtone + contact click
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 2540 * pitchMod,
      endFreq: 2525 * pitchMod,
      startTime: now,
      duration: 0.24,
      attack: 0.002,
      peakGain: 0.065,
    });
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 4200,
      endFreq: 2800,
      q: 3.0,
      startTime: now,
      duration: 0.022,
      attack: 0.001,
      peakGain: 0.12,
    });
  }

  private playCrackClip(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Part 1: carabiner gate open metallic click
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 4600,
      endFreq: 3400,
      q: 5.0,
      startTime: now,
      duration: 0.022,
      attack: 0.001,
      peakGain: 0.18,
    });
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 1960,
      endFreq: 1420,
      startTime: now,
      duration: 0.026,
      attack: 0.001,
      peakGain: 0.11,
    });

    // Part 2: sharper spring-snap clack
    const snapAt = now + 0.056;
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 5600,
      endFreq: 3900,
      q: 6.0,
      startTime: snapAt,
      duration: 0.026,
      attack: 0.001,
      peakGain: 0.22,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 2680,
      endFreq: 2240,
      startTime: snapAt,
      duration: 0.042,
      attack: 0.001,
      peakGain: 0.12,
    });

    // Part 3: reassuring warm fifth (D4 + A4 + gentle D5)
    const chordAt = now + 0.075;
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 293.66, // D4
      endFreq: 293.66,
      startTime: chordAt,
      duration: 0.42,
      attack: 0.015,
      peakGain: 0.11,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 440.0, // A4
      endFreq: 440.0,
      startTime: chordAt + 0.012,
      duration: 0.46,
      attack: 0.018,
      peakGain: 0.105,
    });
    this.spawnBell(ctx, out, 587.33, chordAt + 0.025, 0.36, 0.06); // D5 shimmer
  }

  private playLedgeRest(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Soft breath-exhale noise
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 620,
      endFreq: 290,
      q: 1.2,
      startTime: now,
      duration: 0.52,
      attack: 0.08,
      peakGain: 0.11,
    });

    // Gentle warm alpine major chord (F3 - C4 - A4 - E5)
    const notes = [174.61, 261.63, 440.0, 659.25];
    notes.forEach((freq, idx) => {
      this.spawnTone(ctx, out, {
        type: idx < 2 ? 'triangle' : 'sine',
        startFreq: freq,
        endFreq: freq,
        startTime: now + idx * 0.035,
        duration: 0.78,
        attack: 0.09,
        peakGain: idx === 0 ? 0.075 : 0.06,
      });
    });
  }

  private playLooseCrack(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const vol = clamp(intensity, 0.6, 1.3);
    const offsets = [0, 0.026, 0.058];
    const freqs = [1700, 2650, 1450];

    offsets.forEach((offset, idx) => {
      this.spawnNoise(ctx, out, {
        usePink: false,
        filterType: 'bandpass',
        startFreq: freqs[idx],
        endFreq: freqs[idx] * 0.68,
        q: 2.6,
        startTime: now + offset,
        duration: 0.035,
        attack: 0.002,
        peakGain: (0.14 - idx * 0.02) * vol,
      });
    });

    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 210,
      endFreq: 95,
      startTime: now,
      duration: 0.055,
      attack: 0.002,
      peakGain: 0.11 * vol,
    });
  }

  private playLooseBreak(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const vol = clamp(intensity, 0.7, 1.3);

    // Initial rock shear crack
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 1350,
      endFreq: 420,
      q: 1.3,
      startTime: now,
      duration: 0.16,
      attack: 0.003,
      peakGain: 0.24 * vol,
    });
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 155,
      endFreq: 48,
      startTime: now,
      duration: 0.12,
      attack: 0.002,
      peakGain: 0.2 * vol,
    });

    // Tumbling pebble clicks bouncing down the wall
    const pebbles = [
      { t: 0.045, f: 2200, g: 0.13 },
      { t: 0.095, f: 1650, g: 0.11 },
      { t: 0.155, f: 2550, g: 0.095 },
      { t: 0.22, f: 1380, g: 0.08 },
      { t: 0.295, f: 1920, g: 0.065 },
      { t: 0.38, f: 1220, g: 0.048 },
    ];
    for (const p of pebbles) {
      this.spawnNoise(ctx, out, {
        usePink: false,
        filterType: 'bandpass',
        startFreq: p.f,
        endFreq: p.f * 0.75,
        q: 4.8,
        startTime: now + p.t,
        duration: 0.024,
        attack: 0.001,
        peakGain: p.g * vol,
      });
    }
  }

  private playWhiff(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 920,
      endFreq: 380,
      q: 1.7,
      startTime: now,
      duration: 0.11,
      attack: 0.008,
      peakGain: 0.13,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 180,
      endFreq: 112,
      startTime: now + 0.01,
      duration: 0.085,
      attack: 0.005,
      peakGain: 0.085,
    });
  }

  private playFall(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Descending airy wind rush
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 1180,
      endFreq: 240,
      q: 1.9,
      startTime: now,
      duration: 0.62,
      attack: 0.04,
      peakGain: 0.22,
    });
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 460,
      endFreq: 135,
      startTime: now + 0.02,
      duration: 0.52,
      attack: 0.04,
      peakGain: 0.075,
    });
  }

  private playRopeCatch(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Taut nylon snap whip
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 2800,
      endFreq: 1100,
      q: 2.2,
      startTime: now,
      duration: 0.055,
      attack: 0.002,
      peakGain: 0.24,
    });

    // Taut elastic rope twang
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 210,
      endFreq: 78,
      startTime: now + 0.008,
      duration: 0.21,
      attack: 0.004,
      peakGain: 0.18,
    });

    // Harness catch body thump
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 105,
      endFreq: 42,
      startTime: now + 0.022,
      duration: 0.19,
      attack: 0.005,
      peakGain: 0.28,
    });
  }

  private playRockfallWarn(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Distant hollow stone rattle
    const clacks = [
      { t: 0.0, f: 520, g: 0.11 },
      { t: 0.07, f: 410, g: 0.13 },
      { t: 0.15, f: 610, g: 0.1 },
      { t: 0.24, f: 350, g: 0.085 },
    ];
    for (const c of clacks) {
      this.spawnNoise(ctx, out, {
        usePink: true,
        filterType: 'bandpass',
        startFreq: c.f,
        endFreq: c.f * 0.8,
        q: 3.4,
        startTime: now + c.t,
        duration: 0.05,
        attack: 0.004,
        peakGain: c.g,
      });
    }

    // Descending whistle warning
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 1380,
      endFreq: 690,
      startTime: now + 0.05,
      duration: 0.36,
      attack: 0.03,
      peakGain: 0.085,
    });
  }

  private playTremor(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const vol = clamp(intensity, 0.6, 1.4);

    // Volcanic 45-70Hz rumble pulse
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 52,
      endFreq: 46,
      startTime: now,
      duration: 0.68,
      attack: 0.09,
      peakGain: 0.28 * vol,
    });
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 68,
      endFreq: 56,
      startTime: now + 0.03,
      duration: 0.62,
      attack: 0.1,
      peakGain: 0.14 * vol,
    });
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'lowpass',
      startFreq: 115,
      endFreq: 65,
      q: 1.0,
      startTime: now,
      duration: 0.68,
      attack: 0.08,
      peakGain: 0.22 * vol,
    });
  }

  private playCollectible(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Bright 3-note alpine glockenspiel arpeggio (E5 -> G#5 -> B5 or C6 -> E6 -> G6)
    const notes = [1046.5, 1318.51, 1567.98]; // C6, E6, G6
    notes.forEach((freq, idx) => {
      this.spawnBell(ctx, out, freq, now + idx * 0.068, 0.42 + idx * 0.08, 0.13);
    });
  }

  private playFauna(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Gentle two-note alpine bird chirp / distant whistle
    this.spawnChirp(ctx, out, now, 2150, 2920, 2480, 0.11, 0.075);
    this.spawnChirp(ctx, out, now + 0.145, 2420, 3180, 2760, 0.13, 0.065);
    // Soft mountain echo
    this.spawnChirp(ctx, out, now + 0.34, 2420, 3100, 2720, 0.12, 0.022);
  }

  private playSummit(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    // Triumphant 5-note alpine horn & chime fanfare (C4 - G4 - A4 - C5 - E5)
    const melody = [
      { t: 0.0, f: 261.63, d: 0.34, g: 0.14 },  // C4
      { t: 0.14, f: 392.0, d: 0.34, g: 0.14 },  // G4
      { t: 0.28, f: 440.0, d: 0.32, g: 0.14 },  // A4
      { t: 0.42, f: 523.25, d: 0.56, g: 0.16 }, // C5
      { t: 0.58, f: 659.25, d: 1.15, g: 0.17 }, // E5
    ];

    for (const note of melody) {
      // Warm brassy alpine horn layer (lowpass-filtered sawtooth + triangle body)
      this.spawnHornNote(ctx, out, note.f, now + note.t, note.d, note.g);
      // Sparkling chime layer an octave above
      this.spawnBell(ctx, out, note.f * 2, now + note.t + 0.01, note.d + 0.35, note.g * 0.48);
    }

    // Warm summit bass drone anchor (C3 + G3)
    this.spawnHornNote(ctx, out, 130.81, now + 0.42, 1.35, 0.13);
    this.spawnHornNote(ctx, out, 196.0, now + 0.58, 1.2, 0.1);
  }

  private playUiClick(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 680,
      endFreq: 420,
      startTime: now,
      duration: 0.028,
      attack: 0.002,
      peakGain: 0.095,
    });
    this.spawnNoise(ctx, out, {
      usePink: false,
      filterType: 'bandpass',
      startFreq: 3200,
      endFreq: 2000,
      q: 2.5,
      startTime: now,
      duration: 0.014,
      attack: 0.001,
      peakGain: 0.04,
    });
  }

  private playCoin(ctx: AudioContext, out: AudioNode, now: number, _intensity: number): void {
    this.spawnBell(ctx, out, 987.77, now, 0.22, 0.12);         // B5
    this.spawnBell(ctx, out, 1318.51, now + 0.055, 0.34, 0.13); // E6
  }

  private playWallKick(ctx: AudioContext, out: AudioNode, now: number, intensity: number): void {
    const vol = clamp(intensity, 0.7, 1.3);

    // Punchy boot-on-rock thump
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: 152,
      endFreq: 50,
      startTime: now,
      duration: 0.095,
      attack: 0.002,
      peakGain: 0.28 * vol,
    });
    this.spawnNoise(ctx, out, {
      usePink: true,
      filterType: 'bandpass',
      startFreq: 1100,
      endFreq: 480,
      q: 1.4,
      startTime: now,
      duration: 0.065,
      attack: 0.002,
      peakGain: 0.19 * vol,
    });

    // Upward spring pop
    this.spawnTone(ctx, out, {
      type: 'triangle',
      startFreq: 225,
      endFreq: 510,
      startTime: now + 0.012,
      duration: 0.1,
      attack: 0.005,
      peakGain: 0.13 * vol,
    });
  }

  // ---------------------------------------------------------------------------
  // Building Blocks
  // ---------------------------------------------------------------------------

  private createNoiseBuffer(ctx: AudioContext, durationSec: number, pink: boolean): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (!pink) {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    // Paul Kellet's refined pink-noise filter
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private spawnTone(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      type: OscillatorType;
      startFreq: number;
      endFreq: number;
      startTime: number;
      duration: number;
      attack: number;
      peakGain: number;
    },
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const startFreq = Math.max(20, opts.startFreq);
    const endFreq = Math.max(20, opts.endFreq);
    const endTime = opts.startTime + Math.max(0.012, opts.duration);

    osc.type = opts.type;
    osc.frequency.setValueAtTime(startFreq, opts.startTime);
    if (Math.abs(endFreq - startFreq) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, endTime);
    }

    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(Math.max(0.001, opts.peakGain), opts.startTime + opts.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(env);
    env.connect(out);

    osc.start(opts.startTime);
    osc.stop(endTime + 0.015);
    osc.onended = () => {
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  private spawnNoise(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      usePink: boolean;
      filterType: BiquadFilterType;
      startFreq: number;
      endFreq: number;
      q: number;
      startTime: number;
      duration: number;
      attack: number;
      peakGain: number;
    },
  ): void {
    const buffer = opts.usePink ? this.pinkNoiseBuffer : this.whiteNoiseBuffer;
    if (!buffer) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.setValueAtTime(opts.q, opts.startTime);
    const startFreq = Math.max(30, opts.startFreq);
    const endFreq = Math.max(30, opts.endFreq);
    const endTime = opts.startTime + Math.max(0.012, opts.duration);

    filter.frequency.setValueAtTime(startFreq, opts.startTime);
    if (Math.abs(endFreq - startFreq) > 1) {
      filter.frequency.exponentialRampToValueAtTime(endFreq, endTime);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(Math.max(0.001, opts.peakGain), opts.startTime + opts.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    src.connect(filter);
    filter.connect(env);
    env.connect(out);

    const randomOffset = Math.random() * Math.max(0, buffer.duration - 0.1);
    src.start(opts.startTime, randomOffset);
    src.stop(endTime + 0.015);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  private spawnBell(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    // Fundamental sine
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: freq,
      endFreq: freq,
      startTime,
      duration,
      attack: 0.004,
      peakGain,
    });
    // Bright harmonic overtone (2x) with quicker decay for chime sparkle
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: freq * 2,
      endFreq: freq * 2,
      startTime,
      duration: duration * 0.45,
      attack: 0.002,
      peakGain: peakGain * 0.34,
    });
    // Subtle crystalline bell partial (3x)
    this.spawnTone(ctx, out, {
      type: 'sine',
      startFreq: freq * 3,
      endFreq: freq * 3,
      startTime,
      duration: duration * 0.22,
      attack: 0.002,
      peakGain: peakGain * 0.12,
    });
  }

  private spawnChirp(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    fStart: number,
    fPeak: number,
    fEnd: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const midTime = startTime + duration * 0.42;
    const endTime = startTime + duration;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(fPeak, midTime);
    osc.frequency.exponentialRampToValueAtTime(fEnd, endTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + duration * 0.2);
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(env);
    env.connect(out);

    osc.start(startTime);
    osc.stop(endTime + 0.015);
    osc.onended = () => {
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  private spawnHornNote(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const saw = ctx.createOscillator();
    const tri = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const endTime = startTime + duration;

    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, startTime);

    tri.type = 'triangle';
    tri.frequency.setValueAtTime(freq * 1.002, startTime);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.1, startTime);
    filter.frequency.setValueAtTime(freq * 2.2, startTime);
    filter.frequency.linearRampToValueAtTime(freq * 4.5, startTime + Math.min(0.14, duration * 0.35));
    filter.frequency.exponentialRampToValueAtTime(freq * 1.8, endTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.06, duration * 0.25));
    env.gain.linearRampToValueAtTime(peakGain * 0.72, startTime + duration * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    saw.connect(filter);
    tri.connect(filter);
    filter.connect(env);
    env.connect(out);

    saw.start(startTime);
    tri.start(startTime);
    saw.stop(endTime + 0.02);
    tri.stop(endTime + 0.02);

    saw.onended = () => {
      try {
        saw.disconnect();
        tri.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }
}
