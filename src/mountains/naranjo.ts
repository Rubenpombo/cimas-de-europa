import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Naranjo de Bulnes (Picu Urriellu) — 2.519 m
 * Macizo Central de los Picos de Europa, Cabrales, Asturias (España).
 *
 * Monolito calcáreo paleozoico y emblema histórico del alpinismo español,
 * coronado por primera vez el 5 de agosto de 1904 por Pedro Pidal y Gregorio
 * Pérez «El Cainejo». Su legendaria Cara Oeste desploma 550 metros de caliza
 * naranja sobre la Vega de Urriellu y el primer Parque Nacional de España (1918).
 */
export const naranjoMountain: MountainDefinition = {
  id: 'naranjo',
  order: 10,
  name: 'Naranjo de Bulnes',
  localName: 'Picu Urriellu',
  country: 'España',
  region: 'Cabrales, Asturias',
  range: 'Picos de Europa (Macizo Central)',
  summitElevationM: 2519,
  baseElevationM: 1953,
  coordinates: '43°12′04″N 4°49′03″O',
  protectedArea: 'Parque Nacional de los Picos de Europa (1918)',
  culturalNote:
    'El Picu Urriellu es el corazón simbólico del montañismo asturiano y español desde que el 5 de agosto de 1904 Pedro Pidal y el pastor Gregorio Pérez «El Cainejo» hollaran su cima. Impulsado por el propio Pidal en 1918, el Parque Nacional de los Picos de Europa protege este karst calizo, sus rebecos y el legado pastoral de Cabrales.',
  difficulty: 4,
  difficultyLabel: 'Exigente',
  estimatedTimeSec: 130,
  summitY: 2380,
  palette: {
    skyTop: '#16243d',
    skyMid: '#6b4760',
    skyBottom: '#f29f58',
    sunOrMoon: '#ffd27d',
    distantRange: '#2f4542',
    midSilhouette: '#3d3440',
    rockBase: '#d97a38',
    rockShadow: '#2b303f',
    rockHighlight: '#ffb764',
    accent: '#2e8b6a',
    snowOrDust: '#f5e7d3',
    fogTint: '#8ab0a4',
  },
  // Silueta icónica de 16 puntos: la pradera de la Vega de Urriellu a los pies
  // del diente monolítico y vertical del Picu Urriellu.
  silhouetteProfile: [
    0.14, 0.18, 0.22, 0.28,
    0.44, 0.78, 0.94, 1.0,
    0.96, 0.91, 0.72, 0.36,
    0.25, 0.20, 0.17, 0.13,
  ],
  signatureMechanic: 'limestone_overhang',
  signatureTitle: 'Desplomes de Caliza',
  signatureVisualCue:
    'Los techos anaranjados de la Cara Oeste premian el encadenamiento dinámico: salta rápido desde un desplome para ganar impulso extra en tu lanzamiento.',
  uniqueHazardName: 'Desplome vertical y niebla cantábrica',
  ambientAudioProfile: 'dolomite_echo',
  sections: [
    {
      id: 'vega-urriellu',
      name: 'Vega de Urriellu',
      nameEn: 'Vega de Urriellu Meadow',
      startY: 0,
      endY: 560,
      elevationStartM: 1953,
      elevationEndM: 2085,
      skyShift: 'rgba(138, 176, 164, 0.16)',
      ambientNote:
        'A 1.953 m, el Refugio Vega de Urriellu vela el circo glaciar donde la niebla cantábrica sube desde Bulnes envolviendo la base del monolito.',
      windBase: 0.08,
      hazardIntensity: 0.15,
    },
    {
      id: 'placas-caliza-naranja',
      name: 'Placas de Caliza Naranja',
      nameEn: 'Orange Limestone Slabs',
      startY: 560,
      endY: 1180,
      elevationStartM: 2085,
      elevationEndM: 2235,
      skyShift: 'rgba(242, 159, 88, 0.14)',
      ambientNote:
        'Caliza paleozoica esculpida en canalizos dorados por el sol del Cantábrico: aquí se bifurcan la clásica Vía Sur Directa de los Martínez (1944) y las placas atléticas del flanco oeste.',
      windBase: 0.18,
      hazardIntensity: 0.38,
    },
    {
      id: 'desplomes-cara-oeste',
      name: 'Desplomes de la Cara Oeste',
      nameEn: 'West Face Overhangs',
      startY: 1180,
      endY: 1840,
      elevationStartM: 2235,
      elevationEndM: 2390,
      skyShift: 'rgba(217, 122, 56, 0.20)',
      ambientNote:
        'La mítica muralla de 550 metros verticales de la Cara Oeste, conquistada en 1962 por Rabadá y Navarro: techos de caliza encendida que exigen lanzamientos valientes sobre el vacío.',
      windBase: 0.28,
      hazardIntensity: 0.68,
    },
    {
      id: 'anfiteatro-cumbre-picu',
      name: 'Anfiteatro y Cumbre del Picu',
      nameEn: 'Amphitheatre & Urriellu Summit',
      startY: 1840,
      endY: 2380,
      elevationStartM: 2390,
      elevationEndM: 2519,
      skyShift: 'rgba(255, 210, 125, 0.18)',
      ambientNote:
        'Superado el Anfiteatro Sur, la arista cimera conduce a los 2.519 m del Picu Urriellu, mirador soberano sobre los Urrieles y el mar de nubes atlántico.',
      windBase: 0.34,
      hazardIntensity: 0.55,
    },
  ],
  landmarks: [
    {
      name: 'Refugio Vega de Urriellu (1.953 m)',
      y: 70,
      side: 'left',
      kind: 'refuge',
    },
    {
      name: 'Hombro Norte',
      y: 1280,
      side: 'right',
      kind: 'spire',
    },
    {
      name: 'Anfiteatro Sur',
      y: 1835,
      side: 'left',
      kind: 'shelter',
    },
  ],
  fauna: [
    {
      id: 'nar-rebeco',
      name: 'Rebeco cantábrico',
      nameEn: 'Cantabrian Chamois',
      species: 'Rupicapra pyrenaica parva',
      yRange: [40, 740],
      iconKind: 'chamois',
      fact: 'Subespecie propia de la Cordillera Cantábrica que recorre las pedreras y lapiaces de la Vega de Urriellu con pezuñas flexibles adaptadas a la caliza húmeda.',
    },
    {
      id: 'nar-buitre',
      name: 'Buitre leonado',
      nameEn: 'Griffon Vulture',
      species: 'Gyps fulvus',
      yRange: [820, 1880],
      iconKind: 'eagle',
      fact: 'Con más de 2,5 metros de envergadura, patrulla en silencio las corrientes térmicas que lamen los 550 metros verticales de la Cara Oeste del Picu.',
    },
    {
      id: 'nar-acentor',
      name: 'Acentor alpino',
      nameEn: 'Alpine Accentor',
      species: 'Prunella collaris',
      yRange: [1720, 2380],
      iconKind: 'bird',
      fact: 'Pequeña ave de alta montaña que anida entre las fisuras cimeras de Picos de Europa y permanece en las cresterías incluso bajo las nubes del Cantábrico.',
    },
  ],
  collectibles: [
    {
      id: 'nar-col-alpargata',
      name: 'Alpargata de El Cainejo',
      nameEn: "El Cainejo's Hemp Espadrille",
      category: 'relic',
      holdId: 'nar-13',
      description:
        'Homenaje a Gregorio Pérez «El Cainejo», el pastor de Caín que el 5 de agosto de 1904 abrió en cabeza la primera ascensión al Picu Urriellu junto a Pedro Pidal.',
      rewardCoins: 45,
    },
    {
      id: 'nar-col-clavo',
      name: 'Clavo de la Cara Oeste',
      nameEn: 'West Face Piton',
      category: 'gear',
      holdId: 'nar-23',
      description:
        'Pitón clásico oculto bajo un techo anaranjado de la Cara Oeste, testigo del audaz encadenamiento vertical que inauguró la gran escalada de pared en España.',
      rewardCoins: 65,
    },
    {
      id: 'nar-col-rebeco',
      name: 'Emblema Picos 1918',
      nameEn: 'Picos 1918 Park Emblem',
      category: 'fauna',
      holdId: 'nar-30',
      description:
        'Insignia del primer Parque Nacional de España, declarado el 22 de julio de 1918 gracias al impulso conservacionista de Pedro Pidal en la Montaña de Covadonga y Picos de Europa.',
      rewardCoins: 55,
    },
  ],
  holds: [
    // === Tramo 1: Vega de Urriellu (y: 40..555) — Aproximación común ===
    makeHold({ id: 'nar-0', x: 210, y: 40, type: 'ledge', branch: 'main', landmarkTag: 'Vega de Urriellu' }),
    makeHold({ id: 'nar-1', x: 245, y: 140, type: 'solid', branch: 'main' }),
    makeHold({ id: 'nar-2', x: 162, y: 250, type: 'solid', branch: 'main' }),
    makeHold({ id: 'nar-3', x: 258, y: 360, type: 'solid', branch: 'main' }),
    makeHold({ id: 'nar-4', x: 168, y: 465, type: 'solid', branch: 'main', special: 'overhang' }),
    makeHold({ id: 'nar-5', x: 215, y: 555, type: 'ledge', branch: 'main', landmarkTag: 'Pie de la Cara Oeste' }),

    // === Tramo 2: Placas de Caliza Naranja (y: 555..1170) ===
    // Izquierda (risky): desplomes de entrada de la Cara Oeste con encadenamiento dinámico
    // Derecha (safe): clásica Vía Sur Directa de los Martínez con seguro en fisura (~860)
    makeHold({ id: 'nar-6', x: 305, y: 665, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-7', x: 128, y: 718, type: 'solid', branch: 'risky', special: 'overhang' }),
    makeHold({ id: 'nar-8', x: 350, y: 765, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-9', x: 76, y: 860, type: 'loose', branch: 'risky', special: 'overhang', crumbleTime: 1.55 }),
    makeHold({ id: 'nar-10', x: 282, y: 860, type: 'crack', branch: 'safe', landmarkTag: 'Vía Sur de los Martínez' }),
    makeHold({ id: 'nar-11', x: 146, y: 1010, type: 'solid', branch: 'risky', special: 'overhang' }),
    makeHold({ id: 'nar-12', x: 340, y: 985, type: 'loose', branch: 'safe', crumbleTime: 1.75 }),
    makeHold({ id: 'nar-13', x: 82, y: 1095, type: 'solid', branch: 'risky', special: 'overhang', collectibleId: 'nar-col-alpargata' }),
    makeHold({ id: 'nar-14', x: 295, y: 1085, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-15', x: 210, y: 1170, type: 'ledge', branch: 'main', landmarkTag: 'Repisa de los Canalizos' }),

    // === Tramo 3: Desplomes de la Cara Oeste (y: 1170..1810) ===
    // Izquierda (risky): techos verticales anaranjados (dyno rápido)
    // Derecha (safe): largos de canalizos de la Vía Sur con fisura de reunión (~1680)
    makeHold({ id: 'nar-16', x: 294, y: 1345, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-17', x: 108, y: 1280, type: 'solid', branch: 'risky', special: 'overhang', landmarkTag: 'Techo de la Oeste' }),
    makeHold({ id: 'nar-18', x: 352, y: 1415, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-19', x: 74, y: 1455, type: 'loose', branch: 'risky', special: 'overhang', crumbleTime: 1.50 }),
    makeHold({ id: 'nar-20', x: 282, y: 1545, type: 'loose', branch: 'safe', crumbleTime: 1.75 }),
    makeHold({ id: 'nar-21', x: 146, y: 1645, type: 'loose', branch: 'risky', special: 'overhang', crumbleTime: 1.55 }),
    makeHold({ id: 'nar-22', x: 330, y: 1680, type: 'crack', branch: 'safe', landmarkTag: 'Hombro Norte' }),
    makeHold({ id: 'nar-23', x: 86, y: 1725, type: 'solid', branch: 'risky', special: 'overhang', collectibleId: 'nar-col-clavo' }),
    makeHold({ id: 'nar-24', x: 222, y: 1810, type: 'ledge', branch: 'main', landmarkTag: 'Anfiteatro Sur' }),

    // === Tramo 4: Anfiteatro y Cumbre del Picu (y: 1810..2380) ===
    // Izquierda (risky): último desplome aéreo hacia el filo cimero
    // Derecha (safe): salida clásica del Anfiteatro por fisura y placa firme
    makeHold({ id: 'nar-25', x: 312, y: 1930, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-26', x: 122, y: 1965, type: 'loose', branch: 'risky', special: 'overhang', crumbleTime: 1.50 }),
    makeHold({ id: 'nar-27', x: 354, y: 2050, type: 'loose', branch: 'safe', crumbleTime: 1.70 }),
    makeHold({ id: 'nar-28', x: 70, y: 2120, type: 'loose', branch: 'risky', special: 'overhang', crumbleTime: 1.50 }),
    makeHold({ id: 'nar-29', x: 278, y: 2170, type: 'crack', branch: 'safe', landmarkTag: 'Arista Cimera' }),
    makeHold({ id: 'nar-30', x: 144, y: 2245, type: 'solid', branch: 'risky', special: 'overhang', collectibleId: 'nar-col-rebeco' }),
    makeHold({ id: 'nar-31', x: 312, y: 2280, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'nar-32', x: 210, y: 2380, type: 'ledge', branch: 'main', landmarkTag: 'Picu Urriellu (2.519 m)' }),
  ],
  fissures: [
    {
      id: 'nar-fis-1',
      y: 642,
      height: 34,
      xMin: 0,
      xMax: 242,
      side: 'left',
      style: 'overhang_roof',
      label: 'Desplome de Entrada',
    },
    {
      id: 'nar-fis-2',
      y: 1268,
      height: 36,
      xMin: 180,
      xMax: 420,
      side: 'right',
      style: 'overhang_roof',
      label: 'Techo de la Cara Oeste',
    },
    {
      id: 'nar-fis-3',
      y: 2065,
      height: 38,
      xMin: 145,
      xMax: 275,
      side: 'center',
      style: 'chasm',
      label: 'Fisura del Anfiteatro',
    },
  ],
  summitReward: {
    postcardId: 'postcard-naranjo',
    postcardTitle: 'Atardecer en el Picu Urriellu',
    postcardQuote:
      '«¡Qué gusto encontrarse en aquella altura y donde nadie había pisado!» — Gregorio Pérez «El Cainejo», 5 de agosto de 1904.',
    flagId: 'flag-asturias-picos',
    flagName: 'Bandera de Asturias y Picos',
    flagColors: ['#0066B3', '#F5C400', '#FFFFFF'],
    coins: 190,
    unlockOutfitId: 'outfit_picos',
  },
};
