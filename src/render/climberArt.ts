import type { Climber, DragAimState, Hold, Vec2 } from '../types/game';
import { clamp, lerp } from '../core/physics';

export interface ClimberVisualStyle {
  outfitPrimary: string;
  outfitSecondary: string;
  outfitAccent: string;
  chalkColor: string;
  gearAccent: string;
}

export const DEFAULT_CLIMBER_STYLE: ClimberVisualStyle = {
  outfitPrimary: '#D95338',    // Alpine terracotta jacket
  outfitSecondary: '#1E293B',  // Deep slate climbing pants
  outfitAccent: '#F59E0B',     // Warm ochre alpine scarf
  chalkColor: '#F8FAFC',       // Crisp magnesium chalk
  gearAccent: '#FBBF24',       // Gold carabiner & helmet detail
};

/**
 * Analytic 2-bone inverse kinematics in screen space.
 * Returns the mid-joint (elbow or knee) position connecting start -> target.
 */
function solveTwoBoneIK(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  bendSign: number
): { mx: number; my: number; ex: number; ey: number } {
  const dx = tx - sx;
  const dy = ty - sy;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = Math.max(1, l1 + l2 - 0.5);
  const minReach = Math.abs(l1 - l2) + 0.5;
  const dist = clamp(rawDist, minReach, maxReach);

  const dirX = rawDist > 0.001 ? dx / rawDist : 0;
  const dirY = rawDist > 0.001 ? dy / rawDist : 1;

  // Clamped end-effector position
  const ex = sx + dirX * Math.min(rawDist, maxReach);
  const ey = sy + dirY * Math.min(rawDist, maxReach);

  const cosAngle = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const angle = Math.acos(cosAngle);
  const baseAngle = Math.atan2(dirY, dirX);
  const jointAngle = baseAngle + bendSign * angle;

  return {
    mx: sx + Math.cos(jointAngle) * l1,
    my: sy + Math.sin(jointAngle) * l1,
    ex,
    ey,
  };
}

function findHoldById(holds: Hold[], id: string | null): Hold | null {
  if (!id) return null;
  for (let i = 0; i < holds.length; i++) {
    if (holds[i].id === id) return holds[i];
  }
  return null;
}

function findNearestReachHold(climber: Climber, holds: Hold[]): Hold | null {
  let best: Hold | null = null;
  let bestDist = 148;
  for (let i = 0; i < holds.length; i++) {
    const h = holds[i];
    if (h.id === climber.currentHoldId) continue;
    // Favor holds ahead/above slightly along climber velocity
    const dx = h.x - climber.x;
    const dy = h.y - climber.y;
    const d = Math.hypot(dx, dy);
    if (d < bestDist) {
      bestDist = d;
      best = h;
    }
  }
  return best;
}

/**
 * Converts a screen-space offset relative to climber torso center (cx, cy)
 * into climber-local coordinates (undoing torso rotation and squash/stretch scale),
 * so gripped hands and planted feet stay locked onto rock holds.
 */
function screenOffsetToLocal(
  dx: number,
  dy: number,
  tilt: number,
  scaleX: number,
  scaleY: number
): Vec2 {
  const cosT = Math.cos(-tilt);
  const sinT = Math.sin(-tilt);
  const rx = dx * cosT - dy * sinT;
  const ry = dx * sinT + dy * cosT;
  return {
    x: rx / (scaleX || 1),
    y: ry / (scaleY || 1),
  };
}

/**
 * Searches for real nearby holds below the climber to plant left/right climbing shoes on.
 */
function findFootholds(
  climber: Climber,
  holds: Hold[],
  cx: number,
  cy: number,
  worldToScreenY: (worldY: number) => number
): { left: Hold | null; right: Hold | null } {
  let left: Hold | null = null;
  let right: Hold | null = null;
  let bestLeftScore = Infinity;
  let bestRightScore = Infinity;

  for (let i = 0; i < holds.length; i++) {
    const h = holds[i];
    if (h.id === climber.currentHoldId) continue;
    const dx = h.x - cx;
    const dy = worldToScreenY(h.y) - cy;
    // Foothold must sit naturally below the hips within leg reach
    if (dy < 12 || dy > 38 || Math.abs(dx) > 28) continue;

    if (dx <= 5) {
      const score = Math.hypot(dx + 8, dy - 22);
      if (score < bestLeftScore) {
        bestLeftScore = score;
        left = h;
      }
    }
    if (dx >= -5) {
      const score = Math.hypot(dx - 8, dy - 22);
      if (score < bestRightScore) {
        bestRightScore = score;
        right = h;
      }
    }
  }

  // Avoid planting both feet on a tiny single pebble simultaneously
  if (left && right && left.id === right.id && left.radius < 15) {
    if (bestLeftScore <= bestRightScore) {
      right = null;
    } else {
      left = null;
    }
  }

  return { left, right };
}

function drawDynamicRope(
  ctx: CanvasRenderingContext2D,
  anchorHold: Hold,
  harnessX: number,
  harnessY: number,
  climber: Climber,
  style: ClimberVisualStyle,
  timeSec: number,
  worldToScreenY: (worldY: number) => number
): void {
  const ax = anchorHold.x;
  const ay = worldToScreenY(anchorHold.y);
  const dist = Math.hypot(harnessX - ax, harnessY - ay);

  const isTaut =
    climber.state === 'rope_catch' ||
    (climber.state === 'falling' && harnessY > ay + 12);

  // Midpoint with catenary sag when slack, or elastic vibration when catching a fall
  const midX = (ax + harnessX) * 0.5;
  const midY = (ay + harnessY) * 0.5;
  let sagY = isTaut ? 3.5 : Math.min(58, 14 + dist * 0.145);
  let swayX = isTaut
    ? Math.sin(timeSec * 52) * 3.5
    : Math.sin(timeSec * 2.4) * 5.2 + clamp(-climber.vx * 0.032, -15, 15);

  if (climber.state === 'falling' && !isTaut) {
    sagY *= 0.65;
  }

  const ctrlX = midX + swayX;
  const ctrlY = midY + sagY;

  ctx.save();
  ctx.lineCap = 'round';

  // Cast shadow of dynamic rope projected onto rock face behind it
  const shadowOff = climber.state === 'airborne' ? 9 : 4.5;
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.28)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(ax + 1.5, ay + 2);
  ctx.quadraticCurveTo(ctrlX + shadowOff, ctrlY + shadowOff, harnessX + shadowOff * 0.8, harnessY + shadowOff * 0.8);
  ctx.stroke();

  // Crisp dark rope silhouette border for legibility against bright snow/glare
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(ctrlX, ctrlY, harnessX, harnessY);
  ctx.stroke();

  // Main kernmantle dynamic climbing rope sheath
  ctx.strokeStyle = isTaut ? '#FDE047' : style.gearAccent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(ctrlX, ctrlY, harnessX, harnessY);
  ctx.stroke();

  // Braided bi-pattern sheath flecks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 1.15;
  ctx.setLineDash([3.5, 5.5]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(ctrlX, ctrlY, harnessX, harnessY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Anchor tension ring flash when rope arrests a fall
  if (isTaut) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 8.5 + Math.sin(timeSec * 30) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawDiegeticStaminaRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  climber: Climber,
  currentHold: Hold | null,
  timeSec: number
): void {
  if (climber.state === 'summit') return;

  const ratio = clamp(climber.stamina / Math.max(1, climber.maxStamina), 0, 1);
  const isResting = currentHold && (currentHold.type === 'ledge' || currentHold.type === 'crack');
  const lowStamina = climber.stamina < 28;

  // Fade gently only when completely full & resting so it never clutters serene moments
  let alpha = 0.94;
  if (ratio >= 0.99 && climber.state === 'hanging' && isResting) {
    alpha = 0.28;
  } else if (climber.state === 'falling') {
    alpha = 0.4;
  }

  const pulse = lowStamina ? 1 + Math.sin(timeSec * 16) * 0.08 : 1;
  const radius = 27 * pulse;
  const startAngle = -Math.PI * 0.5;
  const endAngle = startAngle + Math.PI * 2 * ratio;

  let ringColor = '#34D399'; // Crisp emerald
  if (ratio < 0.28) {
    ringColor = '#F43F5E';   // Urgent coral-red
  } else if (ratio < 0.55) {
    ringColor = '#FBBF24';   // Warm amber
  } else if (isResting && ratio < 0.99) {
    ringColor = '#2DD4BF';   // Refreshing recovery teal
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // Dark backing track for universal contrast
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.48)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle tick notches at 25/50/75% for precision alpine gauge feel
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.24)';
  ctx.lineWidth = 1.0;
  for (let q = 0; q < 4; q++) {
    const a = -Math.PI * 0.5 + (q * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius - 2.4), cy + Math.sin(a) * (radius - 2.4));
    ctx.lineTo(cx + Math.cos(a) * (radius + 2.4), cy + Math.sin(a) * (radius + 2.4));
    ctx.stroke();
  }

  // Stamina fill arc
  if (ratio > 0.01) {
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = lowStamina ? 3.8 : 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.stroke();
  }

  // Soft warning halo when critical
  if (lowStamina) {
    const warnAlpha = 0.25 + 0.25 * Math.sin(timeSec * 16);
    ctx.strokeStyle = `rgba(244, 63, 94, ${warnAlpha.toFixed(2)})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSweatDrops(
  ctx: CanvasRenderingContext2D,
  headX: number,
  headY: number,
  stamina: number,
  timeSec: number
): void {
  const urgency = clamp((28 - stamina) / 28, 0.2, 1);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const phase = (timeSec * (2.6 + urgency * 1.4) + i * 0.37) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const dx = side * (8 + phase * 15 + i * 2);
    const dy = -4 - Math.sin(phase * Math.PI) * 9 + phase * phase * 14;
    const alpha = Math.sin(phase * Math.PI) * 0.9;
    const size = 2.5 * (1 - phase * 0.3);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.moveTo(headX + dx, headY + dy - size * 1.4);
    ctx.quadraticCurveTo(headX + dx + size, headY + dy, headX + dx, headY + dy + size);
    ctx.quadraticCurveTo(headX + dx - size, headY + dy, headX + dx, headY + dy - size * 1.4);
    ctx.fill();
  }
  ctx.restore();
}

function drawColdBreathPuff(
  ctx: CanvasRenderingContext2D,
  mouthX: number,
  mouthY: number,
  facing: -1 | 1,
  timeSec: number,
  intensity: number
): void {
  if (intensity <= 0.05) return;
  const cycle = (timeSec * 0.42) % 1;
  if (cycle > 0.55) return;
  const p = cycle / 0.55;
  const alpha = Math.sin(p * Math.PI) * 0.42 * intensity;
  const px = mouthX + facing * (3 + p * 11);
  const py = mouthY - p * 6.5;
  const rad = 2.0 + p * 4.5;

  ctx.save();
  ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(px, py, rad, 0, Math.PI * 2);
  ctx.arc(px + facing * 2.5, py - 1.5, rad * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScarf(
  ctx: CanvasRenderingContext2D,
  neckX: number,
  neckY: number,
  climber: Climber,
  aim: DragAimState,
  accentColor: string,
  timeSec: number
): void {
  // Trailing direction opposes climber velocity + alpine breeze
  let trailX = -climber.facing * 13 - clamp(climber.vx * 0.045, -18, 18);
  let trailY = 7 + clamp(climber.vy * 0.03, -12, 16);

  if (aim.active && aim.valid) {
    trailX = -aim.launchVx * 0.025;
    trailY = 9;
  } else if (climber.state === 'summit') {
    trailX = 22;
    trailY = -4;
  }

  const wave1 = Math.sin(timeSec * 9.5) * 4.2;
  const wave2 = Math.sin(timeSec * 9.5 - 1.4) * 6.5;

  const p1x = neckX + trailX * 0.45;
  const p1y = neckY + trailY * 0.45 + wave1 * 0.5;
  const p2x = neckX + trailX * 0.95;
  const p2y = neckY + trailY * 0.85 + wave2;
  const p3x = neckX + trailX * 1.38;
  const p3y = neckY + trailY * 1.15 + wave1;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Secondary tail fluttering behind primary scarf ribbon
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(neckX, neckY + 1);
  ctx.bezierCurveTo(p1x, p1y + 3, p2x * 0.85, p2y + 4, p3x * 0.82, p3y + 3);
  ctx.stroke();

  // Scarf dark rim for crisp silhouette
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.48)';
  ctx.lineWidth = 6.0;
  ctx.beginPath();
  ctx.moveTo(neckX, neckY);
  ctx.bezierCurveTo(p1x, p1y, p2x, p2y, p3x, p3y);
  ctx.stroke();

  // Main scarf ribbon
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(neckX, neckY);
  ctx.bezierCurveTo(p1x, p1y, p2x, p2y, p3x, p3y);
  ctx.stroke();

  // Sunlit edge sheen along top cloth fold
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(neckX, neckY - 1);
  ctx.bezierCurveTo(p1x, p1y - 1, p2x, p2y - 1, p3x, p3y - 1);
  ctx.stroke();

  // Collar wrap around neck
  ctx.fillStyle = accentColor;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(neckX - 5.6, neckY - 2.6, 11.2, 4.6, 2.2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTaperedSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r0: number,
  r1: number,
  fillStyle: string,
  outline = true
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.beginPath();
  ctx.moveTo(x0 + nx * r0, y0 + ny * r0);
  ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(x0 - nx * r0, y0 - ny * r0);
  ctx.arc(x0, y0, r0, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();

  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }
}

export interface ClimberEnvironmentHints {
  altitudeRatio?: number;
  fogAlpha?: number;
  windX?: number;
}

/**
 * Renders the realistic articulated alpine climber with cliff-face cast shadow,
 * 2-segment tapered IK limbs, technical hardshell jacket, climbing harness with
 * swaying quickdraws, alpine pack & ice axe, sculpted helmet with headlamp,
 * cold-altitude breath vapor, dynamic kernmantle rope, and diegetic stamina ring.
 */
export function drawClimber(
  ctx: CanvasRenderingContext2D,
  climber: Climber,
  aim: DragAimState,
  holds: Hold[],
  style: ClimberVisualStyle,
  timeSec: number,
  worldToScreenY: (worldY: number) => number,
  env: ClimberEnvironmentHints = {}
): void {
  const baseX = climber.x;
  const baseY = worldToScreenY(climber.y);
  const currentHold = findHoldById(holds, climber.currentHoldId);
  const checkpointHold = findHoldById(holds, climber.lastCheckpointHoldId);

  const isLowStamina = climber.stamina < 28 && climber.state !== 'summit';
  const trembleAmp = isLowStamina ? clamp((28 - climber.stamina) / 28, 0.25, 1) * 2.1 : 0;
  const trembleX = trembleAmp > 0 ? Math.sin(timeSec * 58) * trembleAmp : 0;
  const trembleY = trembleAmp > 0 ? Math.cos(timeSec * 49) * trembleAmp * 0.65 : 0;

  // Compute athletic squash-and-stretch and coil offset when aiming
  let coilX = 0;
  let coilY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let bodyTilt = 0;

  if (aim.active && aim.valid) {
    const p = clamp(aim.power, 0, 1);
    const speed = Math.hypot(aim.launchVx, aim.launchVy) || 1;
    const nx = aim.launchVx / speed;
    const nyScreen = -aim.launchVy / speed; // world +vy is screen -y
    coilX = -nx * (5 + p * 8);
    coilY = -nyScreen * (5 + p * 8);
    scaleX = 1 + p * 0.12;
    scaleY = 1 - p * 0.14;
    bodyTilt = clamp(nx * 0.26, -0.32, 0.32);
  } else if (climber.state === 'airborne') {
    const speed = Math.hypot(climber.vx, climber.vy);
    const stretch = clamp(speed / 740, 0, 0.16);
    scaleX = 1 - stretch * 0.42;
    scaleY = 1 + stretch;
    bodyTilt = clamp(climber.vx / 480, -0.45, 0.45);
  } else if (climber.state === 'falling' || climber.state === 'rope_catch') {
    bodyTilt = climber.rotation;
  } else if (climber.state === 'hanging') {
    const breath = Math.sin(timeSec * 3.1) * 1.1;
    coilY = breath;
    bodyTilt = climber.facing * 0.05;
  } else if (climber.state === 'summit') {
    coilY = -Math.abs(Math.sin(timeSec * 5.2)) * 3.5;
  }

  const torsoOffsetY =
    climber.state === 'hanging' || climber.state === 'aiming'
      ? 11
      : climber.state === 'summit'
      ? -8
      : 0;

  const cx = baseX + coilX + trembleX;
  const cy = baseY + torsoOffsetY + coilY + trembleY;

  // 1. Dynamic safety rope (behind climber, with its own wall shadow)
  if (checkpointHold) {
    drawDynamicRope(ctx, checkpointHold, cx, cy + 8, climber, style, timeSec, worldToScreenY);
  }

  // 2. Chalk aura glow on combo >= 2
  if (climber.combo >= 2) {
    const comboPower = clamp((climber.combo - 1) / 5, 0.25, 1);
    const pulse = 1 + Math.sin(timeSec * 7.5) * 0.1;
    const auraR = (25 + comboPower * 12) * pulse;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
    grad.addColorStop(0.55, 'rgba(248, 250, 252, 0.20)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0)');
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting chalk motes
    ctx.fillStyle = style.chalkColor;
    for (let i = 0; i < 3; i++) {
      const a = timeSec * 4.2 + (i * Math.PI * 2) / 3;
      const mx = cx + Math.cos(a) * (17 + comboPower * 6);
      const my = cy + Math.sin(a) * (15 + comboPower * 5);
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(mx, my, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Diegetic circular stamina gauge centered smoothly around climber
  drawDiegeticStaminaRing(ctx, cx, cy, climber, currentHold, timeSec);

  // Determine facing direction cleanly
  const facing: -1 | 1 =
    aim.active && aim.valid && Math.abs(aim.launchVx) > 25
      ? aim.launchVx >= 0
        ? 1
        : -1
      : climber.state === 'airborne' && Math.abs(climber.vx) > 25
      ? climber.vx >= 0
        ? 1
        : -1
      : climber.facing;

  const isTumbling = climber.state === 'falling' || climber.state === 'rope_catch';
  const appliedTilt = isTumbling ? bodyTilt : bodyTilt * 0.55;

  const shoulderL: Vec2 = { x: -5.6, y: -5.6 };
  const shoulderR: Vec2 = { x: 5.6, y: -5.6 };
  const hipL: Vec2 = { x: -4.1, y: 7.4 };
  const hipR: Vec2 = { x: 4.1, y: 7.4 };
  const neck: Vec2 = { x: 0, y: -9.5 };
  const headCenter: Vec2 = { x: facing * 1.0, y: -15.6 };

  // Compute athletic hand & foot local targets across every climbing phase
  let handTargetL: Vec2;
  let handTargetR: Vec2;
  let footTargetL: Vec2;
  let footTargetR: Vec2;
  let shoeAngleL = -0.18;
  let shoeAngleR = 0.18;
  let shoeDirL: -1 | 1 = -1;
  let shoeDirR: -1 | 1 = 1;
  let isGrippingHold = false;

  if ((climber.state === 'hanging' || climber.state === 'aiming') && currentHold) {
    isGrippingHold = true;

    // Lock hands accurately onto the hold's top lip in climber-local space (immune to coil/tilt/scale drift)
    const holdRelX = currentHold.x - cx;
    const holdRelY = worldToScreenY(currentHold.y) - cy;
    const gripSpan = clamp(currentHold.radius * 0.56, 3.8, 11.5);
    const gripTopY = holdRelY - clamp(currentHold.radius * 0.28, 2.2, 5.2);

    // Subtle natural asymmetric hand placement (one hand slightly higher on wide/crack holds)
    const staggerY = currentHold.radius >= 12 ? facing * 1.1 : 0;
    handTargetL = screenOffsetToLocal(
      holdRelX - gripSpan,
      gripTopY + staggerY,
      appliedTilt,
      scaleX,
      scaleY
    );
    handTargetR = screenOffsetToLocal(
      holdRelX + gripSpan,
      gripTopY - staggerY,
      appliedTilt,
      scaleX,
      scaleY
    );

    // Detect real lower rock footholds to plant climbing shoes on
    const footholds = findFootholds(climber, holds, cx, cy, worldToScreenY);
    const breathShift = Math.sin(timeSec * 2.6) * 0.55;

    if (aim.active && aim.valid) {
      // Pre-jump spring-load: push-off foot plants firmly low & opposite launch dir;
      // lead foot high-steps & tucks tight ready to explode upward
      const p = clamp(aim.power, 0, 1);
      const aimSpeed = Math.hypot(aim.launchVx, aim.launchVy) || 1;
      const nx = aim.launchVx / aimSpeed;
      const launchRight = nx >= 0;

      // Default coiled spring targets
      const pushFootX = launchRight ? -9.5 - p * 2.4 : 9.5 + p * 2.4;
      const pushFootY = 20.5 - p * 3.0;
      const leadFootX = launchRight ? 7.8 + p * 1.4 : -7.8 - p * 1.4;
      const leadFootY = 14.5 - p * 3.2;

      footTargetL = launchRight
        ? { x: pushFootX, y: pushFootY }
        : { x: leadFootX, y: leadFootY };
      footTargetR = launchRight
        ? { x: leadFootX, y: leadFootY }
        : { x: pushFootX, y: pushFootY };

      // Keep push-off foot locked onto a real foothold if available
      if (launchRight && footholds.left) {
        const localF = screenOffsetToLocal(
          footholds.left.x - cx,
          worldToScreenY(footholds.left.y) - footholds.left.radius * 0.42 - cy,
          appliedTilt,
          scaleX,
          scaleY
        );
        footTargetL = {
          x: clamp(localF.x, -15, -3),
          y: clamp(localF.y, 13, 24),
        };
      } else if (!launchRight && footholds.right) {
        const localF = screenOffsetToLocal(
          footholds.right.x - cx,
          worldToScreenY(footholds.right.y) - footholds.right.radius * 0.42 - cy,
          appliedTilt,
          scaleX,
          scaleY
        );
        footTargetR = {
          x: clamp(localF.x, 3, 15),
          y: clamp(localF.y, 13, 24),
        };
      }

      // Angle shoes to press edges firmly into the wall
      shoeDirL = -1;
      shoeDirR = 1;
      shoeAngleL = launchRight ? 0.14 : -0.26;
      shoeAngleR = launchRight ? 0.26 : -0.14;
    } else {
      // Resting/observing climbing stance: plant on real lower holds when present,
      // otherwise use an athletic asymmetric edging/flagging stance
      const tiredDrop = isLowStamina ? 2.2 : 0;

      if (footholds.left) {
        const localL = screenOffsetToLocal(
          footholds.left.x - cx,
          worldToScreenY(footholds.left.y) - footholds.left.radius * 0.42 - cy,
          appliedTilt,
          scaleX,
          scaleY
        );
        footTargetL = {
          x: clamp(localL.x, -15, -3),
          y: clamp(localL.y, 13, 24.5),
        };
      } else {
        // Asymmetric frog/flagging stance depending on facing direction
        footTargetL =
          facing >= 0
            ? { x: -8.8, y: 19.8 + tiredDrop + breathShift }
            : { x: -7.8, y: 16.0 + tiredDrop * 0.6 + breathShift };
      }

      if (footholds.right) {
        const localR = screenOffsetToLocal(
          footholds.right.x - cx,
          worldToScreenY(footholds.right.y) - footholds.right.radius * 0.42 - cy,
          appliedTilt,
          scaleX,
          scaleY
        );
        footTargetR = {
          x: clamp(localR.x, 3, 15),
          y: clamp(localR.y, 13, 24.5),
        };
      } else {
        footTargetR =
          facing >= 0
            ? { x: 7.8, y: 16.0 + tiredDrop * 0.6 - breathShift * 0.5 }
            : { x: 8.8, y: 19.8 + tiredDrop - breathShift * 0.5 };
      }

      shoeDirL = -1;
      shoeDirR = 1;
      shoeAngleL = footTargetL.y < 17.5 ? -0.22 : 0.10;
      shoeAngleR = footTargetR.y < 17.5 ? 0.22 : -0.10;
    }
  } else if (climber.state === 'airborne') {
    // 3-phase dyno kinematics:
    // 1) Explosive push-off extension (airTime < 0.17s, rising)
    // 2) Athletic mid-air flight & hold reach
    // 3) Descent & two-hand wall-catch preparation
    const speed = Math.hypot(climber.vx, climber.vy) || 1;
    const velDirX = climber.vx / speed;
    const velDirYScreen = -climber.vy / speed;
    const launchPhase = climber.vy > 40 ? clamp(1 - climber.airTime / 0.17, 0, 1) : 0;
    const descentPhase = clamp((-climber.vy - 45) / 220, 0, 1);

    const reachHold = findNearestReachHold(climber, holds);
    const targetWorld = climber.reachTarget ?? (reachHold ? { x: reachHold.x, y: reachHold.y } : null);

    // Lead hand target: reach cleanly toward nearest hold in local space, or drive along launch arc
    let leadHand: Vec2;
    if (targetWorld && launchPhase < 0.55) {
      const localReach = screenOffsetToLocal(
        targetWorld.x - cx,
        worldToScreenY(targetWorld.y) - cy,
        appliedTilt,
        scaleX,
        scaleY
      );
      leadHand = {
        x: clamp(localReach.x, -18.5, 18.5),
        y: clamp(localReach.y, -21, 6),
      };
    } else {
      leadHand = {
        x: clamp(velDirX * 14 + facing * 4, -17, 17),
        y: clamp(velDirYScreen * 16 - 8, -21, -4),
      };
    }

    // Trailing hand: drives upward during explosive takeoff, balances mid-flight, reaches up on descent
    const trailLaunch: Vec2 = {
      x: clamp(velDirX * 10 - facing * 4.5, -16, 16),
      y: clamp(velDirYScreen * 14 - 7, -19.5, -5),
    };
    const trailFlight: Vec2 = {
      x: -facing * 10.5,
      y: -9.5 - descentPhase * 7.5 + clamp(-climber.vy * 0.012, -4, 5),
    };
    const trailHand: Vec2 = {
      x: lerp(trailFlight.x, trailLaunch.x, launchPhase),
      y: lerp(trailFlight.y, trailLaunch.y, launchPhase),
    };

    if (facing >= 0) {
      handTargetR = leadHand;
      handTargetL = trailHand;
    } else {
      handTargetL = leadHand;
      handTargetR = trailHand;
    }

    // Feet: triple-extension push-off at takeoff -> athletic stride/tuck at apex -> wall-brace on descent
    const pushExtX = clamp(-velDirX * 9.5, -10, 10);
    const pushExtY = 25.5; // full straight-leg extension opposite launch

    // Mid-air athletic dyno stride (lead knee tucked high, trailing leg swept slightly back)
    const leadFlightFoot: Vec2 = {
      x: facing * 6.8,
      y: 13.0 + descentPhase * 5.2,
    };
    const trailFlightFoot: Vec2 = {
      x: -facing * 8.6,
      y: 20.5 + descentPhase * 2.0,
    };

    const leadFoot: Vec2 = {
      x: lerp(leadFlightFoot.x, pushExtX + facing * 3.5, launchPhase),
      y: lerp(leadFlightFoot.y, pushExtY - 2.0, launchPhase),
    };
    const trailFoot: Vec2 = {
      x: lerp(trailFlightFoot.x, pushExtX - facing * 3.5, launchPhase),
      y: lerp(trailFlightFoot.y, pushExtY, launchPhase),
    };

    if (facing >= 0) {
      footTargetR = leadFoot;
      footTargetL = trailFoot;
    } else {
      footTargetL = leadFoot;
      footTargetR = trailFoot;
    }

    // Point toes downward/backward during explosive push-off, forward-down during flight
    shoeDirL = facing;
    shoeDirR = facing;
    shoeAngleL = facing * (0.45 * launchPhase + 0.18 * (1 - launchPhase));
    shoeAngleR = facing * (0.35 * launchPhase + 0.08 * (1 - launchPhase));
  } else if (climber.state === 'summit') {
    const cheer = Math.sin(timeSec * 7.5) * 2.2;
    handTargetL = { x: -13.5, y: -20.5 + cheer };
    handTargetR = { x: 13.5, y: -20.5 - cheer };
    footTargetL = { x: -7.5, y: 22.0 };
    footTargetR = { x: 7.5, y: 22.0 };
    shoeDirL = -1;
    shoeDirR = 1;
    shoeAngleL = -0.06;
    shoeAngleR = 0.06;
  } else {
    // Falling or rope_catch
    const isCatch = climber.state === 'rope_catch';
    const flail = isCatch ? Math.sin(timeSec * 12) * 0.45 : Math.sin(timeSec * 22);
    handTargetL = { x: -13.5 + flail * 4, y: -13.5 - flail * 5 };
    handTargetR = { x: 13.5 - flail * 4, y: -13.5 + flail * 5 };
    footTargetL = { x: -9.5 - flail * 3, y: 18.5 + flail * 4 };
    footTargetR = { x: 9.5 + flail * 3, y: 18.5 - flail * 4 };
    shoeDirL = -1;
    shoeDirR = 1;
    shoeAngleL = -0.35;
    shoeAngleR = 0.35;
  }

  // Solve 2-bone IK with anatomically correct outward knee & elbow bend directions:
  // In Canvas 2D (+y down), hip->foot bends OUTWARD with +1 for left leg and -1 for right leg.
  const legL = solveTwoBoneIK(hipL.x, hipL.y, footTargetL.x, footTargetL.y, 9.8, 9.8, 1);
  const legR = solveTwoBoneIK(hipR.x, hipR.y, footTargetR.x, footTargetR.y, 9.8, 9.8, -1);
  const armBendL = handTargetL.y > shoulderL.y + 3 ? 1 : -1;
  const armBendR = handTargetR.y > shoulderR.y + 3 ? -1 : 1;
  const armL = solveTwoBoneIK(shoulderL.x, shoulderL.y, handTargetL.x, handTargetL.y, 9.4, 9.4, armBendL);
  const armR = solveTwoBoneIK(shoulderR.x, shoulderR.y, handTargetR.x, handTargetR.y, 9.4, 9.4, armBendR);

  // 3.5. Realistic dynamic cast shadow on the cliff wall behind the climber
  // Distance from cliff grows when leaping airborne, creating authentic 3D parallax relief!
  const wallGap =
    climber.state === 'airborne'
      ? 11 + clamp(Math.sin(clamp(climber.airTime * 3.2, 0, Math.PI)) * 7, 0, 7)
      : climber.state === 'falling'
      ? 15
      : climber.state === 'aiming'
      ? 5.5 + aim.power * 2.5
      : 4.5;
  const shadowAlpha = climber.state === 'airborne' || climber.state === 'falling' ? 0.24 : 0.36;

  ctx.save();
  ctx.translate(cx + wallGap * 0.72, cy + wallGap * 0.85);
  ctx.rotate(appliedTilt);
  ctx.scale(scaleX * 1.03, scaleY * 1.03);
  ctx.fillStyle = `rgba(2, 6, 23, ${shadowAlpha.toFixed(2)})`;
  ctx.strokeStyle = `rgba(2, 6, 23, ${shadowAlpha.toFixed(2)})`;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Shadow torso & head
  ctx.beginPath();
  ctx.roundRect(-7.5, -9, 15, 18.5, 5.5);
  ctx.arc(headCenter.x, headCenter.y, 7.0, 0, Math.PI * 2);
  ctx.fill();
  // Shadow limbs
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(shoulderL.x, shoulderL.y);
  ctx.lineTo(armL.mx, armL.my);
  ctx.lineTo(armL.ex, armL.ey);
  ctx.moveTo(shoulderR.x, shoulderR.y);
  ctx.lineTo(armR.mx, armR.my);
  ctx.lineTo(armR.ex, armR.ey);
  ctx.moveTo(hipL.x, hipL.y);
  ctx.lineTo(legL.mx, legL.my);
  ctx.lineTo(legL.ex, legL.ey);
  ctx.moveTo(hipR.x, hipR.y);
  ctx.lineTo(legR.mx, legR.my);
  ctx.lineTo(legR.ex, legR.ey);
  ctx.stroke();
  ctx.restore();

  // Main climber body transform
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(appliedTilt);
  ctx.scale(scaleX, scaleY);

  // 4. Technical Alpine Daypack, stowed ice axe handle & waist chalk bag (behind torso)
  ctx.save();
  const packX = -facing * 3.8;
  // Stowed compact alpine ice axe angled behind pack
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(packX - facing * 1.5, 4.5);
  ctx.lineTo(packX - facing * 4.5, -11.5);
  ctx.stroke();
  // Ice axe pick head
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(packX - facing * 6.8, -10.8);
  ctx.lineTo(packX - facing * 2.2, -12.0);
  ctx.stroke();

  // Pack outer silhouette + sculpted ripstop shell
  ctx.fillStyle = '#0B1324';
  ctx.beginPath();
  ctx.roundRect(packX - 5.4, -7.2, 10.8, 14.4, 3.8);
  ctx.fill();
  ctx.fillStyle = style.outfitSecondary;
  ctx.beginPath();
  ctx.roundRect(packX - 4.4, -6.2, 8.8, 12.4, 3.0);
  ctx.fill();
  // Pack top lid pocket + compression strap
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(packX - 4.1, -6.0, 8.2, 3.8, 2);
  ctx.fill();
  ctx.fillStyle = style.gearAccent;
  ctx.fillRect(packX - 3.6, -1.0, 7.2, 1.8);

  // Hanging chalk bag at waist with drawstring rim
  const bagSway = Math.sin(timeSec * 5.2) * 1.4 - clamp(climber.vx * 0.01, -3, 3);
  const bagX = -facing * 4.8 + bagSway;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#0B1324';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(bagX - 2.8, 5.2, 5.6, 6.2, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = style.chalkColor;
  ctx.beginPath();
  ctx.ellipse(bagX, 5.6, 2.2, 1.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Flowing alpine scarf
  drawScarf(ctx, neck.x, neck.y, climber, aim, style.outfitAccent, timeSec);

  // 6. Tapered Anatomical Legs (technical climbing trousers, knee reinforcement, climbing shoes)
  const drawLeg = (
    hip: Vec2,
    ik: { mx: number; my: number; ex: number; ey: number },
    shoeDir: -1 | 1,
    shoeAngle: number
  ) => {
    // Upper thigh & lower calf tapered segments
    drawTaperedSegment(ctx, hip.x, hip.y, ik.mx, ik.my, 3.1, 2.4, style.outfitSecondary, true);
    drawTaperedSegment(ctx, ik.mx, ik.my, ik.ex, ik.ey, 2.35, 1.75, style.outfitSecondary, true);

    // Articulated knee reinforcement patch
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.arc(ik.mx, ik.my, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Harness leg loop strap around upper thigh
    const lx = lerp(hip.x, ik.mx, 0.32);
    const ly = lerp(hip.y, ik.my, 0.32);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(lx - 2.6, ly - 0.6);
    ctx.lineTo(lx + 2.6, ly + 0.6);
    ctx.stroke();

    // Asymmetric technical climbing shoe oriented to foothold/push-off angle
    ctx.save();
    ctx.translate(ik.ex, ik.ey + 0.6);
    ctx.rotate(shoeAngle);
    ctx.fillStyle = '#0B1324';
    ctx.beginPath();
    ctx.ellipse(shoeDir * 1.6, 0.4, 4.2, 2.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.outfitPrimary;
    ctx.beginPath();
    ctx.ellipse(shoeDir * 0.9, -0.25, 2.6, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sticky rubber toe rand pointing toward edge/wall
    ctx.fillStyle = style.gearAccent;
    ctx.beginPath();
    ctx.arc(shoeDir * 3.7, 0.45, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawLeg(hipL, legL, shoeDirL, shoeAngleL);
  drawLeg(hipR, legR, shoeDirR, shoeAngleR);

  // 7. Sculpted Technical Hardshell Jacket & Climbing Harness with swaying quickdraws
  ctx.save();
  ctx.fillStyle = 'rgba(11, 19, 36, 0.72)';
  ctx.beginPath();
  ctx.roundRect(-7.6, -9.2, 15.2, 18.8, 5.2);
  ctx.fill();

  ctx.fillStyle = style.outfitPrimary;
  ctx.beginPath();
  ctx.roundRect(-6.5, -8.3, 13.0, 16.8, 4.4);
  ctx.fill();

  // Directional sunlit jacket panel & shadowed flank
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.roundRect(-5.8, -7.6, 5.4, 15.2, 2.6);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.beginPath();
  ctx.roundRect(1.6, -7.4, 4.4, 15.0, 2.4);
  ctx.fill();

  // Shoulder reinforcement yoke & central waterproof jacket zipper seam
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.roundRect(-6.3, -8.1, 12.6, 3.6, 2.2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.46)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(facing * 1.2, -7.5);
  ctx.lineTo(facing * 1.2, 7.6);
  ctx.stroke();

  // Chest alpine zip pocket accent
  ctx.strokeStyle = style.outfitAccent;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-facing * 3.6, -2.5);
  ctx.lineTo(-facing * 1.1, -2.5);
  ctx.stroke();

  // Backpack sternum shoulder straps over jacket
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-4.4, -7.8);
  ctx.lineTo(-4.0, 4.5);
  ctx.moveTo(4.4, -7.8);
  ctx.lineTo(4.0, 4.5);
  ctx.stroke();

  // Climbing harness waist belt, belay loop & swaying miniature metallic quickdraws
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-6.7, 5.0, 13.4, 3.2);
  ctx.fillStyle = style.gearAccent;
  ctx.beginPath();
  ctx.roundRect(-1.8, 4.7, 3.6, 4.2, 1.4);
  ctx.fill();

  // Two miniature swaying metallic gear carabiners on harness side loops
  const gearSway = Math.sin(timeSec * 6.4) * 0.9 - clamp(climber.vx * 0.004, -1.8, 1.8);
  for (const side of [-1, 1]) {
    ctx.strokeStyle = side === -1 ? '#E2E8F0' : style.gearAccent;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(side * 5.2 + gearSway, 8.8, 1.4, 2.2, gearSway * 0.15, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 8. Tapered Anatomical Arms (hardshell sleeves, cuffs & chalked gripping/reaching hands)
  const drawArm = (
    shoulder: Vec2,
    ik: { mx: number; my: number; ex: number; ey: number }
  ) => {
    drawTaperedSegment(ctx, shoulder.x, shoulder.y, ik.mx, ik.my, 2.55, 2.05, style.outfitPrimary, true);
    drawTaperedSegment(ctx, ik.mx, ik.my, ik.ex, ik.ey, 2.0, 1.45, style.outfitPrimary, true);

    // Dark elastic cuff near wrist
    const cuffX = lerp(ik.mx, ik.ex, 0.84);
    const cuffY = lerp(ik.my, ik.ey, 0.84);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cuffX, cuffY, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted chalked hand: curled crimp over hold lip when gripped, open reaching fingers in air
    const forearmAngle = Math.atan2(ik.ey - ik.my, ik.ex - ik.mx);
    ctx.save();
    ctx.translate(ik.ex, ik.ey);
    if (isGrippingHold) {
      // Compact curled climbing grip clamped over rock edge
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.75, 2.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Chalked fingertip crimp bar along upper edge
      ctx.fillStyle = style.chalkColor;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.roundRect(-2.1, -1.75, 4.2, 1.55, 0.75);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      // Open reaching hand oriented along forearm/reach direction
      ctx.rotate(forearmAngle);
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(0.6, 0, 2.8, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Chalked reaching fingertips
      ctx.fillStyle = style.chalkColor;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(2.1, -0.7, 1.15, 0, Math.PI * 2);
      ctx.arc(2.4, 0.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  drawArm(shoulderL, armL);
  drawArm(shoulderR, armR);

  // 9. Detailed Head, Hair/Profile & Sculpted Ventilated Alpine Climbing Helmet + Headlamp
  ctx.save();
  // Subtle headlamp light beam cone in fog or high-altitude shadow
  const lampPower = clamp((env.fogAlpha ?? 0) * 1.1 + Math.max(0, (env.altitudeRatio ?? 0) - 0.65) * 0.75, 0, 0.9);
  if (lampPower > 0.08 && climber.state !== 'falling') {
    const lx = headCenter.x + facing * 5.2;
    const ly = headCenter.y - 2.3;
    const beamLen = 58 + lampPower * 36;
    const beamGrad = ctx.createRadialGradient(lx, ly, 2, lx + facing * beamLen * 0.45, ly - 18, beamLen);
    beamGrad.addColorStop(0, `rgba(224, 242, 254, ${(0.24 * lampPower).toFixed(3)})`);
    beamGrad.addColorStop(0.5, `rgba(186, 230, 253, ${(0.09 * lampPower).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + facing * beamLen, ly - beamLen * 0.58);
    ctx.lineTo(lx + facing * beamLen * 0.72, ly + beamLen * 0.14);
    ctx.closePath();
    ctx.fill();
  }

  // Head silhouette outline
  ctx.fillStyle = '#0B1324';
  ctx.beginPath();
  ctx.arc(headCenter.x, headCenter.y, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm shaded skin tone
  const faceGrad = ctx.createRadialGradient(
    headCenter.x - 1.5,
    headCenter.y - 1,
    1,
    headCenter.x,
    headCenter.y + 0.5,
    6.2
  );
  faceGrad.addColorStop(0, '#FFEDD5');
  faceGrad.addColorStop(0.68, '#FED7AA');
  faceGrad.addColorStop(1, '#EA9A62');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(headCenter.x, headCenter.y + 0.5, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Subtle hair tuft at back nape beneath helmet
  ctx.fillStyle = '#291D14';
  ctx.beginPath();
  ctx.arc(headCenter.x - facing * 4.2, headCenter.y + 1.2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Helmet Y-chinstrap across cheek
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(headCenter.x - facing * 1.4, headCenter.y - 1.2);
  ctx.lineTo(headCenter.x + facing * 0.5, headCenter.y + 5.2);
  ctx.stroke();

  // Expressive determined eye + brow gazing in facing/launch direction
  const eyeX = headCenter.x + facing * 2.5;
  const eyeY = headCenter.y + 0.4;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3F2A1D';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(eyeX - 1.2, eyeY - 1.6);
  ctx.lineTo(eyeX + 1.4, eyeY - 1.3);
  ctx.stroke();

  // Sculpted climbing helmet shell with 3D specular dome
  const helmetGrad = ctx.createRadialGradient(
    headCenter.x - 2.2,
    headCenter.y - 5.2,
    1,
    headCenter.x,
    headCenter.y - 1.2,
    7.2
  );
  helmetGrad.addColorStop(0, '#FFFFFF');
  helmetGrad.addColorStop(0.65, '#E2E8F0');
  helmetGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(headCenter.x, headCenter.y - 1.2, 6.5, Math.PI * 1.03, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0B1324';
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // Helmet side ventilation slots
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(headCenter.x - 3.2, headCenter.y - 5.1, 2.2, 1.1);
  ctx.fillRect(headCenter.x + 0.6, headCenter.y - 5.1, 2.2, 1.1);

  // Helmet headlamp elastic band + LED housing
  ctx.fillStyle = style.gearAccent;
  ctx.beginPath();
  ctx.roundRect(headCenter.x - 6.1, headCenter.y - 3.2, 12.2, 2.0, 1);
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(headCenter.x + facing * 3.1, headCenter.y - 3.7, facing * 2.8, 2.8, 0.9);
  ctx.fill();

  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.arc(headCenter.x + facing * 4.8, headCenter.y - 2.3, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 9.5. Cold high-altitude breath vapor puff
  const breathStrength = clamp(((env.altitudeRatio ?? 0) - 0.38) * 1.6, 0, 1);
  if (breathStrength > 0.05 && climber.state !== 'falling') {
    drawColdBreathPuff(ctx, headCenter.x + facing * 4.5, headCenter.y + 2.4, facing, timeSec, breathStrength);
  }

  // 10. Low-stamina animated sweat droplets around brow
  if (isLowStamina) {
    drawSweatDrops(ctx, headCenter.x, headCenter.y, climber.stamina, timeSec);
  }

  ctx.restore();
}
