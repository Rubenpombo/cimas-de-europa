import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Montserrat (Sant Jeroni, 1.236 m) — Bages / Anoia / Baix Llobregat, Cataluña, España.
 * Macizo de conglomerado rosado en la Cordillera Prelitoral Catalana, protegido como
 * Parc Natural de la Muntanya de Montserrat desde 1987.
 *
 * Mecánica distintiva: «conglomerate_bolas» — cantos rodados («bolos» o còdols)
 * cementados en la pared que recompensan el agarre limpio y los saltos fluidos en
 * nuestra ruta de iniciación desde la Abadía (720 m) hasta Sant Jeroni (1.236 m).
 */
export const montserratMountain: MountainDefinition = {
  id: 'montserrat',
  order: 1,
  name: 'Montserrat',
  localName: 'Muntanya de Montserrat · Sant Jeroni',
  country: 'España',
  region: 'Bages / Anoia / Baix Llobregat, Cataluña',
  range: 'Cordillera Prelitoral Catalana',
  summitElevationM: 1236,
  baseElevationM: 720,
  coordinates: '41°36′19″N 1°48′41″E',
  protectedArea: 'Parc Natural de la Muntanya de Montserrat',
  culturalNote:
    'La «muntanya serrada» acoge desde el siglo XI la Abadía benedictina de Santa Maria de Montserrat y su histórica Escolanía, referente cultural y espiritual de Cataluña. El Patronat del Parc Natural regula la escalada por sectores para proteger las paredes de nidificación del águila perdicera (Aquila fasciata).',
  difficulty: 1,
  difficultyLabel: 'Iniciación',
  estimatedTimeSec: 75,
  summitY: 1680,
  palette: {
    skyTop: '#164e87',
    skyMid: '#3b82b8',
    skyBottom: '#f2cfa0',
    sunOrMoon: '#ffe29a',
    distantRange: '#6f88a0',
    midSilhouette: '#9b6e5c',
    rockBase: '#c8896b',
    rockShadow: '#7a4c3c',
    rockHighlight: '#eab896',
    accent: '#2f664a',
    snowOrDust: '#f4dfc8',
    fogTint: 'rgba(244, 217, 182, 0.28)',
  },
  // Silueta aserrada en 16 puntos: agujas de Les Agulles y Els Gorros, cumbre de Sant Jeroni (1.00) y el esbelto monolito del Cavall Bernat (0.91)
  silhouetteProfile: [
    0.24, 0.42, 0.3, 0.62, 0.44, 0.78, 0.5, 0.86,
    0.56, 1.0, 0.64, 0.91, 0.52, 0.72, 0.38, 0.22,
  ],
  signatureMechanic: 'conglomerate_bolas',
  signatureTitle: 'Bolos de Conglomerado',
  signatureVisualCue:
    'Cantos rodados ocre-rosados sobresalen de la pared: agarres redondeados que premian el ritmo preciso',
  uniqueHazardName: 'Bolos Sueltos',
  ambientAudioProfile: 'mediterranean',
  sections: [
    {
      id: 'abadia-escaleras',
      name: 'Abadía y Escales dels Pobres',
      nameEn: 'Abbey & Escales dels Pobres',
      startY: 0,
      endY: 580,
      elevationStartM: 720,
      elevationEndM: 920,
      skyShift: 'rgba(242, 207, 160, 0.14)',
      ambientNote:
        'A 720 m de altitud, el ascenso parte junto al Monestir de Montserrat entre encinas, cipreses y los primeros escalones labrados hacia el Pas dels Francesos.',
      windBase: 0.04,
      hazardIntensity: 0.05,
    },
    {
      id: 'agujas-cavall-bernat',
      name: 'Agujas, Gorros y Cavall Bernat',
      nameEn: 'Spires, Gorros & Cavall Bernat',
      startY: 580,
      endY: 1180,
      elevationStartM: 920,
      elevationEndM: 1111,
      skyShift: 'rgba(232, 168, 124, 0.12)',
      ambientNote:
        'El antiguo delta marino petrificado en conglomerado rosado se alza en agujas verticales: los domos de Els Gorros y el legendario monolito del Cavall Bernat (1.111 m).',
      windBase: 0.12,
      hazardIntensity: 0.16,
    },
    {
      id: 'cima-sant-jeroni',
      name: 'Ermita y Cima de Sant Jeroni',
      nameEn: 'Sant Jeroni Hermitage & Summit',
      startY: 1180,
      endY: 1680,
      elevationStartM: 1111,
      elevationEndM: 1236,
      skyShift: 'rgba(59, 130, 184, 0.1)',
      ambientNote:
        'Superada la capilla de Sant Jeroni (1.147 m), la última cresta panorámica culmina en el vértice de 1.236 m, desde donde en días claros se divisan los Pirineos y Mallorca.',
      windBase: 0.18,
      hazardIntensity: 0.2,
    },
  ],
  landmarks: [
    {
      name: 'Abadía de Santa Maria de Montserrat',
      y: 40,
      side: 'left',
      kind: 'monastery',
    },
    {
      name: 'Plaça de Santa Anna',
      y: 620,
      side: 'left',
      kind: 'shelter',
    },
    {
      name: 'Agulla del Cavall Bernat (1.111 m)',
      y: 955,
      side: 'right',
      kind: 'spire',
    },
    {
      name: 'Ermita de Sant Jeroni (1.147 m)',
      y: 1210,
      side: 'left',
      kind: 'ruins',
    },
    {
      name: 'Mirador de Sant Jeroni (1.236 m)',
      y: 1680,
      side: 'center',
      kind: 'shelter',
    },
  ],
  fauna: [
    {
      id: 'mon-fauna-ibex',
      name: 'Cabra montés',
      nameEn: 'Spanish Ibex',
      species: 'Capra pyrenaica',
      yRange: [180, 960],
      iconKind: 'ibex',
      fact: 'Reintroducida con éxito en el Parc Natural de Montserrat en 1995, recorre con agilidad sorprendente las canales y repisas de conglomerado.',
    },
    {
      id: 'mon-fauna-treparriscos',
      name: 'Treparriscos',
      nameEn: 'Wallcreeper',
      species: 'Tichodroma muraria',
      yRange: [600, 1440],
      iconKind: 'bird',
      fact: 'Conocido en catalán como pela-roques, pasa el invierno recorriendo a saltos las paredes verticales de Montserrat mostrando sus alas carmesí.',
    },
    {
      id: 'mon-fauna-aguila',
      name: 'Águila perdicera',
      nameEn: "Bonelli's Eagle",
      species: 'Aquila fasciata',
      yRange: [1060, 1660],
      iconKind: 'eagle',
      fact: 'Rapaz rupícola protegida que nidifica en los cortados más tranquilos del macizo; respetar las regulaciones temporales de escalada garantiza su conservación.',
    },
  ],
  collectibles: [
    {
      id: 'mon-col-codol',
      name: 'Còdol de Conglomerado',
      nameEn: 'Conglomerate Pebble Relic',
      category: 'relic',
      holdId: 'mon-6',
      description:
        'Canto rodado fósil de un antiguo delta fluvial del Eoceno, pulido por el agua hace más de 40 millones de años antes de formar Montserrat.',
      rewardCoins: 25,
    },
    {
      id: 'mon-col-treparriscos',
      name: 'Pluma Carmesí de Pela-roques',
      nameEn: 'Wallcreeper Crimson Feather',
      category: 'fauna',
      holdId: 'mon-14',
      description:
        'Pluma mudada hallada en un resalte del Cavall Bernat, recuerdo del ave más discreta de las paredes montserratinas.',
      rewardCoins: 35,
    },
    {
      id: 'mon-col-meridiano',
      name: 'Señal del Meridiano (1793)',
      nameEn: 'Meridian Triangulation Mark (1793)',
      category: 'relic',
      holdId: 'mon-21',
      description:
        'Réplica del vértice geodésico usado en Sant Jeroni a finales del siglo XVIII para medir el arco Dunkerque–París–Barcelona y definir el metro.',
      rewardCoins: 40,
    },
  ],
  holds: [
    // ── Tramo 1: Abadía y Escales dels Pobres (y: 40..620) ──
    makeHold({
      id: 'mon-0',
      x: 210,
      y: 40,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Monasterio',
    }),
    // Primer salto limpio y muy intuitivo para el onboarding diegético
    makeHold({
      id: 'mon-1',
      x: 245,
      y: 135,
      type: 'solid',
      branch: 'main',
    }),
    makeHold({
      id: 'mon-2',
      x: 175,
      y: 235,
      type: 'solid',
      branch: 'main',
      special: 'bolo',
    }),
    makeHold({
      id: 'mon-3',
      x: 235,
      y: 335,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Escales dels Pobres',
    }),

    // Bifurcación 1: Pas dels Francesos (seguro, izq.) vs Bolos dels Gorros (arriesgado, dcha.)
    makeHold({
      id: 'mon-4',
      x: 138,
      y: 430,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'mon-5',
      x: 104,
      y: 528,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'mon-6',
      x: 330,
      y: 482,
      type: 'loose',
      branch: 'risky',
      special: 'bolo',
      crumbleTime: 1.95,
      collectibleId: 'mon-col-codol',
    }),

    // Checkpoint 1: Plaça de Santa Anna
    makeHold({
      id: 'mon-7',
      x: 205,
      y: 620,
      type: 'crack',
      branch: 'main',
      landmarkTag: 'Plaça de Santa Anna',
    }),

    // ── Tramo 2: Agujas, Gorros y Cavall Bernat (y: 620..1180) ──
    makeHold({
      id: 'mon-8',
      x: 158,
      y: 720,
      type: 'solid',
      branch: 'main',
      special: 'bolo',
    }),
    makeHold({
      id: 'mon-9',
      x: 235,
      y: 818,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Mirador dels Gorros',
    }),

    // Bifurcación 2: Camí Vell (seguro, izq.) vs Aguja del Cavall Bernat (arriesgado, dcha.)
    makeHold({
      id: 'mon-10',
      x: 140,
      y: 910,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'mon-11',
      x: 88,
      y: 1002,
      type: 'ledge',
      branch: 'safe',
    }),
    makeHold({
      id: 'mon-12',
      x: 135,
      y: 1094,
      type: 'solid',
      branch: 'safe',
      special: 'bolo',
    }),
    makeHold({
      id: 'mon-13',
      x: 336,
      y: 955,
      type: 'solid',
      branch: 'risky',
      special: 'bolo',
      landmarkTag: 'Cavall Bernat (1.111 m)',
    }),
    makeHold({
      id: 'mon-14',
      x: 342,
      y: 1092,
      type: 'loose',
      branch: 'risky',
      special: 'bolo',
      crumbleTime: 1.85,
      collectibleId: 'mon-col-treparriscos',
    }),

    // Checkpoint 2: Ermita de Sant Jeroni
    makeHold({
      id: 'mon-15',
      x: 215,
      y: 1180,
      type: 'crack',
      branch: 'main',
      landmarkTag: 'Ermita de Sant Jeroni',
    }),

    // ── Tramo 3: Ermita y Cima de Sant Jeroni (y: 1180..1680) ──
    makeHold({
      id: 'mon-16',
      x: 318,
      y: 1274,
      type: 'solid',
      branch: 'main',
      special: 'bolo',
    }),
    makeHold({
      id: 'mon-17',
      x: 232,
      y: 1372,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Pla de Sant Jeroni',
    }),

    // Bifurcación 3: Escales de Sant Jeroni (seguro, izq.) vs Cresta del Meridiano (arriesgado, dcha.)
    makeHold({
      id: 'mon-18',
      x: 138,
      y: 1455,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'mon-19',
      x: 106,
      y: 1538,
      type: 'solid',
      branch: 'safe',
      special: 'bolo',
    }),
    makeHold({
      id: 'mon-20',
      x: 156,
      y: 1612,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'mon-21',
      x: 328,
      y: 1502,
      type: 'loose',
      branch: 'risky',
      special: 'bolo',
      crumbleTime: 1.8,
      collectibleId: 'mon-col-meridiano',
    }),
    makeHold({
      id: 'mon-22',
      x: 302,
      y: 1602,
      type: 'solid',
      branch: 'risky',
      special: 'bolo',
    }),

    // Cumbre: Sant Jeroni (1.236 m)
    makeHold({
      id: 'mon-23',
      x: 210,
      y: 1680,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Cima Sant Jeroni (1.236 m)',
    }),
  ],
  fissures: [
    {
      id: 'mon-fis-1',
      y: 1278,
      height: 32,
      xMin: 0,
      xMax: 242,
      side: 'left',
      style: 'chasm',
      label: 'Canal de Sant Jeroni',
    },
  ],
  summitReward: {
    postcardId: 'postcard-montserrat',
    postcardTitle: 'Amanecer en Sant Jeroni · 1.236 m',
    postcardQuote:
      'Desde los bolos rosados de Montserrat, toda Cataluña se abre entre los Pirineos y el azul mediterráneo.',
    flagId: 'flag-montserrat',
    flagName: 'Banderín de Montserrat',
    flagColors: ['#f2b705', '#c1272d', '#2f664a'],
    coins: 120,
  },
};
