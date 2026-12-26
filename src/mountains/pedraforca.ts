import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Pedraforca (Pollegó Superior, 2.506 m) — Berguedà / Alt Urgell, Cataluña, España.
 * Montaña emblemática del montañismo catalán dentro del Parc Natural del Cadí-Moixeró
 * y Paratge Natural d'Interès Nacional del Massís del Pedraforca.
 *
 * Mecánica distintiva: «twin_saddle_wind» — ráfagas canalizadas a través de l'Enforcadura
 * (2.356 m), la célebre horcada en U entre el Pollegó Superior y el Pollegó Inferior (2.445 m).
 */
export const pedraforcaMountain: MountainDefinition = {
  id: 'pedraforca',
  order: 6,
  name: 'Pedraforca',
  localName: 'El Pedraforca · Pollegó Superior',
  country: 'España',
  region: 'Berguedà / Alt Urgell, Cataluña',
  range: 'Prepirineo Catalán · Sierra del Cadí-Moixeró',
  summitElevationM: 2506,
  baseElevationM: 1675,
  coordinates: '42°14′13″N 1°41′49″E',
  protectedArea:
    "Parc Natural del Cadí-Moixeró · Paratge Natural d'Interès Nacional del Massís del Pedraforca",
  culturalNote:
    'Símbolo del excursionismo catalán junto a Montserrat y el Canigó, su inconfundible horcada de caliza cretácica preside el escudo del Berguedà. Desde el histórico Refugi Lluís Estasen (1949) se respeta un macizo protegido de gran fragilidad ecológica.',
  difficulty: 3,
  difficultyLabel: 'Técnico',
  estimatedTimeSec: 115,
  summitY: 2240,
  palette: {
    skyTop: '#16528e',
    skyMid: '#3d8bc9',
    skyBottom: '#b9dbf2',
    sunOrMoon: '#ffe08a',
    distantRange: '#365848',
    midSilhouette: '#264536',
    rockBase: '#cfc9bc',
    rockShadow: '#7b7870',
    rockHighlight: '#ece6d8',
    accent: '#d98a36',
    snowOrDust: '#f2efe8',
    fogTint: 'rgba(218, 236, 248, 0.24)',
  },
  // Silueta bífida en 16 puntos: Pollegó Superior (1.00), profunda horcada en U de l'Enforcadura (0.56) y Pollegó Inferior (0.91)
  silhouetteProfile: [
    0.14, 0.22, 0.36, 0.58, 0.84, 1.0, 0.86, 0.62,
    0.56, 0.6, 0.82, 0.91, 0.72, 0.44, 0.26, 0.16,
  ],
  signatureMechanic: 'twin_saddle_wind',
  signatureTitle: "Viento de l'Enforcadura",
  signatureVisualCue:
    'Ráfagas laterales canalizadas entre los dos pollegons agitan polvo calizo y nubes rasgadas',
  uniqueHazardName: "Ráfagas en l'Enforcadura",
  ambientAudioProfile: 'alpine_wind',
  sections: [
    {
      id: 'gresolet-estasen',
      name: 'Bosque de Gresolet y Estasen',
      nameEn: 'Gresolet Forest & Estasen',
      startY: 0,
      endY: 560,
      elevationStartM: 1675,
      elevationEndM: 1885,
      skyShift: 'rgba(38, 86, 62, 0.14)',
      ambientNote:
        'Desde el Refugi Lluís Estasen (1.675 m), por encima del Mirador de Gresolet, los pinos negros del Berguedà ceden paso a los primeros contrafuertes de caliza pálida.',
      windBase: 0.08,
      hazardIntensity: 0.15,
    },
    {
      id: 'canal-verdet',
      name: 'Canal del Verdet',
      nameEn: 'Verdet Gully',
      startY: 560,
      endY: 1160,
      elevationStartM: 1885,
      elevationEndM: 2145,
      skyShift: 'rgba(207, 201, 188, 0.12)',
      ambientNote:
        'Trepada clásica por chimeneas de caliza gris-crema pulida y bloques sueltos hacia el Coll del Verdet, asomada a la muralla norte.',
      windBase: 0.22,
      hazardIntensity: 0.42,
    },
    {
      id: 'enforcadura-viento',
      name: "L'Enforcadura del Viento",
      nameEn: "Windy Enforcadura Saddle",
      startY: 1160,
      endY: 1740,
      elevationStartM: 2145,
      elevationEndM: 2356,
      skyShift: 'rgba(61, 139, 201, 0.18)',
      ambientNote:
        'La escotadura en U a 2.356 m, tallada sobre margas erosionadas sobre la Tartera de Saldes, acelera ráfagas cruzadas entre ambos pollegons.',
      windBase: 0.52,
      hazardIntensity: 0.78,
    },
    {
      id: 'pollego-superior',
      name: 'Pollegó Superior',
      nameEn: 'Pollegó Superior Summit Ridge',
      startY: 1740,
      endY: 2240,
      elevationStartM: 2356,
      elevationEndM: 2506,
      skyShift: 'rgba(217, 138, 54, 0.16)',
      ambientNote:
        'Arista aérea final de caliza cretácica hasta los 2.506 m del Pollegó Superior, con el Pollegó Inferior (2.445 m) y la sierra del Cadí frente a ti.',
      windBase: 0.36,
      hazardIntensity: 0.62,
    },
  ],
  landmarks: [
    {
      name: 'Refugi Lluís Estasen',
      y: 80,
      side: 'left',
      kind: 'refuge',
    },
    {
      name: "L'Enforcadura",
      y: 1460,
      side: 'center',
      kind: 'twin_peak',
    },
    {
      name: 'Pollegó Inferior',
      y: 1960,
      side: 'right',
      kind: 'spire',
    },
  ],
  fauna: [
    {
      id: 'ped-isard',
      name: 'Isard (Rebeco pirenaico)',
      nameEn: 'Pyrenean Chamois',
      species: 'Rupicapra pyrenaica',
      yRange: [420, 1480],
      iconKind: 'chamois',
      fact: 'Sus pezuñas elásticas le permiten atravesar a gran velocidad los canchales de la Tartera de Saldes y las cornisas calizas del Cadí-Moixeró.',
    },
    {
      id: 'ped-trencalos',
      name: 'Trencalòs (Quebrantahuesos)',
      nameEn: 'Bearded Vulture',
      species: 'Gypaetus barbatus',
      yRange: [1180, 2220],
      iconKind: 'eagle',
      fact: 'Aprovecha las corrientes térmicas y el viento encajonado de la sierra del Cadí-Moixeró para planear sin esfuerzo con casi tres metros de envergadura.',
    },
    {
      id: 'ped-gralla',
      name: 'Gralla de bec groc (Chova piquigualda)',
      nameEn: 'Alpine Chough',
      species: 'Pyrrhocorax graculus',
      yRange: [1480, 2240],
      iconKind: 'bird',
      fact: 'Sus bandadas acrobáticas juegan con las ráfagas de l’Enforcadura y acompañan a menudo a los montañeros en la cima del Pollegó Superior.',
    },
  ],
  collectibles: [
    {
      id: 'ped-col-1',
      name: 'Fósil marino del Cretácico',
      nameEn: 'Cretaceous Marine Fossil',
      category: 'relic',
      holdId: 'ped-8',
      description:
        'Resto calcáreo incrustado en la pared de la Canal del Verdet: recuerda que la roca del Pedraforca nació bajo un antiguo mar tropical.',
      rewardCoins: 65,
    },
    {
      id: 'ped-col-2',
      name: 'Clavija clásica del Estasen',
      nameEn: 'Classic Estasen Piton',
      category: 'gear',
      holdId: 'ped-19',
      description:
        'Testigo de hierro forjado en el corredor ventoso de l’Enforcadura, homenaje a las primeras generaciones de alpinistas catalanes.',
      rewardCoins: 85,
    },
    {
      id: 'ped-col-3',
      name: 'Pluma dorada de Trencalòs',
      nameEn: 'Bearded Vulture Feather',
      category: 'fauna',
      holdId: 'ped-29',
      description:
        'Pluma teñida de óxido ferroso hallada en la cresta expuesta frente al Pollegó Inferior, vestigio silencioso del gran planeador del Cadí.',
      rewardCoins: 95,
    },
  ],
  holds: [
    // --- Sección 1: Bosque de Gresolet y Estasen (0..560) ---
    makeHold({
      id: 'ped-0',
      x: 210,
      y: 40,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Refugi Estasen',
    }),
    makeHold({
      id: 'ped-1',
      x: 248,
      y: 138,
      type: 'solid',
      branch: 'main',
    }),
    makeHold({
      id: 'ped-2',
      x: 184,
      y: 242,
      type: 'solid',
      branch: 'main',
    }),
    makeHold({
      id: 'ped-3',
      x: 266,
      y: 344,
      type: 'loose',
      branch: 'main',
      crumbleTime: 1.9,
    }),
    makeHold({
      id: 'ped-4',
      x: 196,
      y: 458,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Pinar de Gresolet',
    }),

    // --- Sección 2: Canal del Verdet (560..1160) ---
    // Rama segura (caliza firme a la izquierda)
    makeHold({
      id: 'ped-5',
      x: 122,
      y: 566,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'ped-6',
      x: 146,
      y: 684,
      type: 'solid',
      branch: 'safe',
    }),
    // Rama arriesgada (espolón suelto a la derecha con coleccionable #1)
    makeHold({
      id: 'ped-7',
      x: 294,
      y: 584,
      type: 'loose',
      branch: 'risky',
      crumbleTime: 1.65,
    }),
    makeHold({
      id: 'ped-8',
      x: 318,
      y: 710,
      type: 'solid',
      branch: 'risky',
      collectibleId: 'ped-col-1',
    }),
    // Checkpoint #1 (~y 800)
    makeHold({
      id: 'ped-9',
      x: 214,
      y: 804,
      type: 'crack',
      branch: 'main',
      landmarkTag: 'Canal del Verdet',
    }),
    // Tramo alto de la canal: pedrera suelta segura vs. corredor ventoso arriesgado
    makeHold({
      id: 'ped-10',
      x: 132,
      y: 916,
      type: 'loose',
      branch: 'safe',
      crumbleTime: 1.8,
    }),
    makeHold({
      id: 'ped-11',
      x: 112,
      y: 1032,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'ped-12',
      x: 290,
      y: 936,
      type: 'solid',
      branch: 'risky',
      special: 'wind_gate',
    }),
    makeHold({
      id: 'ped-13',
      x: 314,
      y: 1054,
      type: 'loose',
      branch: 'risky',
      crumbleTime: 1.6,
    }),
    // Repisa de descanso #2
    makeHold({
      id: 'ped-14',
      x: 206,
      y: 1154,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Coll del Verdet',
    }),

    // --- Sección 3: L'Enforcadura del Viento (1160..1740) ---
    // Rama segura resguardada en el muro izquierdo
    makeHold({
      id: 'ped-15',
      x: 114,
      y: 1262,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'ped-16',
      x: 86,
      y: 1374,
      type: 'loose',
      branch: 'safe',
      crumbleTime: 1.75,
    }),
    makeHold({
      id: 'ped-17',
      x: 128,
      y: 1480,
      type: 'solid',
      branch: 'safe',
    }),
    // Rama arriesgada: puerta de viento central en la horcada con coleccionable #2
    makeHold({
      id: 'ped-18',
      x: 278,
      y: 1288,
      type: 'solid',
      branch: 'risky',
      special: 'wind_gate',
    }),
    makeHold({
      id: 'ped-19',
      x: 314,
      y: 1424,
      type: 'loose',
      branch: 'risky',
      special: 'wind_gate',
      crumbleTime: 1.55,
      collectibleId: 'ped-col-2',
    }),
    // Checkpoint #2 (~y 1560) en el corazón de l'Enforcadura
    makeHold({
      id: 'ped-20',
      x: 218,
      y: 1560,
      type: 'crack',
      branch: 'main',
      special: 'wind_gate',
      landmarkTag: "L'Enforcadura",
    }),
    // Borde de la Tartera de Saldes (segura suelta) vs. salto aéreo al viento (arriesgada)
    makeHold({
      id: 'ped-21',
      x: 132,
      y: 1664,
      type: 'loose',
      branch: 'safe',
      crumbleTime: 1.7,
      landmarkTag: 'Tartera de Saldes',
    }),
    makeHold({
      id: 'ped-22',
      x: 302,
      y: 1678,
      type: 'solid',
      branch: 'risky',
      special: 'wind_gate',
    }),
    makeHold({
      id: 'ped-23',
      x: 206,
      y: 1770,
      type: 'solid',
      branch: 'main',
      special: 'wind_gate',
    }),

    // --- Sección 4: Pollegó Superior (1740..2240) ---
    // Repisa de descanso #3 antes del asalto final
    makeHold({
      id: 'ped-24',
      x: 108,
      y: 1864,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Arista del Calderer',
    }),
    // Rama segura por diedro calizo resguardado
    makeHold({
      id: 'ped-25',
      x: 98,
      y: 1972,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'ped-26',
      x: 128,
      y: 2078,
      type: 'loose',
      branch: 'safe',
      crumbleTime: 1.7,
    }),
    makeHold({
      id: 'ped-27',
      x: 170,
      y: 2164,
      type: 'solid',
      branch: 'safe',
    }),
    // Rama arriesgada: cresta aérea al viento frente al Pollegó Inferior con coleccionable #3
    makeHold({
      id: 'ped-28',
      x: 248,
      y: 1966,
      type: 'solid',
      branch: 'risky',
      special: 'wind_gate',
    }),
    makeHold({
      id: 'ped-29',
      x: 322,
      y: 2066,
      type: 'loose',
      branch: 'risky',
      special: 'wind_gate',
      crumbleTime: 1.5,
      collectibleId: 'ped-col-3',
    }),
    makeHold({
      id: 'ped-30',
      x: 272,
      y: 2158,
      type: 'solid',
      branch: 'risky',
      special: 'wind_gate',
    }),
    // Cumbre: Pollegó Superior (2.506 m)
    makeHold({
      id: 'ped-31',
      x: 210,
      y: 2240,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Pollegó Superior (2.506 m)',
    }),
  ],
  fissures: [
    {
      id: 'ped-fis-1',
      y: 1365,
      height: 38,
      xMin: 145,
      xMax: 268,
      side: 'center',
      style: 'chasm',
      label: "Brecha de l'Enforcadura",
    },
    {
      id: 'ped-fis-2',
      y: 1865,
      height: 34,
      xMin: 185,
      xMax: 420,
      side: 'right',
      style: 'overhang_roof',
      label: 'Techo del Calderer',
    },
  ],
  summitReward: {
    postcardId: 'postcard-pedraforca',
    postcardTitle: 'Horcada del Pedraforca · 2.506 m',
    postcardQuote:
      'Entre el Pollegó Superior y el Inferior, el viento del Cadí esculpe la silueta más querida de Cataluña.',
    flagId: 'flag-pedraforca',
    flagName: 'Banderín del Pedraforca',
    flagColors: ['#d98a36', '#ece6d8', '#264536'],
    coins: 240,
  },
};
