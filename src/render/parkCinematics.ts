import type { ActiveCinematicRenderState } from '../core/cinematics';
import { clamp, lerp } from '../core/physics';
import { hexWithAlpha } from './mountainArt';

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Dibuja la coreografía atmosférica y simbólica exclusiva de cada parque natural / cumbre.
 * Ligero (Canvas 2D vectorial puro), 60 fps y sin dependencias externas.
 */
function drawParkAtmosphereMotif(
  ctx: CanvasRenderingContext2D,
  cin: ActiveCinematicRenderState,
  viewWidth: number,
  viewHeight: number,
  alpha: number
): void {
  const p = cin.progress;
  const t = cin.elapsedSec;
  const isSummit = cin.kind === 'first_summit';

  ctx.save();
  switch (cin.motif) {
    case 'serrated_monastery': {
      // Montserrat: golden Mediterranean morning shafts + Benedictine cloister arch filigree + soaring bird
      const sunX = viewWidth * 0.84;
      const sunY = viewHeight * 0.12;
      for (let i = 0; i < 4; i++) {
        const a = 0.08 + 0.05 * Math.sin(t * 2.2 + i);
        ctx.fillStyle = hexWithAlpha(cin.secondaryGlow, a * alpha);
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(viewWidth * (0.05 + i * 0.22), viewHeight * 0.78);
        ctx.lineTo(viewWidth * (0.16 + i * 0.22), viewHeight * 0.78);
        ctx.closePath();
        ctx.fill();
      }
      // Delicate soaring Bonelli's eagle / wallcreeper silhouette crossing skyline
      const bx = lerp(-24, viewWidth + 24, clamp(p * 1.15, 0, 1));
      const by = viewHeight * 0.22 - Math.sin(p * Math.PI) * 28;
      const flap = Math.sin(t * 11) * 5;
      ctx.strokeStyle = hexWithAlpha('#f8fafc', 0.72 * alpha);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + flap);
      ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 5, bx + 12, by + flap);
      ctx.stroke();
      break;
    }

    case 'guadarrama_mist': {
      // Peñalara: soft pearl-lilac mist curtains parting diagonally to unveil the granite cirque
      const part = easeOutCubic(clamp(p / 0.85, 0, 1));
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const offset = dir * part * viewWidth * 0.42;
        const cx = viewWidth * 0.5 + offset + dir * (i * 18);
        const cy = viewHeight * (0.26 + i * 0.14);
        const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 175);
        grad.addColorStop(0, hexWithAlpha(cin.secondaryGlow, 0.34 * alpha * (1 - part * 0.45)));
        grad.addColorStop(1, hexWithAlpha(cin.secondaryGlow, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 175, 58, dir * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle glacial lagoon shimmer ripples near lower third
      ctx.strokeStyle = hexWithAlpha('#e0f2fe', 0.32 * alpha);
      ctx.lineWidth = 1.3;
      for (let r = 0; r < 3; r++) {
        const ry = viewHeight * 0.76 + r * 9;
        const rw = 52 + r * 26 + Math.sin(t * 3 + r) * 6;
        ctx.beginPath();
        ctx.moveTo(viewWidth * 0.5 - rw, ry);
        ctx.lineTo(viewWidth * 0.5 + rw, ry);
        ctx.stroke();
      }
      break;
    }

    case 'highland_squall': {
      // Ben Nevis: diagonal Atlantic rain streaks parting into a warm emerald-gold Highland sunbreak
      const clear = clamp((p - 0.3) / 0.65, 0, 1);
      const rainAlpha = (1 - clear * 0.78) * 0.34 * alpha;
      if (rainAlpha > 0.02) {
        ctx.strokeStyle = `rgba(203, 213, 225, ${rainAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i < 24; i++) {
          const rx = ((i * 53 + t * 180) % (viewWidth + 60)) - 30;
          const ry = ((i * 89 + t * 440) % (viewHeight + 60)) - 30;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 12, ry + 26);
        }
        ctx.stroke();
      }
      // Golden sunbeam breaking through clouds
      if (clear > 0.05) {
        const beam = ctx.createRadialGradient(
          viewWidth * 0.5,
          viewHeight * 0.15,
          10,
          viewWidth * 0.5,
          viewHeight * 0.28,
          viewWidth * 0.85
        );
        beam.addColorStop(0, hexWithAlpha(cin.secondaryGlow, 0.36 * clear * alpha));
        beam.addColorStop(1, hexWithAlpha(cin.secondaryGlow, 0));
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      }
      break;
    }

    case 'teide_cloudsea': {
      // Teide: iconic Canary trade-wind "mar de nubes" rolling below + rising sulfur-amber thermals
      const cloudY = viewHeight * 0.72;
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 92 + t * 22 * (i % 2 === 0 ? 1 : -0.7)) % (viewWidth + 140)) - 70;
        const cy = cloudY + (i % 2) * 18;
        const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 96);
        cg.addColorStop(0, `rgba(248, 250, 252, ${(0.34 * alpha).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(248, 250, 252, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 96, 34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Rising amber volcanic thermal ribbons
      ctx.strokeStyle = hexWithAlpha(cin.secondaryGlow, 0.45 * alpha);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        const tx = viewWidth * (0.2 + k * 0.2);
        const baseY = viewHeight * 0.82 - ((t * 95 + k * 55) % (viewHeight * 0.58));
        ctx.beginPath();
        ctx.moveTo(tx, baseY);
        ctx.quadraticCurveTo(tx + Math.sin(t * 5 + k) * 14, baseY - 24, tx, baseY - 48);
        ctx.stroke();
      }
      break;
    }

    case 'sierra_solana': {
      // Mulhacén: blazing Andalusian sun corona + sparkling meltwater glints
      const sx = viewWidth * 0.78;
      const sy = viewHeight * 0.16;
      const rad = lerp(60, 240, easeOutCubic(p));
      const sun = ctx.createRadialGradient(sx, sy, 8, sx, sy, rad);
      sun.addColorStop(0, `rgba(255, 251, 235, ${(0.55 * alpha).toFixed(3)})`);
      sun.addColorStop(0.35, hexWithAlpha(cin.secondaryGlow, 0.28 * alpha));
      sun.addColorStop(1, hexWithAlpha(cin.secondaryGlow, 0));
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // Crisp meltwater crystal star glints
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.75 * alpha).toFixed(2)})`;
      for (let i = 0; i < 9; i++) {
        const gx = ((i * 73 + 28) % (viewWidth - 40)) + 20;
        const gy = viewHeight * (0.22 + (i % 4) * 0.14);
        const s = 2.5 + Math.max(0, Math.sin(t * 7 + i * 1.3)) * 4;
        ctx.beginPath();
        ctx.moveTo(gx, gy - s);
        ctx.lineTo(gx + s * 0.28, gy - s * 0.28);
        ctx.lineTo(gx + s, gy);
        ctx.lineTo(gx + s * 0.28, gy + s * 0.28);
        ctx.lineTo(gx, gy + s);
        ctx.lineTo(gx - s * 0.28, gy + s * 0.28);
        ctx.lineTo(gx - s, gy);
        ctx.lineTo(gx - s * 0.28, gy - s * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'twin_fork_wind': {
      // Pedraforca: calligraphic alpine wind ribbons sweeping through the twin-peak saddle
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const y = viewHeight * (0.18 + i * 0.11);
        const shift = ((t * 240 + i * 85) % (viewWidth + 180)) - 90;
        ctx.strokeStyle =
          i % 2 === 0
            ? hexWithAlpha('#f8fafc', 0.44 * alpha)
            : hexWithAlpha(cin.secondaryGlow, 0.42 * alpha);
        ctx.lineWidth = i % 2 === 0 ? 2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(shift - 80, y);
        ctx.bezierCurveTo(
          shift - 30,
          y - 16,
          shift + 18,
          y + 16,
          shift + 76,
          y - 4
        );
        ctx.stroke();
      }
      break;
    }

    case 'etna_embers': {
      // Etna: warm magma horizon glow + rising glowing volcanic embers & ash wisps
      const magma = ctx.createLinearGradient(0, viewHeight, 0, viewHeight * 0.45);
      magma.addColorStop(0, `rgba(255, 72, 36, ${(0.34 * alpha).toFixed(3)})`);
      magma.addColorStop(0.5, `rgba(255, 130, 40, ${(0.12 * alpha).toFixed(3)})`);
      magma.addColorStop(1, 'rgba(255, 72, 36, 0)');
      ctx.fillStyle = magma;
      ctx.fillRect(0, viewHeight * 0.45, viewWidth, viewHeight * 0.55);

      for (let i = 0; i < 22; i++) {
        const ex = ((i * 59 + Math.sin(t * 2.4 + i) * 26) % viewWidth + viewWidth) % viewWidth;
        const ey = viewHeight - ((t * (75 + (i % 4) * 22) + i * 43) % (viewHeight * 0.85));
        const r = 1.6 + (i % 3) * 0.9;
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(255, 196, 84, ${(0.88 * alpha).toFixed(2)})`
            : `rgba(255, 92, 42, ${(0.72 * alpha).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'triglav_tower': {
      // Triglav: emerald-teal Soča alpine sheen + subtle metallic Aljažev stolp beacon & peg glints
      const sheen = ctx.createRadialGradient(
        viewWidth * 0.5,
        viewHeight * 0.24,
        10,
        viewWidth * 0.5,
        viewHeight * 0.24,
        210
      );
      sheen.addColorStop(0, hexWithAlpha(cin.secondaryGlow, 0.3 * alpha));
      sheen.addColorStop(1, hexWithAlpha(cin.secondaryGlow, 0));
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // Subtle cylindrical Aljažev stolp turret silhouette motif above card
      const tx = viewWidth * 0.5;
      const ty = viewHeight * 0.16;
      ctx.strokeStyle = hexWithAlpha('#e2e8f0', 0.52 * alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx - 10, ty + 14);
      ctx.lineTo(tx - 10, ty);
      ctx.lineTo(tx, ty - 11);
      ctx.lineTo(tx + 10, ty);
      ctx.lineTo(tx + 10, ty + 14);
      ctx.moveTo(tx, ty - 11);
      ctx.lineTo(tx, ty - 20);
      ctx.stroke();
      break;
    }

    case 'pyrenean_glacier': {
      // Aneto: turquoise glacial facet prism rays + drifting crystalline snow
      const iceGrad = ctx.createLinearGradient(0, 0, viewWidth, viewHeight * 0.7);
      iceGrad.addColorStop(0, hexWithAlpha('#5ce1e6', 0.2 * alpha));
      iceGrad.addColorStop(0.5, hexWithAlpha('#f4fbff', 0.08 * alpha));
      iceGrad.addColorStop(1, 'rgba(92, 225, 230, 0)');
      ctx.fillStyle = iceGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      ctx.fillStyle = `rgba(240, 253, 255, ${(0.78 * alpha).toFixed(2)})`;
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 61 + t * 38) % (viewWidth + 30)) - 15;
        const sy = ((i * 79 + t * (55 + (i % 3) * 18)) % (viewHeight + 30)) - 15;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'urriellu_alpenglow': {
      // Naranjo de Bulnes: luminous sunset orange-gold limestone glow + emerald Cantabrian valley mist below
      const sunset = ctx.createLinearGradient(0, 0, viewWidth, viewHeight * 0.65);
      sunset.addColorStop(0, `rgba(255, 160, 74, ${(0.3 * alpha).toFixed(3)})`);
      sunset.addColorStop(0.6, `rgba(217, 122, 56, ${(0.12 * alpha).toFixed(3)})`);
      sunset.addColorStop(1, 'rgba(217, 122, 56, 0)');
      ctx.fillStyle = sunset;
      ctx.fillRect(0, 0, viewWidth, viewHeight * 0.7);

      const valley = ctx.createLinearGradient(0, viewHeight, 0, viewHeight * 0.68);
      valley.addColorStop(0, `rgba(46, 139, 106, ${(0.32 * alpha).toFixed(3)})`);
      valley.addColorStop(1, 'rgba(46, 139, 106, 0)');
      ctx.fillStyle = valley;
      ctx.fillRect(0, viewHeight * 0.68, viewWidth, viewHeight * 0.32);
      break;
    }

    case 'dolomite_enrosadira': {
      // Tre Cime: iconic Dolomite rose-coral Enrosadira alpenglow sweeping upward across the 3 towers
      const sweepY = lerp(viewHeight * 0.85, viewHeight * 0.1, easeOutCubic(p));
      const glow = ctx.createLinearGradient(0, sweepY + 180, 0, sweepY - 120);
      glow.addColorStop(0, 'rgba(242, 166, 99, 0)');
      glow.addColorStop(0.45, `rgba(244, 114, 146, ${(0.28 * alpha).toFixed(3)})`);
      glow.addColorStop(0.75, `rgba(251, 191, 114, ${(0.22 * alpha).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(251, 191, 114, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
      break;
    }

    case 'stratospheric_ice': {
      // Mont Blanc: deep stratospheric twilight cobalt + crisp spindrift snow streaks & frost corners
      const frost = ctx.createRadialGradient(
        viewWidth * 0.5,
        viewHeight * 0.45,
        viewWidth * 0.25,
        viewWidth * 0.5,
        viewHeight * 0.45,
        viewHeight * 0.65
      );
      frost.addColorStop(0, 'rgba(186, 230, 253, 0)');
      frost.addColorStop(1, `rgba(186, 230, 253, ${(0.28 * alpha).toFixed(3)})`);
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      ctx.strokeStyle = `rgba(241, 245, 249, ${(0.35 * alpha).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const sx = ((i * 71 + t * 210) % (viewWidth + 80)) - 40;
        const sy = viewHeight * (0.14 + (i % 7) * 0.11);
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 28, sy - 6);
      }
      ctx.stroke();
      break;
    }

    case 'hornli_split': {
      // Matterhorn: dramatic diagonal chiaroscuro split (blazing golden East face vs sapphire North shadow)
      const splitProgress = easeOutCubic(clamp(p / 0.75, 0, 1));
      ctx.fillStyle = `rgba(255, 210, 117, ${(0.18 * alpha * splitProgress).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(viewWidth * 0.52, 0);
      ctx.lineTo(viewWidth, 0);
      ctx.lineTo(viewWidth, viewHeight);
      ctx.lineTo(viewWidth * 0.34, viewHeight);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(13, 30, 56, ${(0.24 * alpha * splitProgress).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(viewWidth * 0.52, 0);
      ctx.lineTo(viewWidth * 0.34, viewHeight);
      ctx.lineTo(0, viewHeight);
      ctx.closePath();
      ctx.fill();

      // Razor golden light seam along the Hörnli crest
      ctx.strokeStyle = `rgba(255, 230, 150, ${(0.65 * alpha).toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(viewWidth * 0.52, 0);
      ctx.lineTo(viewWidth * 0.34, viewHeight);
      ctx.stroke();
      break;
    }

    case 'nordwand_drama': {
      // Eiger: dramatic slate storm vignette pierced by a golden summit ridge beam + drifting snow
      const storm = ctx.createLinearGradient(0, 0, 0, viewHeight);
      storm.addColorStop(0, `rgba(13, 27, 40, ${(0.34 * alpha).toFixed(3)})`);
      storm.addColorStop(0.5, 'rgba(13, 27, 40, 0)');
      storm.addColorStop(1, `rgba(13, 27, 40, ${(0.38 * alpha).toFixed(3)})`);
      ctx.fillStyle = storm;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // Golden light breaking over Mittellegi ridge
      const beamAlpha = (isSummit ? 0.42 : 0.24) * alpha;
      const ridgeBeam = ctx.createLinearGradient(viewWidth * 0.5, 0, viewWidth * 0.5, viewHeight * 0.42);
      ridgeBeam.addColorStop(0, `rgba(242, 193, 90, ${beamAlpha.toFixed(3)})`);
      ridgeBeam.addColorStop(1, 'rgba(242, 193, 90, 0)');
      ctx.fillStyle = ridgeBeam;
      ctx.beginPath();
      ctx.moveTo(viewWidth * 0.32, 0);
      ctx.lineTo(viewWidth * 0.68, 0);
      ctx.lineTo(viewWidth * 0.88, viewHeight * 0.44);
      ctx.lineTo(viewWidth * 0.12, viewHeight * 0.44);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/**
 * Renderiza la animación completa (introducción de primera exploración o celebración de primera cumbre)
 * personalizada al parque natural y silueta de la montaña.
 */
export function drawCuratedParkCinematic(
  ctx: CanvasRenderingContext2D,
  cin: ActiveCinematicRenderState,
  viewWidth: number,
  viewHeight: number,
  worldToScreenY: (worldY: number) => number
): void {
  const p = clamp(cin.progress, 0, 1);
  const fadeIn = clamp(p / 0.16, 0, 1);
  const fadeOut = clamp((1 - p) / 0.2, 0, 1);
  const alpha = Math.min(fadeIn, fadeOut);

  // 1. Bespoke Park Atmosphere Layer
  drawParkAtmosphereMotif(ctx, cin, viewWidth, viewHeight, alpha);

  if (cin.kind === 'mountain_intro') {
    ctx.save();
    // Sleek cinematic letterbox bars sliding open smoothly
    const barH = Math.round(28 * alpha);
    if (barH > 0) {
      ctx.fillStyle = `rgba(9, 15, 26, ${(0.86 * alpha).toFixed(3)})`;
      ctx.fillRect(0, 0, viewWidth, barH);
      ctx.fillRect(0, viewHeight - barH, viewWidth, barH);
    }

    // Curated Editorial Alpine Crest Card
    const cx = viewWidth * 0.5;
    const cy = viewHeight * 0.34 - (1 - easeOutCubic(fadeIn)) * 16;
    const cardW = Math.min(352, viewWidth - 28);
    const cardH = 148;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(11, 18, 30, 0.84)';
    ctx.strokeStyle = hexWithAlpha(cin.secondaryGlow, 0.72);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - cardW * 0.5, cy - cardH * 0.5, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    // Inner subtle hairline frame
    ctx.strokeStyle = hexWithAlpha(cin.secondaryGlow, 0.22);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - cardW * 0.5 + 5, cy - cardH * 0.5 + 5, cardW - 10, cardH - 10, 12);
    ctx.stroke();

    // Animated silhouette fill & ridge trace using the real 16-point silhouetteProfile
    const profile = cin.silhouetteProfile;
    if (profile.length >= 2) {
      const traceProgress = easeOutCubic(clamp(p / 0.52, 0.1, 1));
      const drawPts = Math.max(2, Math.round(profile.length * traceProgress));
      const silW = cardW - 48;
      const silX0 = cx - silW * 0.5;
      const silBaseY = cy - 18;

      // Soft translucent silhouette mountain fill
      ctx.fillStyle = hexWithAlpha(cin.secondaryGlow, 0.16);
      ctx.beginPath();
      ctx.moveTo(silX0, silBaseY);
      for (let i = 0; i < drawPts; i++) {
        const sx = silX0 + (i / (profile.length - 1)) * silW;
        const sy = silBaseY - profile[i] * 30;
        ctx.lineTo(sx, sy);
      }
      const lastX = silX0 + ((drawPts - 1) / (profile.length - 1)) * silW;
      ctx.lineTo(lastX, silBaseY);
      ctx.closePath();
      ctx.fill();

      // Glowing crisp ridge trace
      ctx.strokeStyle = cin.secondaryGlow;
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < drawPts; i++) {
        const sx = silX0 + (i / (profile.length - 1)) * silW;
        const sy = silBaseY - profile[i] * 30;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Natural Park official badge line
    ctx.fillStyle = cin.secondaryGlow;
    ctx.font = '800 9.5px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const parkLabel =
      cin.parkName.length > 44 ? `${cin.parkName.slice(0, 43)}…` : cin.parkName;
    ctx.fillText(parkLabel.toUpperCase(), cx, cy + 2);

    // Mountain Title + Elevation
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "Inter", system-ui, sans-serif';
    ctx.fillText(cin.title, cx, cy + 25);

    // Curated poetic park tagline + elevation
    ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
    ctx.font = '600 11.5px "Inter", system-ui, sans-serif';
    const elevStr = `${cin.elevationM.toLocaleString('es-ES')} m`;
    const subLine = `${elevStr} · ${cin.subtitle}`;
    const clampedSub = subLine.length > 48 ? `${subLine.slice(0, 47)}…` : subLine;
    ctx.fillText(clampedSub, cx, cy + 47);

    // First exploration pill whisper at bottom
    ctx.fillStyle = `rgba(248, 250, 252, ${(0.72 * alpha).toFixed(2)})`;
    ctx.font = '700 10.5px "Inter", system-ui, sans-serif';
    ctx.fillText(`${cin.kicker} · ${cin.skipHint}`, cx, viewHeight - barH - 18);
    ctx.restore();
    return;
  }

  // 'first_summit': curated park summit bloom + planted rising flag + official park summit crest!
  ctx.save();
  const sx = cin.anchorX;
  const sy = worldToScreenY(cin.anchorY);
  const burst = Math.sin(p * Math.PI);

  // Expanding radiant alpenglow halo tinted with the park's own glow color
  const haloR = lerp(36, 235, easeOutCubic(p));
  const halo = ctx.createRadialGradient(sx, sy - 14, 8, sx, sy - 14, haloR);
  halo.addColorStop(0, `rgba(255, 251, 235, ${(0.48 * burst).toFixed(3)})`);
  halo.addColorStop(0.42, hexWithAlpha(cin.secondaryGlow, 0.26 * burst));
  halo.addColorStop(1, hexWithAlpha(cin.secondaryGlow, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Rotating 8-ray summit sunburst
  ctx.save();
  ctx.translate(sx, sy - 14);
  ctx.rotate(cin.elapsedSec * 0.42);
  ctx.fillStyle = hexWithAlpha(cin.secondaryGlow, 0.18 * burst);
  for (let i = 0; i < 8; i++) {
    ctx.rotate((Math.PI * 2) / 8);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, -haloR);
    ctx.lineTo(14, -haloR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Planted 3-stripe summit flag rising & unfurling beside the cheering climber
  const flagRise = clamp(p / 0.44, 0, 1);
  const poleH = 46 * easeOutCubic(flagRise);
  const fx = clamp(sx + 25, 48, viewWidth - 48);
  const fy = sy - 2;
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx, fy - poleH);
  ctx.stroke();

  if (poleH > 16) {
    const wave = Math.sin(cin.elapsedSec * 9.5) * 3.2;
    const fw = 30 * clamp((flagRise - 0.24) / 0.76, 0, 1);
    const fh = 19;
    const topY = fy - poleH + 2;
    const bands = cin.flagColors;
    for (let b = 0; b < 3; b++) {
      const y0 = topY + (b * fh) / 3;
      const y1 = topY + ((b + 1) * fh) / 3;
      ctx.fillStyle = bands[b];
      ctx.beginPath();
      ctx.moveTo(fx, y0);
      ctx.quadraticCurveTo(fx + fw * 0.55, y0 + wave, fx + fw, y0 + wave * 0.6);
      ctx.lineTo(fx + fw, y1 + wave * 0.6);
      ctx.quadraticCurveTo(fx + fw * 0.55, y1 + wave, fx, y1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Official Park First-Summit Crest Stamp
  const bannerAlpha = Math.min(clamp(p / 0.18, 0, 1), clamp((1 - p) / 0.15, 0, 1));
  const cx = viewWidth * 0.5;
  const by = viewHeight * 0.24 - (1 - bannerAlpha) * 10;
  const bw = Math.min(336, viewWidth - 32);
  const bh = 104;

  ctx.globalAlpha = bannerAlpha;
  ctx.fillStyle = 'rgba(11, 18, 30, 0.86)';
  ctx.strokeStyle = cin.secondaryGlow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - bw * 0.5, by - bh * 0.5, bw, bh, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cin.secondaryGlow;
  ctx.font = '800 10.5px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cin.kicker, cx, by - 30);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Inter", system-ui, sans-serif';
  ctx.fillText(cin.title, cx, by - 6);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
  ctx.font = '600 11.5px "Inter", system-ui, sans-serif';
  const sumSub = cin.subtitle.length > 44 ? `${cin.subtitle.slice(0, 43)}…` : cin.subtitle;
  ctx.fillText(sumSub, cx, by + 16);

  ctx.fillStyle = hexWithAlpha(cin.secondaryGlow, 0.86);
  ctx.font = '700 9.5px "Inter", system-ui, sans-serif';
  const parkTag =
    cin.parkName.length > 44 ? `${cin.parkName.slice(0, 43)}…` : cin.parkName;
  ctx.fillText(parkTag.toUpperCase(), cx, by + 35);

  ctx.restore();
}
