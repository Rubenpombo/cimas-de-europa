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
  let bestDist = 140;
  for (let i = 0; i < holds.length; i++) {
    const h = holds[i];
    if (h.id === climber.currentHoldId) continue;
    // Favor holds ahead/above slightly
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

  // Midpoint with catenary sag when slack, or slight elastic twang when catching a fall
  const midX = (ax + harnessX) * 0.5;
  const midY = (ay + harnessY) * 0.5;
  let sagY = isTaut ? 4 : Math.min(54, 14 + dist * 0.14);
  let swayX = isTaut
    ? Math.sin(timeSec * 52) * 3.5
    : Math.sin(timeSec * 2.4) * 5 + clamp(-climber.vx * 0.03, -14, 14);

  if (climber.state === 'falling' && !isTaut) {
    sagY *= 0.65;
  }

  ctx.save();
  ctx.lineCap = 'round';

  // Soft dark rope shadow for legibility against bright snow/sky
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(midX + swayX, midY + sagY + 1.5, harnessX, harnessY);
  ctx.stroke();

  // Main dynamic climbing rope sheath
  ctx.strokeStyle = isTaut ? '#FDE047' : style.gearAccent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(midX + swayX, midY + sagY, harnessX, harnessY);
  ctx.stroke();

  // Subtle braided pattern dash
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(midX + swayX, midY + sagY, harnessX, harnessY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Quickdraw/carabiner flash at anchor when taut
  if (isTaut) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 8 + Math.sin(timeSec * 30) * 2, 0, Math.PI * 2);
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
  const radius = 26 * pulse;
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
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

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
    const size = 2.6 * (1 - phase * 0.3);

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

function drawScarf(
  ctx: CanvasRenderingContext2D,
  neckX: number,
  neckY: number,
  climber: Climber,
  aim: DragAimState,
  accentColor: string,
  timeSec: number
): void {
  // Trailing direction opposes climber velocity + gentle alpine breeze
  let trailX = -climber.facing * 12 - clamp(climber.vx * 0.045, -18, 18);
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
  const p3x = neckX + trailX * 1.35;
  const p3y = neckY + trailY * 1.15 + wave1;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Scarf dark rim for crisp silhouette
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(neckX, neckY);
  ctx.bezierCurveTo(p1x, p1y, p2x, p2y, p3x, p3y);
  ctx.stroke();

  // Main scarf ribbon
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(neckX, neckY);
  ctx.bezierCurveTo(p1x, p1y, p2x, p2y, p3x, p3y);
  ctx.stroke();

  // Collar wrap around neck
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(neckX - 5.5, neckY - 2.5, 11, 4.6, 2.2);
  ctx.fill();

  ctx.restore();
}

/**
 * Renders the stylized, expressive articulated climber with 2-segment IK limbs,
 * flowing alpine scarf, dynamic checkpoint rope, combo chalk aura,
 * low-stamina tremble/sweat, and diegetic circular stamina arc.
 */
export function drawClimber(
  ctx: CanvasRenderingContext2D,
  climber: Climber,
  aim: DragAimState,
  holds: Hold[],
  style: ClimberVisualStyle,
  timeSec: number,
  worldToScreenY: (worldY: number) => number
): void {
  const baseX = climber.x;
  const baseY = worldToScreenY(climber.y);
  const currentHold = findHoldById(holds, climber.currentHoldId);
  const checkpointHold = findHoldById(holds, climber.lastCheckpointHoldId);

  const isLowStamina = climber.stamina < 28 && climber.state !== 'summit';
  const trembleAmp = isLowStamina ? clamp((28 - climber.stamina) / 28, 0.25, 1) * 2.1 : 0;
  const trembleX = trembleAmp > 0 ? Math.sin(timeSec * 58) * trembleAmp : 0;
  const trembleY = trembleAmp > 0 ? Math.cos(timeSec * 49) * trembleAmp * 0.65 : 0;

  // Compute squash-and-stretch and coil offset when aiming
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
    // Pull body gently opposite to launch vector like a coiled spring
    coilX = -nx * (5 + p * 8);
    coilY = -nyScreen * (5 + p * 8);
    scaleX = 1 + p * 0.14;
    scaleY = 1 - p * 0.16;
    bodyTilt = clamp(nx * 0.26, -0.32, 0.32);
  } else if (climber.state === 'airborne') {
    const speed = Math.hypot(climber.vx, climber.vy);
    const stretch = clamp(speed / 720, 0, 0.18);
    scaleX = 1 - stretch * 0.45;
    scaleY = 1 + stretch;
    bodyTilt = clamp(climber.vx / 480, -0.45, 0.45);
  } else if (climber.state === 'falling' || climber.state === 'rope_catch') {
    bodyTilt = climber.rotation;
  } else if (climber.state === 'hanging') {
    // Gentle organic breathing cycle
    const breath = Math.sin(timeSec * 3.1) * 1.1;
    coilY = breath;
    bodyTilt = climber.facing * 0.05;
  } else if (climber.state === 'summit') {
    coilY = -Math.abs(Math.sin(timeSec * 5.2)) * 3.5;
  }

  // Body center anchor (torso slightly below hand/hold center when hanging)
  const torsoOffsetY =
    climber.state === 'hanging' || climber.state === 'aiming'
      ? 11
      : climber.state === 'summit'
      ? -8
      : 0;

  const cx = baseX + coilX + trembleX;
  const cy = baseY + torsoOffsetY + coilY + trembleY;

  // 1. Dynamic safety rope (behind climber)
  if (checkpointHold) {
    drawDynamicRope(ctx, checkpointHold, cx, cy + 8, climber, style, timeSec, worldToScreenY);
  }

  // 2. Chalk aura glow on combo >= 2
  if (climber.combo >= 2) {
    const comboPower = clamp((climber.combo - 1) / 5, 0.25, 1);
    const pulse = 1 + Math.sin(timeSec * 7.5) * 0.1;
    const auraR = (24 + comboPower * 12) * pulse;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
    grad.addColorStop(0.55, 'rgba(248, 250, 252, 0.22)');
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
      ctx.arc(mx, my, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Diegetic circular stamina arc centered smoothly around climber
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

  // Compute limb targets in world-screen space (relative to cx, cy before rotation for tumbling)
  const isTumbling = climber.state === 'falling' || climber.state === 'rope_catch';

  ctx.save();
  ctx.translate(cx, cy);
  if (isTumbling) {
    ctx.rotate(bodyTilt);
  } else {
    ctx.rotate(bodyTilt * 0.55);
  }
  ctx.scale(scaleX, scaleY);

  const shoulderL: Vec2 = { x: -5.5, y: -5.5 };
  const shoulderR: Vec2 = { x: 5.5, y: -5.5 };
  const hipL: Vec2 = { x: -4.2, y: 7.5 };
  const hipR: Vec2 = { x: 4.2, y: 7.5 };
  const neck: Vec2 = { x: 0, y: -9.5 };
  const headCenter: Vec2 = { x: facing * 1.0, y: -15.5 };

  // Compute hand & foot local targets
  let handTargetL: Vec2;
  let handTargetR: Vec2;
  let footTargetL: Vec2;
  let footTargetR: Vec2;

  if ((climber.state === 'hanging' || climber.state === 'aiming') && currentHold) {
    const holdRelX = currentHold.x - cx;
    const holdRelY = worldToScreenY(currentHold.y) - cy;
    const gripSpan = Math.min(currentHold.radius * 0.55, 11);
    const gripY = holdRelY - Math.min(currentHold.radius * 0.18, 4);

    handTargetL = { x: holdRelX - gripSpan, y: gripY };
    handTargetR = { x: holdRelX + gripSpan, y: gripY };

    const crouch = aim.active && aim.valid ? aim.power * 6.5 : 0;
    footTargetL = {
      x: -8 - crouch * 0.45,
      y: 20 - crouch * 0.75 + Math.sin(timeSec * 3.1) * 0.6,
    };
    footTargetR = {
      x: 8 + crouch * 0.45,
      y: 17 - crouch * 0.85,
    };
  } else if (climber.state === 'airborne') {
    const reachHold = findNearestReachHold(climber, holds);
    let rx = facing * 12;
    let ry = -18;
    if (climber.reachTarget) {
      rx = clamp(climber.reachTarget.x - cx, -20, 20);
      ry = clamp(worldToScreenY(climber.reachTarget.y) - cy, -22, 10);
    } else if (reachHold) {
      rx = clamp(reachHold.x - cx, -20, 20);
      ry = clamp(worldToScreenY(reachHold.y) - cy, -22, 10);
    }

    // Lead hand reaches toward next hold; trailing hand balances
    if (facing >= 0) {
      handTargetR = { x: rx, y: ry };
      handTargetL = { x: -11, y: -10 + clamp(-climber.vy * 0.015, -6, 6) };
    } else {
      handTargetL = { x: rx, y: ry };
      handTargetR = { x: 11, y: -10 + clamp(-climber.vy * 0.015, -6, 6) };
    }

    // Dynamic tucked athletic leap legs
    const tuck = clamp(climber.vy / 480, -0.5, 1);
    footTargetL = { x: -7 - facing * 4, y: 18 - tuck * 4 };
    footTargetR = { x: 7 - facing * 2, y: 15 - tuck * 6 };
  } else if (climber.state === 'summit') {
    // Triumphant victory V-arms!
    const cheer = Math.sin(timeSec * 7.5) * 2.2;
    handTargetL = { x: -14, y: -21 + cheer };
    handTargetR = { x: 14, y: -21 - cheer };
    footTargetL = { x: -7.5, y: 21 };
    footTargetR = { x: 7.5, y: 21 };
  } else {
    // Falling / rope catch flailing
    const flail = Math.sin(timeSec * 22);
    handTargetL = { x: -14 + flail * 4, y: -14 - flail * 5 };
    handTargetR = { x: 14 - flail * 4, y: -14 + flail * 5 };
    footTargetL = { x: -9 - flail * 3, y: 17 + flail * 4 };
    footTargetR = { x: 9 + flail * 3, y: 17 - flail * 4 };
  }

  // Solve 2-bone IK for legs & arms
  const legL = solveTwoBoneIK(hipL.x, hipL.y, footTargetL.x, footTargetL.y, 9.5, 9.5, -1);
  const legR = solveTwoBoneIK(hipR.x, hipR.y, footTargetR.x, footTargetR.y, 9.5, 9.5, 1);
  const armL = solveTwoBoneIK(shoulderL.x, shoulderL.y, handTargetL.x, handTargetL.y, 9.2, 9.2, -1);
  const armR = solveTwoBoneIK(shoulderR.x, shoulderR.y, handTargetR.x, handTargetR.y, 9.2, 9.2, 1);

  // 4. Backpack & chalk bag (behind torso)
  ctx.save();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-facing * 3.5 - 5.2, -6.5, 10.4, 13.5, 3.8);
  ctx.fill();
  ctx.fillStyle = style.outfitSecondary;
  ctx.beginPath();
  ctx.roundRect(-facing * 3.5 - 4.2, -5.5, 8.4, 11.5, 3);
  ctx.fill();
  // Pack gear stripe
  ctx.fillStyle = style.gearAccent;
  ctx.fillRect(-facing * 3.5 - 3.4, -1.2, 6.8, 2.0);

  // Hanging chalk bag at waist
  const bagSway = Math.sin(timeSec * 5.2) * 1.4 - clamp(climber.vx * 0.01, -3, 3);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-facing * 4.5 + bagSway - 2.6, 5.2, 5.2, 5.8, 2.2);
  ctx.fill();
  ctx.fillStyle = style.chalkColor;
  ctx.beginPath();
  ctx.arc(-facing * 4.5 + bagSway, 5.8, 2.1, 0, Math.PI);
  ctx.fill();
  ctx.restore();

  // 5. Flowing alpine scarf (trails gracefully behind shoulders)
  drawScarf(ctx, neck.x, neck.y, climber, aim, style.outfitAccent, timeSec);

  // 6. Legs (climbing trousers + rubber-toed alpine shoes)
  const drawLeg = (
    hip: Vec2,
    ik: { mx: number; my: number; ex: number; ey: number }
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Dark outline
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(ik.mx, ik.my);
    ctx.lineTo(ik.ex, ik.ey);
    ctx.stroke();

    // Pant fabric
    ctx.strokeStyle = style.outfitSecondary;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(ik.mx, ik.my);
    ctx.lineTo(ik.ex, ik.ey);
    ctx.stroke();

    // Climbing shoe with bright rubber rand
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(ik.ex + facing * 1.2, ik.ey + 1.0, 3.8, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.gearAccent;
    ctx.beginPath();
    ctx.arc(ik.ex + facing * 3.0, ik.ey + 1.0, 1.5, 0, Math.PI * 2);
    ctx.fill();
  };

  drawLeg(hipL, legL);
  drawLeg(hipR, legR);

  // 7. Torso jacket & climbing harness
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.roundRect(-7.6, -9.2, 15.2, 18.6, 5.4);
  ctx.fill();

  ctx.fillStyle = style.outfitPrimary;
  ctx.beginPath();
  ctx.roundRect(-6.4, -8.2, 12.8, 16.6, 4.6);
  ctx.fill();

  // Jacket subtle sunlit side panel for Monument Valley crispness
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(facing >= 0 ? 0.4 : -5.6, -7.4, 5.2, 14.8, 3);
  ctx.fill();

  // Climbing harness belt & gear loops
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-6.6, 5.2, 13.2, 3.0);
  ctx.fillStyle = style.gearAccent;
  ctx.fillRect(-2.0, 5.4, 4.0, 2.4);
  ctx.restore();

  // 8. Arms (jacket sleeves + chalk-dusted hands)
  const drawArm = (
    shoulder: Vec2,
    ik: { mx: number; my: number; ex: number; ey: number }
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(ik.mx, ik.my);
    ctx.lineTo(ik.ex, ik.ey);
    ctx.stroke();

    ctx.strokeStyle = style.outfitPrimary;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(ik.mx, ik.my);
    ctx.lineTo(ik.ex, ik.ey);
    ctx.stroke();

    // Chalked hand grip
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.arc(ik.ex, ik.ey, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Chalk dust fingertip coating
    ctx.fillStyle = style.chalkColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(ik.ex, ik.ey - 0.6, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  drawArm(shoulderL, armL);
  drawArm(shoulderR, armR);

  // 9. Head + Stylized Alpine Helmet
  ctx.save();
  // Head outline
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(headCenter.x, headCenter.y, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm stylized face
  ctx.fillStyle = '#FED7AA';
  ctx.beginPath();
  ctx.arc(headCenter.x, headCenter.y + 0.5, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Expressive determined eyes gazing in facing/launch direction
  const eyeX = headCenter.x + facing * 2.4;
  const eyeY = headCenter.y + 0.4;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Climbing helmet dome
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(headCenter.x, headCenter.y - 1.2, 6.4, Math.PI * 1.04, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();

  // Helmet color stripe + headlamp bezel
  ctx.fillStyle = style.gearAccent;
  ctx.beginPath();
  ctx.roundRect(headCenter.x - 6.0, headCenter.y - 3.1, 12.0, 2.1, 1);
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(headCenter.x + facing * 4.5, headCenter.y - 2.3, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 10. Low-stamina animated sweat droplets around brow
  if (isLowStamina) {
    drawSweatDrops(ctx, headCenter.x, headCenter.y, climber.stamina, timeSec);
  }

  ctx.restore();
}
