import type { CosmeticItem } from '../types/economy';

function esc(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderOutfitSvg(item: CosmeticItem): string {
  const p = esc(item.primaryColor);
  const s = esc(item.secondaryColor);
  const a = esc(item.accentColor);

  // Subtle signature garment detail per outfit archetype
  let patternDetail = `
    <line x1="48" y1="36" x2="48" y2="66" stroke="${a}" stroke-width="1.6" stroke-dasharray="2.5 2"/>
  `;
  if (item.id === 'outfit_highland') {
    patternDetail = `
      <path d="M35 44 H61 M34 52 H62 M41 36 V65 M55 36 V65" stroke="${a}" stroke-width="1.4" opacity="0.72"/>
      <path d="M35 48 H61 M48 36 V65" stroke="${s}" stroke-width="2" opacity="0.65"/>
    `;
  } else if (item.id === 'outfit_glaciar') {
    patternDetail = `
      <path d="M34 44 Q48 47 62 44 M33 52 Q48 55 63 52 M35 59 Q48 61 61 59" fill="none" stroke="${s}" stroke-width="1.6" opacity="0.65"/>
      <line x1="48" y1="36" x2="48" y2="66" stroke="${a}" stroke-width="1.8"/>
    `;
  } else if (item.id === 'outfit_dolomitas') {
    patternDetail = `
      <rect x="33" y="45" width="30" height="6" rx="1.5" fill="${a}" opacity="0.92"/>
      <rect x="34" y="51" width="28" height="3.5" fill="${s}" opacity="0.88"/>
    `;
  } else if (item.id === 'outfit_nocturno') {
    patternDetail = `
      <path d="M35 44 L48 49 L61 44" fill="none" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="48" y1="37" x2="48" y2="65" stroke="${a}" stroke-width="1.4" opacity="0.85"/>
    `;
  } else if (item.id === 'outfit_chamonix') {
    patternDetail = `
      <path d="M40 36 L48 44 L56 36" fill="${s}" stroke="${a}" stroke-width="1.4"/>
      <circle cx="55" cy="46" r="3" fill="${a}" opacity="0.9"/>
    `;
  }

  return `
    <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
      <defs>
        <radialGradient id="bg-${esc(item.id)}" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stop-color="${a}" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#0b121e" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="96" height="76" rx="10" fill="url(#bg-${esc(item.id)})"/>

      <!-- Flowing alpine scarf -->
      <path d="M55 34 Q69 32 76 39 Q71 45 58 41 Z" fill="${a}" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>

      <!-- Jacket sleeves & torso -->
      <path d="M34 38 L22 51 Q20 55 24 58 L32 51 L33 66 L63 66 L64 51 L72 58 Q76 55 74 51 L62 38 Q56 34 48 34 Q40 34 34 38 Z"
            fill="${p}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/>
      ${patternDetail}

      <!-- Climbing harness waist & leg loops -->
      <rect x="33" y="58" width="30" height="5" rx="2" fill="${s}" stroke="#0f172a" stroke-width="1.2"/>
      <rect x="44" y="57" width="8" height="7" rx="2" fill="${a}" stroke="#0f172a" stroke-width="1.1"/>
      <path d="M36 63 L35 71 M60 63 L61 71" stroke="${s}" stroke-width="3.6" stroke-linecap="round"/>

      <!-- Neck & head -->
      <circle cx="48" cy="24" r="10.5" fill="#f3d4b8" stroke="#0f172a" stroke-width="1.5"/>

      <!-- Climbing helmet + headlamp bezel -->
      <path d="M36.5 23 C36.5 13 41.5 10.5 48 10.5 C54.5 10.5 59.5 13 59.5 23 L57 22 Q48 19.5 39 22 Z"
            fill="${p}" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M38 20.5 Q48 18 58 20.5" fill="none" stroke="${s}" stroke-width="2.2"/>
      <rect x="44.5" y="14" width="7" height="4.2" rx="1.5" fill="${a}" stroke="#0f172a" stroke-width="1.1"/>

      <!-- Scarf collar wrap -->
      <path d="M39 33 Q48 38 57 33 L56 37 Q48 41 40 37 Z" fill="${a}" stroke="#0f172a" stroke-width="1.2"/>
    </svg>
  `;
}

function renderChalkSvg(item: CosmeticItem): string {
  const p = esc(item.primaryColor);
  const s = esc(item.secondaryColor);
  const a = esc(item.accentColor);

  return `
    <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
      <!-- Rising chalk powder cloud -->
      <circle cx="44" cy="22" r="9.5" fill="${p}" opacity="0.34"/>
      <circle cx="55" cy="18" r="11" fill="${p}" opacity="0.45"/>
      <circle cx="48" cy="14" r="7.5" fill="${a}" opacity="0.42"/>
      <circle cx="34" cy="26" r="5" fill="${p}" opacity="0.32"/>
      <circle cx="66" cy="24" r="4.5" fill="${a}" opacity="0.45"/>
      <circle cx="38" cy="14" r="2.2" fill="${p}" opacity="0.85"/>
      <circle cx="64" cy="14" r="2.4" fill="${a}" opacity="0.9"/>
      <circle cx="52" cy="8" r="1.8" fill="${p}" opacity="0.9"/>

      <!-- Waist strap loop -->
      <path d="M27 37 Q48 31 69 37" fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>

      <!-- Chalk bag body -->
      <path d="M33 34 L63 34 L66 59 Q66 67 57 68 L39 68 Q30 67 30 59 Z"
            fill="${s}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/>

      <!-- Chalk rim & inner powder -->
      <ellipse cx="48" cy="34" rx="15" ry="5" fill="#1e293b" stroke="#0f172a" stroke-width="1.5"/>
      <ellipse cx="48" cy="34" rx="11.5" ry="3.2" fill="${p}" opacity="0.95"/>

      <!-- Stitched mountain patch & accent stripe -->
      <path d="M31.5 52 L64.5 52" stroke="${a}" stroke-width="3.2"/>
      <path d="M40 50 L46 41 L50 47 L53 43 L58 50 Z" fill="${p}" opacity="0.9"/>

      <!-- Drawstring toggle -->
      <path d="M63 36 Q71 39 68 46" fill="none" stroke="${a}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="68" cy="47" r="2.4" fill="${a}" stroke="#0f172a" stroke-width="1"/>
    </svg>
  `;
}

function renderGearSvg(item: CosmeticItem): string {
  const p = esc(item.primaryColor);
  const s = esc(item.secondaryColor);
  const a = esc(item.accentColor);

  if (item.id === 'gear_ice') {
    // Glacier ice axe
    return `
      <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
        <circle cx="58" cy="26" r="18" fill="${a}" opacity="0.14"/>
        <!-- Curved shaft -->
        <path d="M33 65 Q41 44 54 19" fill="none" stroke="${p}" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M33 65 Q41 44 54 19" fill="none" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
        <!-- Rubberized grip & spike -->
        <path d="M31 68 L38 54" stroke="${s}" stroke-width="6.5" stroke-linecap="round"/>
        <polygon points="27,72 34,64 31,62" fill="${a}" stroke="#0f172a" stroke-width="1"/>
        <!-- Pick & adze head -->
        <path d="M36 17 Q54 12 74 26 L67 28 Q56 21 48 21 L38 22 Z"
              fill="${p}" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M60 22 L64 25 M64 24 L68 27" stroke="${a}" stroke-width="1.4"/>
        <!-- Ice glints -->
        <path d="M72 14 L74 19 L79 21 L74 23 L72 28 L70 23 L65 21 L70 19 Z" fill="${a}" opacity="0.9"/>
      </svg>
    `;
  }

  if (item.id === 'gear_vintage') {
    // Classic 1938 forged piton + ring
    return `
      <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
        <circle cx="48" cy="38" r="22" fill="${a}" opacity="0.14"/>
        <!-- Forged blade piton -->
        <path d="M26 57 L54 27 L61 32 L34 62 Z" fill="${p}" stroke="#0f172a" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M51 24 Q60 15 68 22 Q74 29 65 37 L57 30 Z" fill="${s}" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="62" cy="27" r="4.2" fill="#0b121e" stroke="${a}" stroke-width="1.6"/>
        <!-- Forged ring -->
        <circle cx="66" cy="40" r="10.5" fill="none" stroke="${a}" stroke-width="3.6"/>
        <circle cx="66" cy="40" r="10.5" fill="none" stroke="#0f172a" stroke-width="1" opacity="0.45"/>
        <!-- Classic year stamp line -->
        <line x1="34" y1="52" x2="50" y2="35" stroke="${a}" stroke-width="1.5" opacity="0.8"/>
      </svg>
    `;
  }

  if (item.id === 'gear_ferrata') {
    // Via Ferrata dual lanyard + carabiners
    return `
      <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
        <!-- Shock absorber pack -->
        <rect x="40" y="50" width="16" height="17" rx="4" fill="${s}" stroke="#0f172a" stroke-width="1.6"/>
        <line x1="44" y1="55" x2="52" y2="55" stroke="${a}" stroke-width="2"/>
        <line x1="44" y1="60" x2="52" y2="60" stroke="${a}" stroke-width="2"/>
        <!-- Twin elastic Y-arms -->
        <path d="M44 50 C40 40 31 38 30 28" fill="none" stroke="${a}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M52 50 C56 40 65 38 66 28" fill="none" stroke="${a}" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Left & right via ferrata carabiners -->
        <rect x="22" y="10" width="15" height="20" rx="7" fill="none" stroke="${p}" stroke-width="3.6"/>
        <line x1="35" y1="15" x2="35" y2="25" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>
        <rect x="59" y="10" width="15" height="20" rx="7" fill="none" stroke="${p}" stroke-width="3.6"/>
        <line x1="61" y1="15" x2="61" y2="25" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
    `;
  }

  if (item.id === 'gear_summit') {
    // Golden coiled dynamic alpine rope + carabiner
    return `
      <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
        <circle cx="48" cy="38" r="24" fill="${p}" opacity="0.14"/>
        <!-- Coiled dynamic rope rings -->
        <ellipse cx="44" cy="40" rx="22" ry="16" fill="none" stroke="${s}" stroke-width="7.5"/>
        <ellipse cx="44" cy="40" rx="22" ry="16" fill="none" stroke="${p}" stroke-width="4.5"/>
        <ellipse cx="44" cy="40" rx="22" ry="16" fill="none" stroke="${a}" stroke-width="2.2" stroke-dasharray="5 5"/>
        <ellipse cx="44" cy="40" rx="15" ry="10.5" fill="none" stroke="${p}" stroke-width="3.8"/>
        <!-- Center wrap & carabiner -->
        <rect x="58" y="25" width="15" height="24" rx="7.5" fill="none" stroke="${a}" stroke-width="3.6"/>
        <rect x="70" y="31" width="4.5" height="10" rx="2" fill="${p}" stroke="#0f172a" stroke-width="1"/>
      </svg>
    `;
  }

  // Default: sculpted climbing quickdraw (steel / titanium carabiners + dogbone sling)
  return `
    <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
      <circle cx="48" cy="38" r="22" fill="${a}" opacity="0.14"/>
      <!-- Top carabiner -->
      <path d="M36 10 C28 10 26 24 34 29 L46 29 C53 24 53 10 43 10 Z"
            fill="none" stroke="${p}" stroke-width="3.8" stroke-linejoin="round"/>
      <line x1="49" y1="14" x2="48" y2="25" stroke="${a}" stroke-width="2.8" stroke-linecap="round"/>

      <!-- Quickdraw stitched dogbone sling -->
      <rect x="37" y="26" width="22" height="23" rx="5" fill="${s}" stroke="#0f172a" stroke-width="1.5" transform="rotate(18 48 38)"/>
      <path d="M43 32 L53 43 M46 31 L50 44" stroke="${a}" stroke-width="1.8" stroke-linecap="round"/>

      <!-- Bottom carabiner -->
      <path d="M48 45 C40 45 38 59 46 65 L59 65 C66 59 66 45 56 45 Z"
            fill="none" stroke="${p}" stroke-width="3.8" stroke-linejoin="round"/>
      <line x1="62" y1="49" x2="61" y2="60" stroke="${a}" stroke-width="2.8" stroke-linecap="round"/>
    </svg>
  `;
}

function renderFlagSvg(item: CosmeticItem): string {
  const p = esc(item.primaryColor);
  const s = esc(item.secondaryColor);
  const a = esc(item.accentColor);

  return `
    <svg class="cosmetic-preview-svg" viewBox="0 0 96 76" role="img" aria-hidden="true">
      <!-- Summit rocky cairn base -->
      <path d="M16 68 L30 55 L42 61 L55 56 L72 68 Z" fill="#2c3a4f" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M23 68 L30 57 L38 68 Z" fill="#465872" opacity="0.7"/>

      <!-- Pole -->
      <line x1="31" y1="60" x2="31" y2="12" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="31" cy="11" r="2.6" fill="#f4be3c" stroke="#0f172a" stroke-width="1"/>

      <!-- Waving 3-band alpine flag -->
      <path d="M32 14 Q49 10 62 15 Q71 18 78 14 L78 23 Q71 27 62 24 Q49 19 32 23 Z" fill="${p}"/>
      <path d="M32 23 Q49 19 62 24 Q71 27 78 23 L78 32 Q71 36 62 33 Q49 28 32 32 Z" fill="${s}"/>
      <path d="M32 32 Q49 28 62 33 Q71 36 78 32 L78 41 Q71 45 62 42 Q49 37 32 41 Z" fill="${a}"/>
      <path d="M32 14 Q49 10 62 15 Q71 18 78 14 L78 41 Q71 45 62 42 Q49 37 32 41 Z"
            fill="none" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>

      <!-- Subtle alpine breeze streaks -->
      <path d="M62 49 Q72 47 82 50 M56 54 Q66 53 74 55" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>
    </svg>
  `;
}

/**
 * Renderiza una vista previa SVG detallada de cualquier artículo cosmético de la Tienda.
 */
export function renderCosmeticPreviewSvg(item: CosmeticItem): string {
  switch (item.category) {
    case 'outfit':
      return renderOutfitSvg(item);
    case 'chalk':
      return renderChalkSvg(item);
    case 'gear':
      return renderGearSvg(item);
    case 'flag':
      return renderFlagSvg(item);
  }
}

/**
 * Escenario interactivo ("Probador") que muestra al escalador completo llevando
 * el atuendo, magnesio, material y banderín actualmente equipados o en vista previa.
 */
export function renderClimberLoadoutStageSvg(
  outfit: CosmeticItem,
  chalk: CosmeticItem,
  gear: CosmeticItem,
  flag: CosmeticItem
): string {
  const op = esc(outfit.primaryColor);
  const os = esc(outfit.secondaryColor);
  const oa = esc(outfit.accentColor);
  const cp = esc(chalk.primaryColor);
  const cs = esc(chalk.secondaryColor);
  const ca = esc(chalk.accentColor);
  const gp = esc(gear.primaryColor);
  const ga = esc(gear.accentColor);
  const fp = esc(flag.primaryColor);
  const fs = esc(flag.secondaryColor);
  const fa = esc(flag.accentColor);

  return `
    <svg class="loadout-stage-svg" viewBox="0 0 220 124" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="stage-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0d192d"/>
          <stop offset="55%" stop-color="#1a2f4d"/>
          <stop offset="100%" stop-color="#2c4466"/>
        </linearGradient>
        <radialGradient id="stage-glow" cx="78%" cy="22%" r="48%">
          <stop offset="0%" stop-color="#fde68a" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="crag-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#4e6280"/>
          <stop offset="55%" stop-color="#2c3a4f"/>
          <stop offset="100%" stop-color="#151f2e"/>
        </linearGradient>
      </defs>
      <rect width="220" height="124" rx="12" fill="url(#stage-sky)"/>
      <rect width="220" height="124" rx="12" fill="url(#stage-glow)"/>

      <!-- High-altitude alpine stars & wispy cirrus -->
      <g fill="#f8fafc" opacity="0.45">
        <circle cx="28" cy="18" r="0.9"/>
        <circle cx="64" cy="12" r="0.7"/>
        <circle cx="144" cy="15" r="0.8"/>
        <circle cx="192" cy="24" r="1.0"/>
      </g>

      <!-- Far misty alpine massif -->
      <path d="M0 104 L26 68 L52 84 L88 46 L124 78 L158 50 L194 76 L220 62 L220 124 L0 124 Z" fill="#132136"/>
      <!-- Mid sculpted snow-dusted peaks -->
      <path d="M0 106 L38 56 L70 84 L112 38 L156 80 L190 50 L220 92 L220 124 L0 124 Z" fill="#1b2c44"/>
      <path d="M112 38 L128 60 L114 57 L102 64 L96 56 Z" fill="#e2ecf7" opacity="0.48"/>
      <path d="M38 56 L47 72 L36 69 L28 74 Z" fill="#e2ecf7" opacity="0.30"/>
      <path d="M190 50 L198 66 L186 64 Z" fill="#e2ecf7" opacity="0.34"/>

      <!-- Drifting valley cloud sea -->
      <g fill="#cbd5e1" opacity="0.16">
        <ellipse cx="44" cy="96" rx="48" ry="10"/>
        <ellipse cx="146" cy="100" rx="58" ry="11"/>
        <ellipse cx="204" cy="95" rx="34" ry="9"/>
      </g>

      <!-- Summit sculpted rocky crag with sunlit & shadowed facets -->
      <path d="M12 124 L46 95 L74 91 L108 90 L144 94 L170 97 L208 124 Z" fill="url(#crag-grad)" stroke="#0b1324" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M46 95 L74 91 L108 90 L118 106 L64 108 L26 124 Z" fill="#64748b" opacity="0.36"/>
      <path d="M108 90 L144 94 L170 97 L208 124 L118 124 Z" fill="#0b1324" opacity="0.32"/>
      <!-- Subtle snow patch on crag -->
      <path d="M52 94 Q78 89 102 92 L92 98 L58 98 Z" fill="#f8fafc" opacity="0.45"/>

      <!-- Equipped / previewed summit flag planted in stone cairn on the right -->
      <ellipse cx="158" cy="98" rx="8" ry="3.2" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>
      <line x1="158" y1="97" x2="158" y2="33" stroke="#0f172a" stroke-width="4.2" stroke-linecap="round"/>
      <line x1="158" y1="97" x2="158" y2="33" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="158" cy="32" r="2.6" fill="#f4be3c" stroke="#0f172a" stroke-width="1"/>
      <path d="M159 34 Q176 30 190 35 Q199 38 205 34 L205 42 Q199 46 190 43 Q176 38 159 42 Z" fill="${fp}"/>
      <path d="M159 42 Q176 38 190 43 Q199 46 205 42 L205 50 Q199 54 190 51 Q176 46 159 50 Z" fill="${fs}"/>
      <path d="M159 50 Q176 46 190 51 Q199 54 205 50 L205 58 Q199 62 190 59 Q176 54 159 58 Z" fill="${fa}"/>
      <path d="M159 34 Q176 30 190 35 Q199 38 205 34 L205 58 Q199 62 190 59 Q176 54 159 58 Z" fill="none" stroke="#0f172a" stroke-width="1.2"/>

      <!-- Soft chalk puff cloud rising beside climber's raised hand -->
      <circle cx="62" cy="48" r="10" fill="${cp}" opacity="0.28"/>
      <circle cx="52" cy="40" r="7" fill="${ca}" opacity="0.26"/>
      <circle cx="71" cy="38" r="5.5" fill="${cp}" opacity="0.38"/>
      <circle cx="58" cy="30" r="2.2" fill="${cp}" opacity="0.82"/>

      <!-- Cast shadow of climber onto rock crag -->
      <ellipse cx="104" cy="97" rx="22" ry="4.2" fill="#020617" opacity="0.45"/>

      <!-- Stowed alpine ice axe & daypack behind shoulders -->
      <line x1="88" y1="66" x2="82" y2="38" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M77 39 L87 37" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
      <rect x="86" y="48" width="14" height="22" rx="4.5" fill="${os}" stroke="#0f172a" stroke-width="1.4"/>

      <!-- Flowing alpine scarf -->
      <path d="M110 47 Q127 44 138 51 Q130 57 113 53 Z" fill="${oa}" stroke="#0f172a" stroke-width="1.3"/>

      <!-- Legs, knee reinforcements & climbing boots -->
      <path d="M97 73 L90 95 M109 73 L117 95" stroke="#0b1324" stroke-width="8.2" stroke-linecap="round"/>
      <path d="M97 73 L90 95 M109 73 L117 95" stroke="${os}" stroke-width="6.0" stroke-linecap="round"/>
      <ellipse cx="89" cy="96" rx="6.0" ry="3.2" fill="#0f172a"/>
      <circle cx="84.5" cy="96" r="1.5" fill="${ga}"/>
      <ellipse cx="118" cy="96" rx="6.0" ry="3.2" fill="#0f172a"/>
      <circle cx="122.5" cy="96" r="1.5" fill="${ga}"/>

      <!-- Chalk bag clipped to waist -->
      <rect x="81" y="64" width="10" height="12" rx="3.5" fill="${cs}" stroke="#0f172a" stroke-width="1.3"/>
      <ellipse cx="86" cy="64" rx="4.5" ry="1.8" fill="${cp}"/>

      <!-- Arms (left raised chalking up, right holding gear) -->
      <path d="M93 52 L79 44 L70 36" fill="none" stroke="#0b1324" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M93 52 L79 44 L70 36" fill="none" stroke="${op}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="69" cy="35" r="3.4" fill="${cp}" stroke="#0f172a" stroke-width="1.1"/>
      <path d="M113 52 L126 60 L132 52" fill="none" stroke="#0b1324" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M113 52 L126 60 L132 52" fill="none" stroke="${op}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="133" cy="51" r="3.2" fill="#f3d4b8" stroke="#0f172a" stroke-width="1.1"/>

      <!-- Gear piece in right hand -->
      <rect x="130" y="45" width="9" height="14" rx="4.5" fill="none" stroke="${gp}" stroke-width="2.6"/>
      <line x1="138" y1="48" x2="138" y2="55" stroke="${ga}" stroke-width="2"/>

      <!-- Technical hardshell jacket with shoulder yoke & zipper -->
      <rect x="91" y="47" width="24" height="27" rx="7" fill="${op}" stroke="#0f172a" stroke-width="1.6"/>
      <rect x="92" y="48" width="10" height="25" rx="4" fill="#ffffff" opacity="0.12"/>
      <line x1="103" y1="48" x2="103" y2="73" stroke="#0f172a" stroke-width="1.2" opacity="0.5"/>
      <line x1="103" y1="48" x2="103" y2="73" stroke="${oa}" stroke-width="1.2" stroke-dasharray="2 2"/>

      <!-- Harness, belay loop & side carabiners -->
      <rect x="91" y="67" width="24" height="4.8" rx="2" fill="${os}" stroke="#0f172a" stroke-width="1.1"/>
      <rect x="100" y="66" width="6" height="6.5" rx="1.6" fill="${ga}" stroke="#0f172a" stroke-width="1"/>
      <ellipse cx="94" cy="74" rx="2.2" ry="3.4" fill="none" stroke="#e2e8f0" stroke-width="1.3"/>
      <ellipse cx="112" cy="74" rx="2.2" ry="3.4" fill="none" stroke="${ga}" stroke-width="1.3"/>

      <!-- Head & ventilated climbing helmet with headlamp -->
      <circle cx="103" cy="36" r="8.5" fill="#f3d4b8" stroke="#0f172a" stroke-width="1.4"/>
      <path d="M93.5 35 C93.5 26.5 97.5 24.5 103 24.5 C108.5 24.5 112.5 26.5 112.5 35 L110 34 Q103 31.8 96 34 Z"
            fill="${op}" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="97" y="27" width="3" height="1.3" rx="0.6" fill="#0f172a" opacity="0.55"/>
      <rect x="106" y="27" width="3" height="1.3" rx="0.6" fill="#0f172a" opacity="0.55"/>
      <rect x="100" y="27.5" width="6" height="3.5" rx="1.3" fill="${oa}" stroke="#0f172a" stroke-width="1"/>

      <!-- Scarf neck wrap -->
      <path d="M96 44 Q103 48 110 44 L109 47.5 Q103 51 97 47.5 Z" fill="${oa}" stroke="#0f172a" stroke-width="1.1"/>
    </svg>
  `;
}
