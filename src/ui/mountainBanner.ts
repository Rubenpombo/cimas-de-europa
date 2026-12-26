import type { MountainDefinition } from '../types/mountain';

function esc(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderCustomMassif(m: MountainDefinition, safeId: string): string {
  const { rockBase, rockShadow, rockHighlight, snowOrDust, accent, sunOrMoon, fogTint } = m.palette;
  const rBase = esc(rockBase);
  const rShad = esc(rockShadow);
  const rLite = esc(rockHighlight);
  const snow = esc(snowOrDust);
  const acc = esc(accent);
  const sun = esc(sunOrMoon);
  const fog = esc(fogTint);

  const grad = `url(#rock-${safeId})`;

  switch (m.id) {
    case 'montserrat':
      // Clustered rounded conglomerate needles + Benedictine monastery shelf + Mediterranean haze
      return `
        <path d="M-8 126 L-8 84 L38 78 L86 88 L128 74 L178 86 L232 70 L282 82 L328 76 L328 126 Z" fill="${rShad}" opacity="0.45"/>
        <!-- Iconic serrated conglomerate spires -->
        <g fill="${grad}">
          <path d="M18 126 L34 62 Q40 44 48 58 L54 126 Z"/>
          <path d="M52 126 L68 48 Q75 30 84 48 L96 126 Z"/>
          <path d="M88 126 L106 38 Q116 20 124 40 L138 126 Z"/>
          <path d="M130 126 L146 50 Q154 32 162 48 L174 126 Z"/>
          <path d="M168 126 L186 42 Q196 24 205 44 L220 126 Z"/>
          <path d="M214 126 L234 56 Q242 40 250 56 L264 126 Z"/>
          <path d="M256 126 L278 44 Q284 26 290 46 L306 126 Z"/>
        </g>
        <!-- Sunlit left rock rims & vertical strata shadows -->
        <g fill="${rLite}" opacity="0.34">
          <path d="M68 48 Q75 30 78 39 L68 112 L58 112 Z"/>
          <path d="M106 38 Q116 20 118 30 L106 112 L94 112 Z"/>
          <path d="M186 42 Q196 24 198 34 L186 112 L174 112 Z"/>
          <path d="M278 44 Q284 26 286 35 L276 112 L266 112 Z"/>
        </g>
        <!-- Abbey of Santa Maria perched on mid cliff shelf -->
        <g transform="translate(132, 74)">
          <rect x="0" y="7" width="46" height="16" rx="1" fill="#e8dcc6" opacity="0.88"/>
          <rect x="6" y="0" width="9" height="11" fill="#f3ead9" opacity="0.92"/>
          <path d="M6 0 L10.5 -5 L15 0 Z" fill="${acc}"/>
          <rect x="19" y="3" width="16" height="8" fill="#d8c8ad" opacity="0.9"/>
          <path d="M18 3 L27 -2 L36 3 Z" fill="${rShad}" opacity="0.8"/>
          <g fill="${rShad}" opacity="0.72">
            <rect x="4" y="11" width="3" height="5" rx="1.5"/>
            <rect x="11" y="11" width="3" height="5" rx="1.5"/>
            <rect x="20" y="11" width="3" height="5" rx="1.5"/>
            <rect x="27" y="11" width="3" height="5" rx="1.5"/>
            <rect x="34" y="11" width="3" height="5" rx="1.5"/>
          </g>
        </g>
        <ellipse cx="160" cy="112" rx="185" ry="22" fill="${fog}" opacity="0.28"/>
      `;

    case 'penalara':
      // Broad rounded granite cirque + reflective Laguna Grande + soft Guadarrama mist
      return `
        <path d="M-10 126 L22 78 L86 48 L152 34 L218 46 L278 72 L330 96 L330 126 Z" fill="${grad}"/>
        <!-- Sunlit left granite dome -->
        <path d="M22 78 L86 48 L152 34 L132 76 L72 94 L-10 112 Z" fill="${rLite}" opacity="0.28"/>
        <!-- Shadowed glacial cirque bowl -->
        <path d="M108 86 Q160 54 214 82 L242 106 L90 106 Z" fill="${rShad}" opacity="0.58"/>
        <!-- Granite snow patches lingering inside cirque -->
        <path d="M126 62 L152 36 L176 48 L158 64 L138 56 Z" fill="${snow}" opacity="0.72"/>
        <path d="M174 68 L198 54 L212 66 L186 78 Z" fill="${snow}" opacity="0.52"/>
        <path d="M72 68 L104 52 L116 64 L88 74 Z" fill="${snow}" opacity="0.46"/>
        <!-- Glacial Laguna Grande reflecting sky -->
        <ellipse cx="164" cy="103" rx="64" ry="10" fill="#7dd3fc" opacity="0.42"/>
        <ellipse cx="164" cy="101" rx="46" ry="5.5" fill="${snow}" opacity="0.32"/>
        <path d="M132 103 H196 M146 106 H184" stroke="${snow}" stroke-width="1" opacity="0.45" stroke-linecap="round"/>
        <!-- Soft mist bands drifting across cirque -->
        <ellipse cx="78" cy="84" rx="84" ry="16" fill="${fog}" opacity="0.32"/>
        <ellipse cx="256" cy="92" rx="74" ry="14" fill="${fog}" opacity="0.28"/>
      `;

    case 'ben-nevis':
      // Dark steep Scottish North Face buttresses + gullies + Highland loch + golden sunbreak
      return `
        <!-- Dramatic Highland sunbreak ray -->
        <polygon points="94,-8 148,-8 228,126 112,126" fill="${sun}" opacity="0.16"/>
        <!-- Massive steep plateau & dark north face buttresses -->
        <path d="M-10 126 L-10 86 L42 62 L92 38 L158 32 L212 36 L262 66 L330 88 L330 126 Z" fill="${grad}"/>
        <!-- Deep sculpted winter gullies & buttresses -->
        <path d="M98 38 L112 96 L82 96 Z" fill="${rShad}" opacity="0.62"/>
        <path d="M148 33 L166 102 L134 98 Z" fill="${rShad}" opacity="0.68"/>
        <path d="M196 36 L224 98 L188 100 Z" fill="${rShad}" opacity="0.54"/>
        <!-- Crisp sunlit snow streaks inside gullies -->
        <path d="M108 38 L118 82 L111 86 L101 40 Z" fill="${snow}" opacity="0.68"/>
        <path d="M158 33 L172 78 L164 80 L152 35 Z" fill="${snow}" opacity="0.72"/>
        <path d="M126 36 L142 56 L130 58 Z" fill="${snow}" opacity="0.55"/>
        <!-- Observatory ruins tiny silhouette on summit rim -->
        <rect x="166" y="27" width="14" height="6" fill="${rShad}" opacity="0.9"/>
        <rect x="176" y="24" width="4" height="9" fill="${rShad}" opacity="0.9"/>
        <!-- Moody loch shimmer & drifting Atlantic squall cloud -->
        <ellipse cx="160" cy="108" rx="95" ry="11" fill="#38bdf8" opacity="0.22"/>
        <path d="M122 108 H198" stroke="${snow}" stroke-width="1" opacity="0.35" stroke-linecap="round"/>
        <ellipse cx="52" cy="52" rx="64" ry="12" fill="${fog}" opacity="0.30"/>
        <ellipse cx="272" cy="60" rx="58" ry="11" fill="${fog}" opacity="0.26"/>
      `;

    case 'teide':
      // Iconic symmetrical volcanic stratocone (Pilón de Azúcar) + Roques de García + Canary cloud sea
      return `
        <!-- Far Caldera wall rim -->
        <path d="M-8 126 L-8 84 L52 72 L106 80 L226 76 L282 68 L328 82 L328 126 Z" fill="${rShad}" opacity="0.48"/>
        <!-- Symmetrical Teide volcanic cone -->
        <path d="M36 126 L98 78 L138 40 L154 24 Q162 20 168 24 L184 40 L226 78 L286 126 Z" fill="${grad}"/>
        <!-- Sunlit ochre left slope & cool shadowed right flank -->
        <path d="M36 126 L98 78 L138 40 L158 24 L152 126 Z" fill="${rLite}" opacity="0.30"/>
        <path d="M162 24 L184 40 L226 78 L286 126 L158 126 Z" fill="${rShad}" opacity="0.42"/>
        <!-- Subtle snow/ash ribbons near Pilón de Azúcar -->
        <path d="M150 28 Q160 22 170 28 L178 44 L164 40 L154 48 L142 44 Z" fill="${snow}" opacity="0.72"/>
        <path d="M144 48 L128 66 L146 60 Z" fill="${snow}" opacity="0.34"/>
        <!-- Roques de García needle silhouette on left foreground -->
        <path d="M46 126 L54 78 Q58 68 62 76 L64 96 L58 126 Z" fill="${rShad}" opacity="0.82"/>
        <!-- Iconic Canary trade-wind sea of clouds ("mar de nubes") -->
        <g fill="${snow}" opacity="0.36">
          <ellipse cx="42" cy="106" rx="54" ry="15"/>
          <ellipse cx="112" cy="112" rx="64" ry="17"/>
          <ellipse cx="196" cy="108" rx="70" ry="16"/>
          <ellipse cx="278" cy="104" rx="58" ry="15"/>
        </g>
        <g fill="${fog}" opacity="0.22">
          <ellipse cx="160" cy="118" rx="180" ry="18"/>
        </g>
      `;

    case 'mulhacen':
      // Wide high-altitude mica-schist massif + sunlit snowfields + Mediterranean golden horizon
      return `
        <!-- Distant Mediterranean shimmering horizon band -->
        <rect x="0" y="76" width="320" height="18" fill="#38bdf8" opacity="0.18"/>
        <path d="M210 82 H292 M228 86 H276" stroke="${sun}" stroke-width="1.2" opacity="0.45" stroke-linecap="round"/>
        <!-- Broad Sierra Nevada massif -->
        <path d="M-10 126 L-10 92 L58 66 L124 38 L160 28 L202 42 L258 72 L330 90 L330 126 Z" fill="${grad}"/>
        <!-- Sunlit left slate slope -->
        <path d="M-10 92 L58 66 L124 38 L160 28 L142 126 L-10 126 Z" fill="${rLite}" opacity="0.26"/>
        <!-- Crisp sunlit snowfields & north-face streaks -->
        <path d="M126 38 L160 28 L192 42 L172 56 L148 48 L128 60 Z" fill="${snow}" opacity="0.78"/>
        <path d="M76 62 L114 48 L122 60 L92 70 Z" fill="${snow}" opacity="0.54"/>
        <path d="M198 52 L228 64 L214 74 L190 66 Z" fill="${snow}" opacity="0.46"/>
        <!-- Warm Andalusian glare diagonal sunbeams -->
        <polygon points="248,-6 290,-6 168,126 98,126" fill="${sun}" opacity="0.12"/>
        <ellipse cx="160" cy="116" rx="180" ry="18" fill="${fog}" opacity="0.24"/>
      `;

    case 'pedraforca':
      // Unmistakable twin U-shaped prongs (Pollegó Superior & Inferior) + deep Enforcadura saddle + wind
      return `
        <!-- Far Cadí limestone rampart -->
        <path d="M-8 126 L-8 76 L72 64 L164 70 L254 60 L328 74 L328 126 Z" fill="${rShad}" opacity="0.34"/>
        <!-- Iconic twin-prong U silhouette of Pedraforca -->
        <path d="M18 126 L68 78 L98 30 L110 24 L124 44 L146 72 Q160 80 174 70 L194 42 L206 32 L222 50 L262 84 L306 126 Z" fill="${grad}"/>
        <!-- Sunlit left limestone walls -->
        <path d="M18 126 L68 78 L98 30 L110 24 L106 126 Z" fill="${rLite}" opacity="0.34"/>
        <path d="M174 70 L194 42 L206 32 L202 126 L168 126 Z" fill="${rLite}" opacity="0.22"/>
        <!-- Deep shadowed Enforcadura scree chute -->
        <path d="M110 24 L124 44 L146 72 Q160 80 174 70 L166 126 L128 126 Z" fill="${rShad}" opacity="0.52"/>
        <path d="M138 78 L160 76 L176 126 L128 126 Z" fill="${snow}" opacity="0.32"/>
        <!-- Calligraphic wind ribbons sweeping through the saddle -->
        <g fill="none" stroke="${snow}" stroke-width="1.5" stroke-linecap="round" opacity="0.5">
          <path d="M44 58 C92 50, 128 66, 172 56"/>
          <path d="M118 46 C158 38, 206 54, 266 44"/>
          <path d="M92 68 C134 62, 186 72, 240 64" stroke="${acc}" opacity="0.72"/>
        </g>
      `;

    case 'etna':
      // Dark basalt volcanic stratocone + glowing crater rim + drifting ash plume + Ionian sea
      return `
        <!-- Ionian sea glint on right horizon -->
        <rect x="190" y="84" width="130" height="18" fill="#0ea5e9" opacity="0.22"/>
        <!-- Subtle warm magma underglow from active crater -->
        <ellipse cx="160" cy="34" rx="54" ry="20" fill="#ff5e2b" opacity="0.36"/>
        <!-- Drifting volcanic steam & ash plume -->
        <g fill="${fog}" opacity="0.36">
          <circle cx="164" cy="24" r="10"/>
          <circle cx="182" cy="18" r="14"/>
          <circle cx="206" cy="14" r="17"/>
          <circle cx="236" cy="10" r="19"/>
        </g>
        <!-- Dark basalt volcano massif -->
        <path d="M-8 126 L44 88 L112 52 L144 30 L160 34 L176 28 L212 54 L282 90 L328 126 Z" fill="${grad}"/>
        <!-- Glowing crater fissure rim & lava vein -->
        <path d="M144 30 L160 36 L176 28" fill="none" stroke="#ff7a3c" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M162 36 Q156 54 166 72 Q170 84 164 102" fill="none" stroke="#ff5e2b" stroke-width="1.8" opacity="0.7" stroke-linecap="round"/>
        <!-- High-altitude snow streaks on dark basalt -->
        <path d="M116 52 L142 36 L148 48 L128 60 Z" fill="${snow}" opacity="0.32"/>
        <path d="M180 34 L206 54 L188 58 L174 44 Z" fill="${snow}" opacity="0.26"/>
        <!-- Rising ember specks -->
        <g fill="#fde047" opacity="0.82">
          <circle cx="154" cy="22" r="1.4"/>
          <circle cx="170" cy="16" r="1.6"/>
          <circle cx="192" cy="22" r="1.2"/>
        </g>
      `;

    case 'triglav':
      // Three iconic karst heads + tiny Aljaž Tower silhouette on center peak + Julian Alps mist
      return `
        <!-- Far karst ridge -->
        <path d="M-8 126 L-8 82 L66 64 L148 76 L236 60 L328 80 L328 126 Z" fill="${rShad}" opacity="0.34"/>
        <!-- Three heads of Triglav -->
        <path d="M16 126 L58 76 L88 46 L104 42 L120 62 L144 36 L160 24 L178 36 L200 60 L216 44 L232 48 L266 80 L306 126 Z" fill="${grad}"/>
        <!-- Sunlit left karst faces -->
        <path d="M16 126 L58 76 L88 46 L104 42 L98 126 Z" fill="${rLite}" opacity="0.30"/>
        <path d="M120 62 L144 36 L160 24 L158 126 L124 126 Z" fill="${rLite}" opacity="0.34"/>
        <!-- Pale karst limestone snow bands -->
        <path d="M144 36 L160 24 L174 36 L160 44 Z" fill="${snow}" opacity="0.78"/>
        <path d="M88 46 L104 42 L112 52 L96 56 Z" fill="${snow}" opacity="0.62"/>
        <path d="M216 44 L232 48 L238 58 L220 56 Z" fill="${snow}" opacity="0.58"/>
        <!-- Aljažev stolp (Aljaž Tower) miniature cylindrical turret -->
        <g transform="translate(157, 15)">
          <rect x="0" y="3" width="6" height="8" rx="0.8" fill="#e2e8f0" stroke="${rShad}" stroke-width="0.6"/>
          <path d="M-0.5 3 L3 -1 L6.5 3 Z" fill="${acc}"/>
        </g>
        <ellipse cx="160" cy="112" rx="180" ry="20" fill="${fog}" opacity="0.28"/>
      `;

    case 'aneto':
      // Jagged Pyrenean granite ridge + sweeping blue-white Glaciar del Aneto + summit cross
      return `
        <!-- Jagged Maladeta granite crest -->
        <path d="M-8 126 L-8 84 L48 56 L88 38 L112 46 L142 30 L166 22 L192 38 L222 34 L264 60 L328 84 L328 126 Z" fill="${grad}"/>
        <!-- Shadowed steep granite arête flanks -->
        <path d="M166 22 L192 38 L206 96 L156 96 Z" fill="${rShad}" opacity="0.56"/>
        <path d="M88 38 L112 46 L124 94 L82 94 Z" fill="${rShad}" opacity="0.46"/>
        <!-- Sweeping blue-white Glaciar del Aneto basin -->
        <path d="M36 92 Q92 64 148 54 Q202 48 256 78 L286 126 L20 126 Z" fill="#bae6fd" opacity="0.48"/>
        <path d="M62 84 Q126 60 186 58 Q218 62 246 84 L216 106 L82 104 Z" fill="${snow}" opacity="0.72"/>
        <!-- Glacier crevasse contour strokes -->
        <path d="M98 78 Q134 72 172 78 M124 89 Q164 82 204 90" fill="none" stroke="#38bdf8" stroke-width="1.2" opacity="0.58" stroke-linecap="round"/>
        <!-- Summit snow ridge & tiny cross -->
        <path d="M142 30 L166 22 L182 34 L164 42 Z" fill="${snow}" opacity="0.86"/>
        <line x1="166" y1="22" x2="166" y2="14" stroke="${snow}" stroke-width="1.3"/>
        <line x1="163" y1="17" x2="169" y2="17" stroke="${snow}" stroke-width="1.2"/>
      `;

    case 'naranjo':
      // Unmistakable sheer vertical sunset-lit orange monolith (Picu Urriellu) above sea of clouds
      return `
        <!-- Flanking Picos limestone ridges -->
        <path d="M-8 126 L-8 82 L44 68 L94 84 L224 82 L276 62 L328 78 L328 126 Z" fill="${rShad}" opacity="0.44"/>
        <!-- Iconic sheer vertical limestone tooth: Picu Urriellu -->
        <path d="M108 126 L122 68 L130 34 L144 22 L166 20 L182 30 L190 58 L204 126 Z" fill="${grad}"/>
        <!-- Glowing orange sunset West Face -->
        <path d="M108 126 L122 68 L130 34 L144 22 L156 22 L152 126 Z" fill="${rLite}" opacity="0.58"/>
        <!-- Crisp vertical limestone dihedral lines -->
        <path d="M144 24 L138 112 M162 22 L160 112 M176 28 L182 112" stroke="${rShad}" stroke-width="1.3" opacity="0.42"/>
        <!-- Shadowed East pillar -->
        <path d="M164 20 L182 30 L190 58 L204 126 L160 126 Z" fill="${rShad}" opacity="0.42"/>
        <!-- Cantabrian sea of clouds swirling around the base -->
        <g fill="${snow}" opacity="0.40">
          <ellipse cx="48" cy="106" rx="60" ry="15"/>
          <ellipse cx="122" cy="112" rx="68" ry="16"/>
          <ellipse cx="204" cy="110" rx="66" ry="15"/>
          <ellipse cx="276" cy="104" rx="58" ry="14"/>
        </g>
      `;

    case 'tre-cime':
      // Three colossal vertical Dolomite towers glowing with rose-gold Enrosadira light
      return `
        <!-- Far Dolomite spires -->
        <path d="M-8 126 L-8 84 L48 64 L82 88 L244 86 L284 62 L328 84 L328 126 Z" fill="${rShad}" opacity="0.42"/>
        <!-- Cima Ovest (left tower) -->
        <path d="M68 126 L78 58 L90 36 L104 34 L114 58 L122 126 Z" fill="${grad}"/>
        <path d="M78 58 L90 36 L98 35 L94 120 L74 120 Z" fill="${rLite}" opacity="0.46"/>
        <!-- Cima Grande (central cathedral tower) -->
        <path d="M126 126 L138 44 L152 18 L168 18 L182 42 L196 126 Z" fill="${grad}"/>
        <path d="M138 44 L152 18 L162 18 L158 124 L132 124 Z" fill="${rLite}" opacity="0.52"/>
        <!-- Cima Piccola (sharp right needle) -->
        <path d="M202 126 L216 56 L228 32 L238 34 L246 60 L258 126 Z" fill="${grad}"/>
        <path d="M216 56 L228 32 L232 33 L228 122 L208 122 Z" fill="${rLite}" opacity="0.44"/>
        <!-- Vertical yellow/rose Dolomite dihedral fissures -->
        <path d="M96 36 L94 106 M158 20 L156 108 M172 26 L176 108 M232 36 L234 104" stroke="${rShad}" stroke-width="1.2" opacity="0.45"/>
        <!-- Warm rose Enrosadira mist along base -->
        <ellipse cx="160" cy="112" rx="185" ry="20" fill="${acc}" opacity="0.22"/>
        <ellipse cx="160" cy="116" rx="170" ry="16" fill="${fog}" opacity="0.28"/>
      `;

    case 'mont-blanc':
      // Massive stratospheric white glacial dome + flanking sharp Aiguilles under deep cobalt sky
      return `
        <!-- Sharp granite Aiguilles flanking left & right -->
        <path d="M18 126 L44 58 L54 44 L66 64 L82 126 Z" fill="${rShad}" opacity="0.82"/>
        <path d="M236 126 L254 52 L264 38 L276 62 L298 126 Z" fill="${rShad}" opacity="0.80"/>
        <!-- Massive bright white Mont Blanc dome -->
        <path d="M-8 126 L36 86 Q96 42 158 22 Q220 38 286 86 L328 126 Z" fill="${snow}" opacity="0.92"/>
        <!-- Cool glacier blue shadowed right hemisphere -->
        <path d="M158 22 Q220 38 286 86 L328 126 L168 126 Q178 72 158 22 Z" fill="#60a5fa" opacity="0.34"/>
        <path d="M178 36 Q226 56 268 88 L228 102 Q196 68 178 36 Z" fill="#1e3a8a" opacity="0.24"/>
        <!-- Arête des Bosses curving ridge glint -->
        <path d="M62 84 Q112 52 158 22" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.85"/>
        <!-- High stratospheric cloud deck below -->
        <g fill="#f8fafc" opacity="0.45">
          <ellipse cx="64" cy="112" rx="74" ry="14"/>
          <ellipse cx="176" cy="116" rx="84" ry="15"/>
          <ellipse cx="278" cy="110" rx="64" ry="13"/>
        </g>
      `;

    case 'matterhorn':
      // Iconic curved asymmetric pyramid with crisp sunlit/shadowed Hörnli ridge split
      return `
        <!-- Far Pennine shoulder ridge -->
        <path d="M-8 126 L-8 88 L68 74 L126 88 L206 86 L264 72 L328 90 L328 126 Z" fill="${rShad}" opacity="0.40"/>
        <!-- Unmistakable hooked pyramid of the Matterhorn -->
        <path d="M24 126 L88 86 Q128 54 150 22 Q160 12 164 16 Q176 42 204 72 L248 96 L296 126 Z" fill="${grad}"/>
        <!-- Sunlit East Face (left) -->
        <path d="M24 126 L88 86 Q128 54 150 22 L160 14 Q158 58 142 126 Z" fill="${rLite}" opacity="0.42"/>
        <!-- Iconic deep shadowed North Face (right) -->
        <path d="M160 14 Q176 42 204 72 L248 96 L296 126 L142 126 Q158 58 160 14 Z" fill="${rShad}" opacity="0.62"/>
        <!-- Crisp sunlit Hörnli ridge snowline -->
        <path d="M160 15 Q156 54 142 110" fill="none" stroke="${snow}" stroke-width="1.8" opacity="0.88"/>
        <path d="M150 24 Q134 48 118 60 L146 66 Z" fill="${snow}" opacity="0.72"/>
        <path d="M168 28 Q186 52 204 72 L176 74 Z" fill="${snow}" opacity="0.46"/>
        <ellipse cx="160" cy="116" rx="170" ry="16" fill="${fog}" opacity="0.26"/>
      `;

    case 'eiger':
    default:
      // Towering dark concave North Face (Nordwand) + iconic White Spider snow patch + storm swirl
      return `
        <!-- Stormy alpine cloud swirls flanking Nordwand -->
        <ellipse cx="48" cy="54" rx="58" ry="14" fill="${fog}" opacity="0.30"/>
        <ellipse cx="272" cy="48" rx="64" ry="15" fill="${fog}" opacity="0.32"/>
        <!-- Colossal concave dark limestone wall of the Eiger -->
        <path d="M-8 126 L26 88 L88 52 L148 20 Q164 14 176 24 L234 62 L292 94 L328 126 Z" fill="${grad}"/>
        <!-- Sweeping sunlit Mittellegi snow crest (left edge) -->
        <path d="M88 52 L148 20 L164 18 L154 44 L106 66 Z" fill="${snow}" opacity="0.74"/>
        <!-- Dark overhanging vertical rock band -->
        <path d="M132 54 L176 24 L234 62 L256 126 L112 126 Z" fill="${rShad}" opacity="0.62"/>
        <!-- Iconic "White Spider" (Weiße Spinne) snowfield in upper face -->
        <path d="M154 50 L168 42 L182 54 L176 62 L188 70 L170 68 L160 76 L154 64 L142 66 L152 58 Z" fill="${snow}" opacity="0.88"/>
        <!-- Dramatic lower Hinterstoisser diagonal snow ramp -->
        <path d="M108 86 L158 76 L146 90 L98 98 Z" fill="${snow}" opacity="0.46"/>
        <ellipse cx="160" cy="116" rx="180" ry="16" fill="${fog}" opacity="0.28"/>
      `;
  }
}

/**
 * Generates a rich, 320x126 atmospheric SVG hero banner unique to each of the 14 mountains,
 * highlighting its recognizable silhouette, geology, lighting, and iconic landmark.
 */
export function renderMountainHeroBannerSvg(mountain: MountainDefinition): string {
  const safeId = esc(mountain.id.replace(/[^a-zA-Z0-9_-]/g, '_'));
  const { palette } = mountain;

  // Position poster sun thoughtfully per peak mood
  const sunX =
    mountain.id === 'teide' || mountain.id === 'mulhacen' || mountain.id === 'naranjo'
      ? 258
      : mountain.id === 'tre-cime' || mountain.id === 'aneto'
        ? 236
        : 66;
  const sunY = mountain.id === 'naranjo' || mountain.id === 'tre-cime' ? 40 : 30;

  return `
    <svg class="peak-hero-svg" viewBox="0 0 320 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky-${safeId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${esc(palette.skyTop)}"/>
          <stop offset="56%" stop-color="${esc(palette.skyMid)}"/>
          <stop offset="100%" stop-color="${esc(palette.skyBottom)}"/>
        </linearGradient>
        <radialGradient id="sun-${safeId}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${esc(palette.sunOrMoon)}" stop-opacity="0.72"/>
          <stop offset="38%" stop-color="${esc(palette.accent)}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${esc(palette.sunOrMoon)}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="rock-${safeId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${esc(palette.rockHighlight)}"/>
          <stop offset="48%" stop-color="${esc(palette.rockBase)}"/>
          <stop offset="100%" stop-color="${esc(palette.rockShadow)}"/>
        </linearGradient>
      </defs>

      <!-- Multi-stop atmospheric alpine sky -->
      <rect width="320" height="126" fill="url(#sky-${safeId})"/>

      <!-- Glowing poster sun / moon -->
      <circle cx="${sunX}" cy="${sunY}" r="54" fill="url(#sun-${safeId})"/>
      <circle cx="${sunX}" cy="${sunY}" r="14" fill="${esc(palette.sunOrMoon)}" opacity="0.9"/>

      <!-- High subtle clouds -->
      <g fill="${esc(palette.snowOrDust)}" opacity="0.16">
        <rect x="24" y="22" width="66" height="6" rx="3"/>
        <rect x="218" y="30" width="76" height="5" rx="2.5"/>
      </g>

      <!-- Custom recognizable massif illustration for this mountain -->
      ${renderCustomMassif(mountain, safeId)}
    </svg>
  `;
}
