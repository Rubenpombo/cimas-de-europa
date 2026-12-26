import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Teide (Echeyde) — 3.715 m (IGN), Tenerife, Islas Canarias, España.
 * Techo de España y de todas las islas del océano Atlántico.
 * Parque Nacional del Teide, Patrimonio Mundial de la UNESCO desde 2007.
 */
export const teideMountain: MountainDefinition = {
  id: 'teide',
  order: 4,
  name: 'Teide',
  localName: 'Echeyde',
  country: 'España',
  region: 'Tenerife, Islas Canarias',
  range: 'Complejo Volcánico Teide-Pico Viejo',
  summitElevationM: 3715,
  baseElevationM: 2350,
  coordinates: '28°16′23″N 16°38′22″O',
  protectedArea: 'Parque Nacional del Teide (Patrimonio Mundial UNESCO, 2007)',
  culturalNote:
    'Los guanches veneraban al volcán como Echeyde, montaña sagrada donde habitaba Guayota y fuente de obsidiana en Las Cañadas. En la realidad, el último tramo al cráter por el sendero Telesforo Bravo exige permiso previo gratuito del Parque Nacional para proteger su frágil entorno volcánico.',
  difficulty: 2,
  difficultyLabel: 'Moderado',
  estimatedTimeSec: 100,
  summitY: 2050,
  palette: {
    skyTop: '#0B1E47',
    skyMid: '#1C4B8F',
    skyBottom: '#6CA4D9',
    sunOrMoon: '#FFE29A',
    distantRange: '#3B4A68',
    midSilhouette: '#5A3A2E',
    rockBase: '#332E30',
    rockShadow: '#1A171A',
    rockHighlight: '#C97B4B',
    accent: '#F5B700',
    snowOrDust: '#E8D5B5',
    fogTint: 'rgba(234, 226, 214, 0.28)',
  },
  // 16 puntos normalizados (0..1): borde de Las Cañadas, domo de Pico Viejo a la izquierda,
  // cono simétrico icónico de El Pilón coronando al centro-derecha y loma de Montaña Blanca.
  silhouetteProfile: [
    0.24, 0.27, 0.36, 0.50, 0.53, 0.48, 0.56, 0.72,
    0.89, 1.0, 0.89, 0.70, 0.54, 0.44, 0.34, 0.26,
  ],
  signatureMechanic: 'volcanic_thermal',
  signatureTitle: 'Térmicas Volcánicas',
  signatureVisualCue: 'Columnas cálidas de vapor sulfuroso ámbar que impulsan los saltos verticales',
  uniqueHazardName: 'Fumarola y Pómez Suelta',
  ambientAudioProfile: 'volcanic',
  sections: [
    {
      id: 'las-canadas',
      name: 'Las Cañadas y Roques',
      nameEn: 'Las Cañadas & Roques',
      startY: 0,
      endY: 520,
      elevationStartM: 2350,
      elevationEndM: 2700,
      skyShift: '#235AA8',
      ambientNote:
        'Caldera de Las Cañadas sobre el mar de nubes atlántico, flanqueada por los Roques de García y coladas de basalto.',
      windBase: 0.12,
      hazardIntensity: 0.22,
    },
    {
      id: 'montana-blanca',
      name: 'Montaña Blanca',
      nameEn: 'Montaña Blanca',
      startY: 520,
      endY: 1080,
      elevationStartM: 2700,
      elevationEndM: 3100,
      skyShift: '#1A478B',
      ambientNote:
        'Pendientes doradas de piedra pómez salpicadas por los Huevos del Teide, enormes bolas de lava acrecionada.',
      windBase: 0.24,
      hazardIntensity: 0.44,
    },
    {
      id: 'altavista-rambleta',
      name: 'Refugio de Altavista y Rambleta',
      nameEn: 'Altavista Refuge & La Rambleta',
      startY: 1080,
      endY: 1620,
      elevationStartM: 3100,
      elevationEndM: 3555,
      skyShift: '#12336B',
      ambientNote:
        'Coladas oscuras de obsidiana y basalto pasando por el Refugio de Altavista (3.270 m) hasta La Rambleta y el Teleférico (3.555 m).',
      windBase: 0.34,
      hazardIntensity: 0.62,
    },
    {
      id: 'pilon-de-azucar',
      name: 'El Pilón de Azúcar',
      nameEn: 'El Pilón Summit Cone',
      startY: 1620,
      endY: 2050,
      elevationStartM: 3555,
      elevationEndM: 3715,
      skyShift: '#0B1E47',
      ambientNote:
        'Cono terminal de lava oxidada con fumarolas de azufre; el acceso real por el sendero Telesforo Bravo está regulado con permiso del Parque.',
      windBase: 0.42,
      hazardIntensity: 0.76,
    },
  ],
  landmarks: [
    { name: 'Roques de García', y: 245, side: 'left', kind: 'spire' },
    { name: 'Cono de Montaña Blanca', y: 690, side: 'right', kind: 'volcano_cone' },
    { name: 'Refugio de Altavista (3.270 m)', y: 1120, side: 'left', kind: 'shelter' },
    { name: 'La Rambleta · Teleférico (3.555 m)', y: 1625, side: 'right', kind: 'cable_car' },
    { name: 'Cráter del Teide (3.715 m)', y: 2015, side: 'center', kind: 'crater' },
  ],
  fauna: [
    {
      id: 'teide-lagarto-tizon',
      name: 'Lagarto tizón',
      nameEn: 'Tenerife lizard',
      species: 'Gallotia galloti',
      yRange: [40, 780],
      iconKind: 'lizard',
      fact: 'Reptil endémico de Tenerife y La Palma; los machos exhiben ocelos azul cobalto y se asolean sobre el basalto de Las Cañadas.',
    },
    {
      id: 'teide-pinzon-azul',
      name: 'Pinzón azul del Teide',
      nameEn: 'Tenerife blue chaffinch',
      species: 'Fringilla teydea',
      yRange: [560, 1360],
      iconKind: 'bird',
      fact: 'Ave endémica emblemática de Tenerife, símbolo natural de la isla y habitante de la corona forestal que rodea el Parque Nacional.',
    },
    {
      id: 'teide-halcon-tagarote',
      name: 'Halcón tagarote',
      nameEn: 'Barbary falcon',
      species: 'Falco pelegrinoides',
      yRange: [1220, 1980],
      iconKind: 'eagle',
      fact: 'Rapaz protegida de vuelo fulgurante que aprovecha las corrientes térmicas del volcán para patrullar los riscos de alta montaña.',
    },
  ],
  collectibles: [
    {
      id: 'teide-obsidiana',
      name: 'Obsidiana de Echeyde',
      nameEn: 'Echeyde Obsidian',
      category: 'relic',
      holdId: 'tei-4',
      description:
        'Vidrio volcánico negro tallado históricamente por los guanches en Las Cañadas; hoy se observa sin alterar el patrimonio del Parque.',
      rewardCoins: 35,
    },
    {
      id: 'teide-cristal-azufre',
      name: 'Cristal de Azufre',
      nameEn: 'Volcanic Sulfur Crystal',
      category: 'relic',
      holdId: 'tei-13',
      description:
        'Cristalización amarillo ámbar junto a una chimenea térmica que testimonia la actividad geotérmica latente del Teide.',
      rewardCoins: 45,
    },
    {
      id: 'teide-pluma-tagarote',
      name: 'Pluma de Halcón Tagarote',
      nameEn: 'Barbary Falcon Feather',
      category: 'fauna',
      holdId: 'tei-26',
      description:
        'Pluma arrastrada por las térmicas de El Pilón de Azúcar, recuerdo del señor de los cielos volcánicos canarios.',
      rewardCoins: 55,
    },
  ],
  holds: [
    // ── Sección 1: Las Cañadas y Roques (y: 40..520) ──
    makeHold({ id: 'tei-0', x: 210, y: 40, type: 'ledge', branch: 'main', landmarkTag: 'Las Cañadas' }),
    makeHold({ id: 'tei-1', x: 252, y: 140, type: 'solid', branch: 'main' }),
    makeHold({ id: 'tei-2', x: 162, y: 245, type: 'solid', branch: 'main', landmarkTag: 'Roques de García' }),
    // Bifurcación 1: basalto seguro a la izquierda vs. primera térmica arriesgada a la derecha
    makeHold({ id: 'tei-3', x: 92, y: 345, type: 'solid', branch: 'safe' }),
    makeHold({
      id: 'tei-4',
      x: 288,
      y: 340,
      type: 'solid',
      branch: 'risky',
      special: 'thermal_vent',
      collectibleId: 'teide-obsidiana',
    }),
    // Repisa de descanso #1
    makeHold({ id: 'tei-5', x: 184, y: 445, type: 'ledge', branch: 'main' }),

    // ── Sección 2: Montaña Blanca (y: 520..1080) ──
    makeHold({
      id: 'tei-6',
      x: 274,
      y: 555,
      type: 'loose',
      branch: 'main',
      crumbleTime: 1.85,
      landmarkTag: 'Montaña Blanca',
    }),
    makeHold({ id: 'tei-7', x: 170, y: 650, type: 'solid', branch: 'safe' }),
    makeHold({
      id: 'tei-8',
      x: 340,
      y: 655,
      type: 'loose',
      branch: 'risky',
      special: 'thermal_vent',
      crumbleTime: 1.7,
    }),
    // Checkpoint #1 (grieta en basalto, y = 740)
    makeHold({ id: 'tei-9', x: 236, y: 740, type: 'crack', branch: 'main', landmarkTag: 'Huevos del Teide' }),
    // Bifurcación 2: escalera de basalto segura a la izquierda vs. chimenea térmica rápida a la derecha
    makeHold({ id: 'tei-10', x: 122, y: 860, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tei-11', x: 88, y: 990, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tei-12', x: 326, y: 885, type: 'solid', branch: 'risky', special: 'thermal_vent' }),
    makeHold({
      id: 'tei-13',
      x: 318,
      y: 1035,
      type: 'loose',
      branch: 'risky',
      special: 'thermal_vent',
      crumbleTime: 1.6,
      collectibleId: 'teide-cristal-azufre',
    }),

    // ── Sección 3: Refugio de Altavista y Rambleta (y: 1080..1620) ──
    // Repisa de descanso #2 (Refugio de Altavista)
    makeHold({
      id: 'tei-14',
      x: 192,
      y: 1120,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Refugio de Altavista',
    }),
    makeHold({ id: 'tei-15', x: 314, y: 1230, type: 'solid', branch: 'main', special: 'thermal_vent' }),
    makeHold({ id: 'tei-16', x: 168, y: 1335, type: 'solid', branch: 'safe' }),
    makeHold({
      id: 'tei-17',
      x: 344,
      y: 1360,
      type: 'loose',
      branch: 'risky',
      special: 'thermal_vent',
      crumbleTime: 1.55,
    }),
    // Checkpoint #2 (grieta en colada de obsidiana, y = 1440)
    makeHold({ id: 'tei-18', x: 230, y: 1440, type: 'crack', branch: 'main', landmarkTag: 'Colada de Obsidiana' }),
    makeHold({ id: 'tei-19', x: 116, y: 1535, type: 'solid', branch: 'safe' }),
    makeHold({
      id: 'tei-20',
      x: 332,
      y: 1545,
      type: 'loose',
      branch: 'risky',
      special: 'thermal_vent',
      crumbleTime: 1.55,
    }),

    // ── Sección 4: El Pilón de Azúcar (y: 1620..2050) ──
    // Repisa de descanso #3 (La Rambleta / Teleférico)
    makeHold({
      id: 'tei-21',
      x: 222,
      y: 1625,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'La Rambleta (3.555 m)',
    }),
    makeHold({
      id: 'tei-22',
      x: 112,
      y: 1724,
      type: 'solid',
      branch: 'main',
      landmarkTag: 'Sendero Telesforo Bravo',
    }),
    // Bifurcación final del cono: flanco seguro de basalto y pómez a la izquierda vs. chimenea de fumarolas a la derecha
    makeHold({ id: 'tei-23', x: 84, y: 1835, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tei-24', x: 146, y: 1945, type: 'loose', branch: 'safe', crumbleTime: 1.75 }),
    makeHold({ id: 'tei-25', x: 284, y: 1815, type: 'solid', branch: 'risky', special: 'thermal_vent' }),
    makeHold({
      id: 'tei-26',
      x: 342,
      y: 1925,
      type: 'loose',
      branch: 'risky',
      special: 'thermal_vent',
      crumbleTime: 1.5,
      collectibleId: 'teide-pluma-tagarote',
    }),
    makeHold({ id: 'tei-27', x: 268, y: 1985, type: 'solid', branch: 'risky', special: 'thermal_vent' }),
    // Cima del Teide
    makeHold({
      id: 'tei-28',
      x: 210,
      y: 2050,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Cima del Teide (3.715 m)',
    }),
  ],
  fissures: [
    {
      id: 'tei-fis-1',
      y: 1230,
      height: 34,
      xMin: 0,
      xMax: 248,
      side: 'left',
      style: 'lava_rift',
      label: 'Grieta de Obsidiana',
    },
    {
      id: 'tei-fis-2',
      y: 1720,
      height: 32,
      xMin: 178,
      xMax: 420,
      side: 'right',
      style: 'overhang_roof',
      label: 'Techo de La Rambleta',
    },
  ],
  summitReward: {
    postcardId: 'postcard-teide',
    postcardTitle: 'Techo de España sobre el Mar de Nubes',
    postcardQuote:
      'Desde los 3.715 m de Echeyde, la sombra triangular del volcán se proyecta sobre el Atlántico al amanecer.',
    flagId: 'flag-teide',
    flagName: 'Banderín del Teide',
    flagColors: ['#FFFFFF', '#0768A9', '#FFCC00'],
    coins: 160,
    unlockOutfitId: 'outfit_teide',
  },
};
