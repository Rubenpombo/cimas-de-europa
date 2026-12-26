import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Aneto (3.404 m) — Techo de los Pirineos, Macizo de la Maladeta (Huesca, España).
 *
 * Ruta clásica desde el Refugio de La Renclusa (2.140 m), superando el Portillón Superior
 * (2.895 m), el Glaciar del Aneto y la expuesta arista granítica del Paso de Mahoma hasta
 * la cruz cimera. Enclavado en el Parque Natural Posets-Maladeta y el Monumento Natural de
 * los Glaciares Pirenaicos.
 */
export const anetoMountain: MountainDefinition = {
  id: 'aneto',
  order: 9,
  name: 'Aneto',
  localName: "Tuca d'Aneto",
  country: 'España',
  region: 'Huesca, Aragón',
  range: 'Pirineos (Macizo de la Maladeta)',
  summitElevationM: 3404,
  baseElevationM: 2140,
  coordinates: '42°37\'52"N 0°39\'24"E',
  protectedArea: 'Parque Natural Posets-Maladeta · Monumento Natural de los Glaciares Pirenaicos',
  culturalNote:
    'Cumbre más alta de los Pirineos, coronada por primera vez el 20 de julio de 1842. Su glaciar, el mayor que sobrevive en la cordillera, retrocede aceleradamente por el cambio climático: cuidar el Parque Natural Posets-Maladeta y no dejar huella es responsabilidad de cada montañero.',
  difficulty: 3,
  difficultyLabel: 'Alpino',
  estimatedTimeSec: 125,
  summitY: 2320,
  palette: {
    skyTop: '#0F1C3F',
    skyMid: '#244A7C',
    skyBottom: '#8EC5DC',
    sunOrMoon: '#FFF9E8',
    distantRange: '#3B5878',
    midSilhouette: '#5A738C',
    rockBase: '#9DA7B2',
    rockShadow: '#4E5B6B',
    rockHighlight: '#DCE4EC',
    accent: '#5CE1E6',
    snowOrDust: '#F4FBFF',
    fogTint: '#BFEAF5',
  },
  // Silueta de 16 puntos: amplio macizo de la Maladeta a la izquierda, cubeta glaciar luminosa
  // en el centro y afilada arista del Paso de Mahoma hasta la cima del Aneto.
  silhouetteProfile: [
    0.22,
    0.38,
    0.56,
    0.68,
    0.60,
    0.52,
    0.46,
    0.49,
    0.55,
    0.67,
    0.79,
    0.75,
    0.91,
    1.0,
    0.72,
    0.42,
  ],
  signatureMechanic: 'glacier_bridge',
  signatureTitle: 'Glaciar y Paso de Mahoma',
  signatureVisualCue:
    'Hielo turquesa resbaladizo en el glaciar y cornisas aéreas de granito en la arista final',
  uniqueHazardName: 'Hielo vivo y rachas de arista',
  ambientAudioProfile: 'high_glacier',
  sections: [
    {
      id: 'la-renclusa',
      name: 'La Renclusa',
      nameEn: 'La Renclusa Refuge',
      startY: 0,
      endY: 620,
      elevationStartM: 2140,
      elevationEndM: 2560,
      skyShift: '#2C5C8F',
      ambientNote:
        'Desde el histórico refugio de La Renclusa (2.140 m), la ascensión remonta bloques de granito claro y neveros del valle de Benasque.',
      windBase: 0.12,
      hazardIntensity: 0.15,
    },
    {
      id: 'portillon-superior',
      name: 'Portillón Superior',
      nameEn: 'Portillón Superior Pass',
      startY: 620,
      endY: 1180,
      elevationStartM: 2560,
      elevationEndM: 2920,
      skyShift: '#234E82',
      ambientNote:
        'La brecha granítica del Portillón Superior (2.895 m) abre de golpe la vista sobre la cara norte del Aneto y sus antiguas morrenas.',
      windBase: 0.25,
      hazardIntensity: 0.35,
    },
    {
      id: 'glaciar-del-aneto',
      name: 'Glaciar del Aneto',
      nameEn: 'Aneto Glacier',
      startY: 1180,
      endY: 1860,
      elevationStartM: 2920,
      elevationEndM: 3290,
      skyShift: '#1C3F73',
      ambientNote:
        'El mayor glaciar de los Pirineos, protegido como Monumento Natural, retrocede con rapidez por el calentamiento global. Cada paso sobre su hielo fósil recuerda su fragilidad.',
      windBase: 0.32,
      hazardIntensity: 0.58,
    },
    {
      id: 'paso-de-mahoma',
      name: 'Paso de Mahoma',
      nameEn: "Mohammed's Bridge",
      startY: 1860,
      endY: 2320,
      elevationStartM: 3290,
      elevationEndM: 3404,
      skyShift: '#10244D',
      ambientNote:
        'Estrecha y aérea arista de bloques graníticos con caída a ambos lados que guarda los últimos metros hasta la cruz del Aneto.',
      windBase: 0.48,
      hazardIntensity: 0.72,
    },
  ],
  landmarks: [
    {
      name: 'Refugio de La Renclusa (2.140 m)',
      y: 48,
      side: 'left',
      kind: 'refuge',
    },
    {
      name: 'Glaciar del Aneto',
      y: 1420,
      side: 'center',
      kind: 'glacier',
    },
    {
      name: 'Paso de Mahoma',
      y: 2040,
      side: 'center',
      kind: 'bridge',
    },
    {
      name: 'Cumbre del Aneto (3.404 m)',
      y: 2320,
      side: 'center',
      kind: 'cross',
    },
  ],
  fauna: [
    {
      id: 'aneto-sarrio',
      name: 'Sarrio pirenaico',
      nameEn: 'Pyrenean Chamois',
      species: 'Rupicapra pyrenaica',
      yRange: [120, 920],
      iconKind: 'chamois',
      fact: 'Ágil habitante de las pedreras y crestas graníticas de Posets-Maladeta, capaz de trepar por pendientes heladas gracias a sus pezuñas flexibles.',
    },
    {
      id: 'aneto-quebrantahuesos',
      name: 'Quebrantahuesos',
      nameEn: 'Bearded Vulture',
      species: 'Gypaetus barbatus',
      yRange: [760, 1780],
      iconKind: 'eagle',
      fact: 'Con casi tres metros de envergadura, esta rapaz amenazada encuentra en los Pirineos su último gran refugio europeo y se alimenta de huesos en los altos circos.',
    },
    {
      id: 'aneto-perdiz-nival',
      name: 'Perdiz nival',
      nameEn: 'Rock Ptarmigan',
      species: 'Lagopus muta',
      yRange: [1480, 2240],
      iconKind: 'ptarmigan',
      fact: 'Reliquia glaciar de la alta montaña pirenaica que muda su plumaje a blanco puro en invierno para confundirse con la nieve del macizo.',
    },
  ],
  collectibles: [
    {
      id: 'ane-col-piolet',
      name: 'Piolet de 1842',
      nameEn: '1842 Pioneer Ice Axe',
      category: 'gear',
      holdId: 'ane-4',
      description:
        'Evocación de los pioneros y guías pirenaicos que alcanzaron por primera vez el techo de la cordillera en julio de 1842.',
      rewardCoins: 40,
    },
    {
      id: 'ane-col-cristal',
      name: 'Hielo Fósil del Aneto',
      nameEn: 'Aneto Glacial Crystal',
      category: 'relic',
      holdId: 'ane-17',
      description:
        'Destello del hielo centenario del Glaciar del Aneto, símbolo de la necesidad de proteger los últimos glaciares ibéricos.',
      rewardCoins: 55,
    },
    {
      id: 'ane-col-pluma',
      name: 'Pluma de Quebrantahuesos',
      nameEn: 'Bearded Vulture Feather',
      category: 'fauna',
      holdId: 'ane-28',
      description:
        'Pluma teñida de ocre ferroso hallada en la cresta expuesta del Paso de Mahoma, bajo el vuelo silencioso del quebrantahuesos.',
      rewardCoins: 65,
    },
  ],
  holds: [
    // --- Tramo 1: La Renclusa (40..620) ---
    makeHold({ id: 'ane-0', x: 210, y: 40, type: 'ledge', branch: 'main', landmarkTag: 'La Renclusa' }),
    makeHold({ id: 'ane-1', x: 174, y: 138, type: 'solid', branch: 'main' }),
    makeHold({ id: 'ane-2', x: 248, y: 242, type: 'solid', branch: 'main' }),
    makeHold({ id: 'ane-3', x: 168, y: 350, type: 'loose', branch: 'safe', crumbleTime: 1.85 }),
    makeHold({ id: 'ane-4', x: 318, y: 368, type: 'ice', branch: 'risky', collectibleId: 'ane-col-piolet' }),
    makeHold({ id: 'ane-5', x: 222, y: 480, type: 'ledge', branch: 'main', landmarkTag: 'Nevero de La Renclusa' }),
    makeHold({ id: 'ane-6', x: 132, y: 595, type: 'solid', branch: 'main' }),

    // --- Tramo 2: Portillón Superior (620..1180) ---
    makeHold({ id: 'ane-7', x: 235, y: 718, type: 'loose', branch: 'main', crumbleTime: 1.75 }),
    makeHold({ id: 'ane-8', x: 185, y: 840, type: 'crack', branch: 'main', landmarkTag: 'Portillón Superior (2.895 m)' }),
    makeHold({ id: 'ane-9', x: 102, y: 955, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'ane-10', x: 294, y: 978, type: 'ice', branch: 'risky' }),
    makeHold({ id: 'ane-11', x: 148, y: 1068, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'ane-12', x: 332, y: 1110, type: 'ice', branch: 'risky' }),
    makeHold({ id: 'ane-13', x: 220, y: 1185, type: 'ledge', branch: 'main', landmarkTag: 'Borde del Glaciar' }),

    // --- Tramo 3: Glaciar del Aneto (1180..1860) ---
    // Contraste: flanco seguro de granito pálido a la izquierda vs línea directa de hielo glaciar a la derecha
    makeHold({ id: 'ane-14', x: 120, y: 1298, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'ane-15', x: 312, y: 1325, type: 'ice', branch: 'risky' }),
    makeHold({ id: 'ane-16', x: 82, y: 1412, type: 'loose', branch: 'safe', crumbleTime: 1.7 }),
    makeHold({ id: 'ane-17', x: 350, y: 1475, type: 'ice', branch: 'risky', collectibleId: 'ane-col-cristal' }),
    makeHold({ id: 'ane-18', x: 142, y: 1528, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'ane-19', x: 278, y: 1585, type: 'ice', branch: 'risky' }),
    makeHold({ id: 'ane-20', x: 205, y: 1645, type: 'crack', branch: 'main', landmarkTag: 'Collado de Coronas' }),
    makeHold({ id: 'ane-21', x: 312, y: 1750, type: 'ice', branch: 'main' }),
    makeHold({ id: 'ane-22', x: 324, y: 1846, type: 'ice', branch: 'main' }),

    // --- Tramo 4: Paso de Mahoma (1860..2320) ---
    makeHold({ id: 'ane-23', x: 192, y: 1925, type: 'ledge', branch: 'main', landmarkTag: 'Antecima del Aneto' }),
    makeHold({ id: 'ane-24', x: 106, y: 2022, type: 'solid', branch: 'main', special: 'cornice', landmarkTag: 'Paso de Mahoma' }),
    makeHold({ id: 'ane-25', x: 118, y: 2098, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'ane-26', x: 292, y: 2118, type: 'ice', branch: 'risky', special: 'cornice' }),
    makeHold({ id: 'ane-27', x: 92, y: 2188, type: 'loose', branch: 'safe', crumbleTime: 1.65 }),
    makeHold({ id: 'ane-28', x: 344, y: 2212, type: 'solid', branch: 'risky', special: 'cornice', collectibleId: 'ane-col-pluma' }),
    makeHold({ id: 'ane-29', x: 162, y: 2258, type: 'solid', branch: 'safe', special: 'cornice' }),
    makeHold({ id: 'ane-30', x: 266, y: 2266, type: 'solid', branch: 'risky', special: 'cornice' }),
    makeHold({ id: 'ane-31', x: 210, y: 2320, type: 'ledge', branch: 'main', landmarkTag: 'Cima del Aneto (3.404 m)' }),
  ],
  fissures: [
    {
      id: 'ane-fis-1',
      y: 1785,
      height: 36,
      xMin: 0,
      xMax: 248,
      side: 'left',
      style: 'ice_crevasse',
      label: 'Rimaya del Glaciar',
    },
    {
      id: 'ane-fis-2',
      y: 2025,
      height: 34,
      xMin: 175,
      xMax: 420,
      side: 'right',
      style: 'chasm',
      label: 'Abismo de Mahoma',
    },
  ],
  summitReward: {
    postcardId: 'postcard-aneto',
    postcardTitle: 'Techo de los Pirineos',
    postcardQuote:
      'Tras cruzar el hielo azul del glaciar y la arista del Paso de Mahoma, toda la cordillera pirenaica se extiende a tus pies.',
    flagId: 'flag-aragon-pyrenees',
    flagName: 'Bandera de los Pirineos de Aragón',
    flagColors: ['#FCDD09', '#DA121A', '#5CE1E6'],
    coins: 190,
    unlockOutfitId: 'outfit_pirineos',
    unlockGearId: 'gear_ice',
  },
};
