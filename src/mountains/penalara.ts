import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Peñalara (2.428 m) — Techo de la Sierra de Guadarrama (Madrid / Segovia, España).
 *
 * Macizo de granito y gneis esculpido por el glaciarismo cuaternario en el corazón
 * del Parque Nacional de la Sierra de Guadarrama. Su ruta clásica parte del
 * Puerto de Cotos (1.830 m), bordea el circo de la Laguna Grande y el Refugio Zabala,
 * remonta las lomas de Dos Hermanas entre bancos de niebla serrana y culmina en su
 * amplia cúpula cimera junto a la afilada arista del Risco de los Claveles.
 */
export const penalaraMountain: MountainDefinition = {
  id: 'penalara',
  order: 2,
  name: 'Peñalara',
  localName: 'Pico de Peñalara',
  country: 'España',
  region: 'Madrid / Segovia',
  range: 'Sierra de Guadarrama',
  summitElevationM: 2428,
  baseElevationM: 1830,
  coordinates: "40°51'00\"N 3°57'22\"W",
  protectedArea: 'Parque Nacional de la Sierra de Guadarrama',
  culturalNote:
    'Cuna del alpinismo madrileño desde 1913 y enclave pionero en restauración ecológica tras el desmantelamiento de la antigua estación de Valcotos. En su circo glaciar, las pasarelas de madera preservan las lagunas y turberas donde se protege al sapo partero común (Alytes obstetricans) y otros anfibios amenazados.',
  difficulty: 1,
  difficultyLabel: 'Accesible',
  estimatedTimeSec: 85,
  summitY: 1820,
  palette: {
    skyTop: '#3e4d69',        // Crepúsculo azul pizarra sobre el Sistema Central
    skyMid: '#7d8fa8',        // Niebla plateada en altura
    skyBottom: '#dce3ec',     // Cielo perlado de bruma serrana
    sunOrMoon: '#f3d8e6',     // Resplandor lila suave del atardecer
    distantRange: '#586982',  // Cuerda Larga y Montes Carpetanos al fondo
    midSilhouette: '#26423a', // Pinar oscuro esmeralda de pino silvestre (Valsaín / Lozoya)
    rockBase: '#728296',      // Granito y gneis azul-plateado del Guadarrama
    rockShadow: '#3f4c5e',    // Sombra fría de los paredones del circo
    rockHighlight: '#c6bcd6', // Reflejos lila pálido al caer la tarde
    accent: '#b798d6',        // Acento lila crepuscular
    snowOrDust: '#e9eef4',    // Escarcha fina y neblina en crestas
    fogTint: '#d6dfea',       // Banco de niebla perlada del Guadarrama
  },
  // Perfil sur -> norte: subida de Cotos -> Dos Hermanas (Menor y Mayor) ->
  // amplia cúpula amesetada de Peñalara (2.428 m) -> cresta afilada de Claveles (2.387 m) -> Pájaros
  silhouetteProfile: [
    0.24, 0.38, 0.58, 0.53,
    0.66, 0.61, 0.84, 0.96,
    1.0, 0.97, 0.8, 0.91,
    0.71, 0.77, 0.48, 0.26,
  ],
  signatureMechanic: 'granite_fog_clear',
  signatureTitle: 'Niebla del Guadarrama',
  signatureVisualCue:
    'Los bancos de niebla velan presas de granito en la zona media y alta; acércate o apunta para disipar la bruma y revelar el agarre.',
  uniqueHazardName: 'Banco de niebla serrana',
  ambientAudioProfile: 'alpine_wind',
  sections: [
    {
      id: 'circo-laguna',
      name: 'Circo de la Laguna',
      nameEn: 'Laguna Grande Cirque',
      startY: 0,
      endY: 620,
      elevationStartM: 1830,
      elevationEndM: 2040,
      skyShift: '#335247',
      ambientNote:
        'Desde los pinares de pino silvestre del Puerto de Cotos se abre el circo glaciar de Peñalara y la Laguna Grande (2.019 m), humedal de máxima protección donde nunca debe abandonarse la pasarela ni acercarse a la orilla.',
      windBase: 0.08,
      hazardIntensity: 0.18,
    },
    {
      id: 'hermana-mayor-niebla',
      name: 'Hermana Mayor y Niebla',
      nameEn: 'Hermana Mayor in the Mist',
      startY: 620,
      endY: 1260,
      elevationStartM: 2040,
      elevationEndM: 2285,
      skyShift: '#8a9db5',
      ambientNote:
        'Por encima del histórico Refugio Zabala (2.078 m), los canchales de gneis de Hermana Menor y Hermana Mayor (2.285 m) quedan envueltos en oleadas de niebla perlada que entran y salen en segundos.',
      windBase: 0.16,
      hazardIntensity: 0.42,
    },
    {
      id: 'cresta-claveles-cumbre',
      name: 'Cresta de Claveles y Cumbre',
      nameEn: 'Claveles Crest & Summit',
      startY: 1260,
      endY: 1820,
      elevationStartM: 2285,
      elevationEndM: 2428,
      skyShift: '#a892bd',
      ambientNote:
        'Flanqueada por la arista aérea del Risco de los Claveles (2.387 m), la divisoria granítica desemboca en el vértice geodésico de Peñalara (2.428 m), mirador natural entre el valle del Lozoya y los montes de Valsaín.',
      windBase: 0.22,
      hazardIntensity: 0.55,
    },
  ],
  landmarks: [
    {
      name: 'Circo glacial y Laguna Grande',
      y: 420,
      side: 'right',
      kind: 'glacier',
    },
    {
      name: 'Refugio Zabala (2.078 m)',
      y: 660,
      side: 'left',
      kind: 'shelter',
    },
    {
      name: 'Dos Hermanas (2.285 m)',
      y: 1120,
      side: 'left',
      kind: 'twin_peak',
    },
    {
      name: 'Risco de los Claveles (2.387 m)',
      y: 1540,
      side: 'right',
      kind: 'spire',
    },
  ],
  fauna: [
    {
      id: 'pen-lagartija-carpetana',
      name: 'Lagartija carpetana',
      nameEn: 'Carpetan Rock Lizard',
      species: 'Iberolacerta cyreni',
      yRange: [260, 1080],
      iconKind: 'lizard',
      fact: 'Reptil endémico de la alta montaña del Sistema Central; se solea sobre los bloques de granito y gneis por encima de los 1.900 metros.',
    },
    {
      id: 'pen-buitre-negro',
      name: 'Buitre negro',
      nameEn: 'Cinereous Vulture',
      species: 'Aegypius monachus',
      yRange: [700, 1680],
      iconKind: 'eagle',
      fact: 'La colonia del vecino valle del Alto Lozoya acoge cerca del 4 % de la población española de esta majestuosa rapaz planeadora.',
    },
    {
      id: 'pen-cabra-montes',
      name: 'Cabra montés',
      nameEn: 'Iberian Ibex',
      species: 'Capra pyrenaica',
      yRange: [1100, 1780],
      iconKind: 'ibex',
      fact: 'Recorre con precisión los canchales y aristas de Dos Hermanas y Claveles, adaptada a los inviernos ventosos del Guadarrama.',
    },
  ],
  collectibles: [
    {
      id: 'pen-col-laguna',
      name: 'Cuaderno del Sapo Partero',
      nameEn: 'Midwife Toad Field Note',
      category: 'fauna',
      holdId: 'pen-4',
      description:
        'Apunte científico del programa de conservación de anfibios en las lagunas glaciares protegidas de Peñalara.',
      rewardCoins: 45,
    },
    {
      id: 'pen-col-brujula',
      name: 'Brújula del Refugio Zabala',
      nameEn: 'Zabala Refuge Compass',
      category: 'gear',
      holdId: 'pen-11',
      description:
        'Brújula clásica de orientación en niebla, usada por las primeras cordadas del Guadarrama sobre Dos Hermanas.',
      rewardCoins: 55,
    },
    {
      id: 'pen-col-cuarzo',
      name: 'Cuarzo de Claveles',
      nameEn: 'Claveles Quartz Crystal',
      category: 'relic',
      holdId: 'pen-20',
      description:
        'Veta de cuarzo lechoso incrustada en el gneis de la afilada arista del Risco de los Claveles.',
      rewardCoins: 65,
    },
  ],
  // 26 presas diseñadas para fluidez accesible (dificultad 1):
  // - Camino seguro/principal con repisas de descanso y 2 fisuras-checkpoint (y=660, y=1280)
  // - Atajos arriesgados por fisuras y lajas de granito con los 3 coleccionables
  // - Presas 'mist_veiled' en los tramos de niebla media y superior
  holds: [
    // ── Tramo 1: Circo de la Laguna (y: 0..620) ──
    makeHold({
      id: 'pen-0',
      x: 210,
      y: 40,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Puerto de Cotos',
    }),
    makeHold({
      id: 'pen-1',
      x: 175,
      y: 138,
      type: 'solid',
      branch: 'main',
    }),
    makeHold({
      id: 'pen-2',
      x: 252,
      y: 240,
      type: 'solid',
      branch: 'main',
    }),
    makeHold({
      id: 'pen-3',
      x: 156,
      y: 344,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'pen-4',
      x: 318,
      y: 368,
      type: 'loose',
      branch: 'risky',
      crumbleTime: 1.85,
      collectibleId: 'pen-col-laguna',
    }),
    makeHold({
      id: 'pen-5',
      x: 224,
      y: 458,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Circo de la Laguna',
    }),
    makeHold({
      id: 'pen-6',
      x: 134,
      y: 560,
      type: 'solid',
      branch: 'main',
    }),

    // ── Tramo 2: Hermana Mayor y Niebla (y: 620..1260) ──
    makeHold({
      id: 'pen-7',
      x: 214,
      y: 660,
      type: 'crack',
      branch: 'main',
      landmarkTag: 'Refugio Zabala',
    }),
    makeHold({
      id: 'pen-8',
      x: 126,
      y: 764,
      type: 'solid',
      branch: 'safe',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-9',
      x: 304,
      y: 790,
      type: 'crack',
      branch: 'risky',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-10',
      x: 204,
      y: 872,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'pen-11',
      x: 344,
      y: 932,
      type: 'loose',
      branch: 'risky',
      special: 'mist_veiled',
      crumbleTime: 1.8,
      collectibleId: 'pen-col-brujula',
    }),
    makeHold({
      id: 'pen-12',
      x: 116,
      y: 976,
      type: 'ledge',
      branch: 'safe',
    }),
    makeHold({
      id: 'pen-13',
      x: 238,
      y: 1056,
      type: 'solid',
      branch: 'main',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-14',
      x: 112,
      y: 1168,
      type: 'solid',
      branch: 'main',
      landmarkTag: 'Hermana Mayor',
    }),

    // ── Tramo 3: Cresta de Claveles y Cumbre (y: 1260..1820) ──
    makeHold({
      id: 'pen-15',
      x: 246,
      y: 1280,
      type: 'crack',
      branch: 'main',
      special: 'mist_veiled',
      landmarkTag: 'Portilla del Tubo',
    }),
    makeHold({
      id: 'pen-16',
      x: 146,
      y: 1384,
      type: 'solid',
      branch: 'safe',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-17',
      x: 330,
      y: 1412,
      type: 'solid',
      branch: 'risky',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-18',
      x: 88,
      y: 1490,
      type: 'ledge',
      branch: 'safe',
    }),
    makeHold({
      id: 'pen-19',
      x: 212,
      y: 1510,
      type: 'solid',
      branch: 'main',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-20',
      x: 342,
      y: 1554,
      type: 'loose',
      branch: 'risky',
      special: 'mist_veiled',
      crumbleTime: 1.75,
      landmarkTag: 'Risco de los Claveles',
      collectibleId: 'pen-col-cuarzo',
    }),
    makeHold({
      id: 'pen-21',
      x: 138,
      y: 1604,
      type: 'solid',
      branch: 'safe',
    }),
    makeHold({
      id: 'pen-22',
      x: 266,
      y: 1656,
      type: 'solid',
      branch: 'main',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-23',
      x: 156,
      y: 1714,
      type: 'ledge',
      branch: 'safe',
    }),
    makeHold({
      id: 'pen-24',
      x: 286,
      y: 1744,
      type: 'solid',
      branch: 'risky',
      special: 'mist_veiled',
    }),
    makeHold({
      id: 'pen-25',
      x: 210,
      y: 1820,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Cima Peñalara (2.428 m)',
    }),
  ],
  fissures: [
    {
      id: 'pen-fis-1',
      y: 1168,
      height: 34,
      xMin: 185,
      xMax: 420,
      side: 'right',
      style: 'chasm',
      label: 'Brecha de Hermana Mayor',
    },
  ],
  summitReward: {
    postcardId: 'postcard_penalara',
    postcardTitle: 'Niebla y Granito en Peñalara',
    postcardQuote:
      'Cuando la bruma del Guadarrama se despeja sobre el circo glacial, las dos Castillas se tienden bajo el granito.',
    flagId: 'flag_penalara',
    flagName: 'Banderín Sierra de Guadarrama',
    flagColors: ['#26423a', '#dce3ec', '#b798d6'],
    coins: 120,
  },
};
