import { clamp } from '../core/physics';

export type ParticleKind =
  | 'chalk'
  | 'pebble'
  | 'ice'
  | 'spark'
  | 'snow'
  | 'rain'
  | 'ash'
  | 'thermal'
  | 'sweat'
  | 'confetti'
  | 'carabiner_spark';

export interface ParticleSpawnExtra {
  count?: number;
  color?: string;
  secondaryColor?: string;
  vx?: number;
  vy?: number;
  spread?: number;
  size?: number;
  life?: number;
}

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  angularVel: number;
  gravity: number;
  drag: number;
  swayPhase: number;
}

interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

const MAX_PARTICLES = 280;
const CONFETTI_COLORS = ['#F59E0B', '#EF4444', '#38BDF8', '#10B981', '#F8FAFC', '#F472B6'];
const PEBBLE_COLORS = ['#78716C', '#A8A29E', '#57534E', '#D6D3D1'];
const ICE_COLORS = ['#E0F2FE', '#7DD3FC', '#38BDF8', '#FFFFFF'];

/**
 * Manages particles, floating gameplay callouts, camera screen shake,
 * hit-stop freeze frames, and slow-motion timing for CIMAS.
 */
export class EffectsManager {
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];

  private shakeIntensity = 0;
  private shakeDecay = 22;
  private shakeOffsetX = 0;
  private shakeOffsetY = 0;

  private hitStopTimer = 0;
  private slowMoTimer = 0;
  private slowMoFactor = 1;
  private elapsedVisualSec = 0;

  public spawn(kind: ParticleKind, x: number, y: number, extra: ParticleSpawnExtra = {}): void {
    const count = extra.count ?? this.defaultCountFor(kind);

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      this.particles.push(this.createParticle(kind, x, y, extra, i, count));
    }
  }

  public addCallout(text: string, x: number, y: number, color: string, scale = 1): void {
    if (this.callouts.length >= 16) {
      this.callouts.shift();
    }
    this.callouts.push({
      text,
      x,
      y,
      vy: 42 + Math.random() * 14,
      color,
      scale,
      life: 0,
      maxLife: 1.05,
    });
  }

  public triggerHitStop(
    sec: number,
    shake = 0,
    slowMoFactor = 1,
    slowMoSec = 0
  ): void {
    if (sec > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, sec);
    }
    if (shake > 0) {
      this.shakeIntensity = Math.max(this.shakeIntensity, shake);
    }
    if (slowMoSec > 0 && slowMoFactor > 0 && slowMoFactor < 1) {
      this.slowMoFactor = Math.min(this.slowMoFactor, slowMoFactor);
      this.slowMoTimer = Math.max(this.slowMoTimer, slowMoSec);
    }
  }

  public addShake(amount: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, amount);
  }

  public getShakeOffset(): { x: number; y: number } {
    return { x: this.shakeOffsetX, y: this.shakeOffsetY };
  }

  public clear(): void {
    this.particles = [];
    this.callouts = [];
    this.shakeIntensity = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoFactor = 1;
  }

  /**
   * Advances shake, hit-stop, slow-motion, particles, and callouts.
   * Returns the effective simulation dt to feed into physics/engine update.
   */
  public update(dt: number): number {
    const safeDt = clamp(dt, 0, 0.1);
    this.elapsedVisualSec += safeDt;

    // Update camera shake independently so freeze-frames still vibrate crisply
    if (this.shakeIntensity > 0.15) {
      const angle = Math.random() * Math.PI * 2;
      const mag = this.shakeIntensity * (0.55 + Math.random() * 0.45);
      this.shakeOffsetX = Math.cos(angle) * mag;
      this.shakeOffsetY = Math.sin(angle) * mag;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - this.shakeDecay * safeDt);
    } else {
      this.shakeIntensity = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }

    let effectiveDt = safeDt;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - safeDt);
      effectiveDt = 0;
    } else if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - safeDt);
      effectiveDt = safeDt * this.slowMoFactor;
      if (this.slowMoTimer <= 0) {
        this.slowMoFactor = 1;
      }
    }

    // Keep subtle visual continuity for particles/callouts even during brief hit-stops
    const fxDt = effectiveDt > 0 ? effectiveDt : safeDt * 0.12;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += fxDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      p.vy -= p.gravity * fxDt;
      if (p.drag > 0) {
        const damp = Math.max(0, 1 - p.drag * fxDt);
        p.vx *= damp;
        p.vy *= damp;
      }

      if (p.kind === 'snow' || p.kind === 'ash' || p.kind === 'confetti') {
        p.x += Math.sin(this.elapsedVisualSec * 3.8 + p.swayPhase) * 26 * fxDt;
      } else if (p.kind === 'thermal') {
        p.x += Math.sin(this.elapsedVisualSec * 5.2 + p.swayPhase) * 18 * fxDt;
      }

      p.x += p.vx * fxDt;
      p.y += p.vy * fxDt;
      p.rotation += p.angularVel * fxDt;
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += fxDt;
      if (c.life >= c.maxLife) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y += c.vy * fxDt;
      c.vy *= Math.max(0, 1 - 2.6 * fxDt);
    }

    return effectiveDt;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    worldToScreenY: (worldY: number) => number,
    cameraShakeX = 0,
    cameraShakeY = 0
  ): void {
    ctx.save();
    if (cameraShakeX !== 0 || cameraShakeY !== 0) {
      ctx.translate(cameraShakeX, cameraShakeY);
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = clamp(p.life / p.maxLife, 0, 1);
      const alpha = p.kind === 'chalk'
        ? Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t) * 0.82
        : (1 - t * t);
      if (alpha <= 0.01) continue;

      const sx = p.x;
      const sy = worldToScreenY(p.y);

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(sx, sy);

      switch (p.kind) {
        case 'chalk': {
          // Billowing soft magnesium chalk dust cloud (radial gradient instead of flat dot)
          const radius = p.size * (0.85 + t * 1.85);
          const puff = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
          puff.addColorStop(0, p.color);
          puff.addColorStop(0.55, p.color);
          puff.addColorStop(1, 'rgba(248, 250, 252, 0)');
          ctx.fillStyle = puff;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'pebble': {
          // Faceted angular rock chip with sunlit top bevel & dark outline
          ctx.rotate(p.rotation);
          const r = p.size;
          ctx.fillStyle = p.color;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(-r, -r * 0.5);
          ctx.lineTo(r * 0.3, -r);
          ctx.lineTo(r, r * 0.2);
          ctx.lineTo(0, r * 0.9);
          ctx.lineTo(-r * 0.8, r * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.beginPath();
          ctx.moveTo(-r * 0.85, -r * 0.45);
          ctx.lineTo(r * 0.28, -r * 0.9);
          ctx.lineTo(r * 0.15, -r * 0.1);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'ice': {
          // Prismatic glittering glacial crystal shard
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          const r = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.45);
          ctx.lineTo(r * 0.74, 0);
          ctx.lineTo(0, r * 1.45);
          ctx.lineTo(-r * 0.74, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.3);
          ctx.lineTo(-r * 0.55, 0);
          ctx.lineTo(0, r * 0.25);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.88)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          break;
        }
        case 'spark': {
          const angle = Math.atan2(-p.vy, p.vx);
          ctx.rotate(angle);
          const len = p.size * (2.5 - t * 1.2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, p.size * 0.48 * (1 - t * 0.5));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-len, 0);
          ctx.lineTo(len * 0.45, 0);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(len * 0.3, 0, Math.max(0.8, p.size * 0.28), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'carabiner_spark': {
          ctx.rotate(p.rotation);
          const r = p.size * (1.3 - t * 0.5);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * r * 1.65, Math.sin(a) * r * 1.65);
            ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.38, Math.sin(a + Math.PI / 4) * r * 0.38);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'snow': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'rain': {
          const angle = Math.atan2(-p.vy, p.vx);
          ctx.rotate(angle);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-p.size * 2.2, 0);
          ctx.lineTo(p.size * 2.2, 0);
          ctx.stroke();
          break;
        }
        case 'ash': {
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.65, -p.size * 0.4, p.size * 1.3, p.size * 0.8);
          break;
        }
        case 'thermal': {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          const h = p.size * 2.4;
          ctx.beginPath();
          ctx.moveTo(0, h * 0.5);
          ctx.quadraticCurveTo(p.size * 0.85, 0, 0, -h * 0.5);
          ctx.stroke();
          break;
        }
        case 'sweat': {
          const angle = Math.atan2(-p.vy, p.vx) - Math.PI / 2;
          ctx.rotate(angle);
          ctx.fillStyle = p.color;
          const r = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.5);
          ctx.quadraticCurveTo(r * 0.95, 0, 0, r);
          ctx.quadraticCurveTo(-r * 0.95, 0, 0, -r * 1.5);
          ctx.fill();
          break;
        }
        case 'confetti': {
          ctx.rotate(p.rotation);
          const flip = Math.cos(p.life * 10 + p.swayPhase);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size, -p.size * 0.5 * flip, p.size * 2, Math.max(1.2, p.size * Math.abs(flip)));
          break;
        }
      }

      ctx.restore();
    }

    // Floating crisp alpine callouts
    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      const t = clamp(c.life / c.maxLife, 0, 1);
      // Pop-in ease-out overshoot in first 18% of lifetime
      const pop = t < 0.18
        ? 0.55 + 0.62 * Math.sin((t / 0.18) * (Math.PI * 0.65))
        : 1.04 - (t - 0.18) * 0.1;
      const alpha = t < 0.7 ? 1 : clamp(1 - (t - 0.7) / 0.3, 0, 1);

      const sx = c.x;
      const sy = worldToScreenY(c.y);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx, sy);
      ctx.scale(c.scale * pop, c.scale * pop);
      ctx.font = '800 15px "Inter", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Crisp dark outline for effortless legibility on bright snow or dark basalt
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeText(c.text, 0, 0);

      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  private defaultCountFor(kind: ParticleKind): number {
    switch (kind) {
      case 'chalk': return 9;
      case 'pebble': return 7;
      case 'ice': return 8;
      case 'spark': return 10;
      case 'carabiner_spark': return 11;
      case 'confetti': return 28;
      case 'sweat': return 2;
      case 'thermal': return 4;
      case 'ash': return 4;
      case 'snow': return 3;
      case 'rain': return 4;
    }
  }

  private createParticle(
    kind: ParticleKind,
    x: number,
    y: number,
    extra: ParticleSpawnExtra,
    index: number,
    total: number
  ): Particle {
    const rand = Math.random;
    const baseSpread = extra.spread ?? 1;
    const swayPhase = rand() * Math.PI * 2;

    switch (kind) {
      case 'chalk': {
        const angle = rand() * Math.PI * 2;
        const speed = (18 + rand() * 54) * baseSpread;
        return {
          kind,
          x: x + (rand() - 0.5) * 10,
          y: y + (rand() - 0.5) * 8,
          vx: (extra.vx ?? 0) + Math.cos(angle) * speed,
          vy: (extra.vy ?? 12) + Math.sin(angle) * speed * 0.7,
          size: (extra.size ?? 4.8) * (0.7 + rand() * 0.75),
          life: 0,
          maxLife: (extra.life ?? 0.55) * (0.75 + rand() * 0.5),
          color: extra.color ?? 'rgba(248, 250, 252, 0.92)',
          rotation: rand() * Math.PI * 2,
          angularVel: (rand() - 0.5) * 2,
          gravity: -14,
          drag: 3.4,
          swayPhase,
        };
      }
      case 'pebble': {
        const angle = -Math.PI * 0.15 + rand() * Math.PI * 1.3;
        const speed = (38 + rand() * 95) * baseSpread;
        return {
          kind,
          x: x + (rand() - 0.5) * 16,
          y: y + (rand() - 0.5) * 6,
          vx: (extra.vx ?? 0) + Math.cos(angle) * speed,
          vy: (extra.vy ?? 30) + Math.abs(Math.sin(angle)) * speed * 0.6,
          size: (extra.size ?? 3.5) * (0.65 + rand() * 0.8),
          life: 0,
          maxLife: (extra.life ?? 0.82) * (0.75 + rand() * 0.45),
          color: extra.color ?? PEBBLE_COLORS[index % PEBBLE_COLORS.length],
          rotation: rand() * Math.PI * 2,
          angularVel: (rand() - 0.5) * 11,
          gravity: 480,
          drag: 0.4,
          swayPhase,
        };
      }
      case 'ice': {
        const angle = rand() * Math.PI * 2;
        const speed = (45 + rand() * 110) * baseSpread;
        return {
          kind,
          x: x + (rand() - 0.5) * 12,
          y: y + (rand() - 0.5) * 8,
          vx: (extra.vx ?? 0) + Math.cos(angle) * speed,
          vy: (extra.vy ?? 35) + Math.sin(angle) * speed,
          size: (extra.size ?? 3.8) * (0.7 + rand() * 0.7),
          life: 0,
          maxLife: (extra.life ?? 0.65) * (0.7 + rand() * 0.5),
          color: extra.color ?? ICE_COLORS[index % ICE_COLORS.length],
          rotation: rand() * Math.PI * 2,
          angularVel: (rand() - 0.5) * 9,
          gravity: 340,
          drag: 1.1,
          swayPhase,
        };
      }
      case 'spark': {
        const angle = (index / Math.max(1, total)) * Math.PI * 2 + (rand() - 0.5) * 0.5;
        const speed = (90 + rand() * 135) * baseSpread;
        return {
          kind,
          x,
          y,
          vx: (extra.vx ?? 0) + Math.cos(angle) * speed,
          vy: (extra.vy ?? 20) + Math.sin(angle) * speed,
          size: (extra.size ?? 4.2) * (0.75 + rand() * 0.5),
          life: 0,
          maxLife: (extra.life ?? 0.42) * (0.7 + rand() * 0.45),
          color: extra.color ?? (index % 2 === 0 ? '#FDE047' : '#F59E0B'),
          rotation: 0,
          angularVel: 0,
          gravity: 160,
          drag: 2.8,
          swayPhase,
        };
      }
      case 'carabiner_spark': {
        const angle = (index / Math.max(1, total)) * Math.PI * 2 + (rand() - 0.5) * 0.35;
        const speed = (70 + rand() * 120) * baseSpread;
        return {
          kind,
          x,
          y,
          vx: (extra.vx ?? 0) + Math.cos(angle) * speed,
          vy: (extra.vy ?? 25) + Math.sin(angle) * speed,
          size: (extra.size ?? 4.6) * (0.7 + rand() * 0.55),
          life: 0,
          maxLife: (extra.life ?? 0.52) * (0.75 + rand() * 0.45),
          color: extra.color ?? (index % 3 === 0 ? '#FFFFFF' : index % 2 === 0 ? '#FBBF24' : '#34D399'),
          rotation: rand() * Math.PI,
          angularVel: (rand() - 0.5) * 8,
          gravity: 120,
          drag: 3.1,
          swayPhase,
        };
      }
      case 'snow': {
        return {
          kind,
          x: x + (rand() - 0.5) * 40,
          y: y + (rand() - 0.5) * 20,
          vx: (extra.vx ?? -16) + (rand() - 0.5) * 22,
          vy: (extra.vy ?? -34) - rand() * 24,
          size: (extra.size ?? 2.4) * (0.65 + rand() * 0.8),
          life: 0,
          maxLife: (extra.life ?? 1.8) * (0.75 + rand() * 0.5),
          color: extra.color ?? 'rgba(255, 255, 255, 0.85)',
          rotation: 0,
          angularVel: 0,
          gravity: 0,
          drag: 0,
          swayPhase,
        };
      }
      case 'rain': {
        return {
          kind,
          x: x + (rand() - 0.5) * 50,
          y: y + (rand() - 0.5) * 24,
          vx: (extra.vx ?? -90) + (rand() - 0.5) * 20,
          vy: (extra.vy ?? -420) - rand() * 100,
          size: extra.size ?? 4.5,
          life: 0,
          maxLife: (extra.life ?? 0.65) * (0.7 + rand() * 0.4),
          color: extra.color ?? 'rgba(186, 230, 253, 0.62)',
          rotation: 0,
          angularVel: 0,
          gravity: 0,
          drag: 0,
          swayPhase,
        };
      }
      case 'ash': {
        const ember = rand() < 0.34;
        return {
          kind,
          x: x + (rand() - 0.5) * 32,
          y: y + (rand() - 0.5) * 16,
          vx: (extra.vx ?? 12) + (rand() - 0.5) * 28,
          vy: (extra.vy ?? 24) + (rand() - 0.2) * 30,
          size: (extra.size ?? 3.0) * (0.65 + rand() * 0.75),
          life: 0,
          maxLife: (extra.life ?? 1.4) * (0.7 + rand() * 0.5),
          color: extra.color ?? (ember ? '#FB923C' : '#334155'),
          rotation: rand() * Math.PI * 2,
          angularVel: (rand() - 0.5) * 4,
          gravity: ember ? -18 : 16,
          drag: 0.6,
          swayPhase,
        };
      }
      case 'thermal': {
        return {
          kind,
          x: x + (rand() - 0.5) * 30,
          y: y + (rand() - 0.5) * 10,
          vx: (extra.vx ?? 0) + (rand() - 0.5) * 14,
          vy: (extra.vy ?? 85) + rand() * 55,
          size: (extra.size ?? 5.5) * (0.75 + rand() * 0.5),
          life: 0,
          maxLife: (extra.life ?? 0.85) * (0.75 + rand() * 0.45),
          color: extra.color ?? 'rgba(251, 191, 36, 0.68)',
          rotation: 0,
          angularVel: 0,
          gravity: -28,
          drag: 0.5,
          swayPhase,
        };
      }
      case 'sweat': {
        const side = rand() < 0.5 ? -1 : 1;
        return {
          kind,
          x: x + side * (5 + rand() * 6),
          y: y + 10 + rand() * 8,
          vx: (extra.vx ?? 0) + side * (32 + rand() * 44),
          vy: (extra.vy ?? 46) + rand() * 34,
          size: (extra.size ?? 2.8) * (0.8 + rand() * 0.4),
          life: 0,
          maxLife: (extra.life ?? 0.52) * (0.8 + rand() * 0.35),
          color: extra.color ?? '#7DD3FC',
          rotation: 0,
          angularVel: 0,
          gravity: 340,
          drag: 0.3,
          swayPhase,
        };
      }
      case 'confetti': {
        const angle = Math.PI * 0.15 + rand() * Math.PI * 0.7;
        const speed = (110 + rand() * 190) * baseSpread;
        return {
          kind,
          x: x + (rand() - 0.5) * 24,
          y: y + rand() * 16,
          vx: (extra.vx ?? 0) + Math.cos(angle) * speed,
          vy: (extra.vy ?? 75) + Math.sin(angle) * speed,
          size: (extra.size ?? 4.2) * (0.8 + rand() * 0.55),
          life: 0,
          maxLife: (extra.life ?? 2.3) * (0.75 + rand() * 0.45),
          color: extra.color ?? CONFETTI_COLORS[index % CONFETTI_COLORS.length],
          rotation: rand() * Math.PI * 2,
          angularVel: (rand() - 0.5) * 10,
          gravity: 210,
          drag: 1.3,
          swayPhase,
        };
      }
    }
  }
}
