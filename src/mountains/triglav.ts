import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Triglav (2.864 m) — Techo de Eslovenia y de los Alpes Julianos.
 *
 * Ascensión emblemática desde los lapiaces del alto valle de Krma hasta el histórico
 * refugio Triglavski dom na Kredarici (2.515 m), continuando por la pared equipada
 * con clavijas y cables de hierro hasta Mali Triglav (2.725 m) y la aérea arista
 * cimera coronada por la torre cilíndrica de acero Aljažev stolp (1895).
 * Corazón del Parque Nacional del Triglav (Triglavski narodni park).
 */
export const triglavMountain: MountainDefinition = {
  id: 'triglav',
  order: 8,
  name: 'Triglav',
  localName: 'Triglav (Tri-glav)',
  country: 'Eslovenia',
  region: 'Alta Carniola · Bohinj y Mojstrana',
  range: 'Alpes Julianos',
  summitElevationM: 2864,
  baseElevationM: 2260,
  coordinates: '46°22\'42"N 13°50\'12"E',
  protectedArea: 'Parque Nacional del Triglav (Triglavski narodni park)',
  culturalNote:
    'Cumbre más alta de Eslovenia y emblema nacional presente en su bandera y escudo. En agosto de 1895 el párroco y alpinista Jakob Aljaž levantó en la cima la pequeña torre cilíndrica de acero Aljažev stolp para resguardar a los montañeros y preservar el espíritu alpino esloveno. Respetar las normas del Parque Nacional del Triglav protege uno de los espacios alpinos más antiguos de Europa.',
  difficulty: 3,
  difficultyLabel: 'Cresta',
  estimatedTimeSec: 120,
  summitY: 2300,
  palette: {
    skyTop: '#0D4A5A',       // Azul esmeralda profundo de los valles del Soča y Bohinj
    skyMid: '#1F7A8C',       // Cielo alpino turquesa-esmeralda vibrante
    skyBottom: '#8CD3D0',    // Horizonte luminoso sobre las aguas glaciales julianas
    sunOrMoon: '#FFF4D2',    // Sol nítido de altura entre nubes plateadas
    distantRange: '#3B6A78', // Cordales calizos lejanos de los Alpes Julianos
    midSilhouette: '#6A7F8A', // Espolones kársticos y meseta de Kredarica
    rockBase: '#CFD6D9',     // Caliza kárstica pálida y luminosa
    rockShadow: '#73828C',   // Sombras gris acero en las fisuras de la cresta
    rockHighlight: '#EFF4F6', // Aristas calizas blanqueadas por el sol
    accent: '#4A8EC2',       // Azul acero limpio de las clavijas y cables de vía ferrata
    snowOrDust: '#E2EBF0',   // Nubes de tormenta plateadas y neveros residuales
    fogTint: '#C8DCE3',      // Bruma plateada ascendiendo desde las canales norte
  },
  // Silueta de 16 puntos: perfil inconfundible de tres cabezas («Tri-glav») que figura
  // en el escudo de Eslovenia — hombro oeste, cumbre central Veliki Triglav (2.864 m)
  // y antecima oriental Mali Triglav (2.725 m).
  silhouetteProfile: [
    0.14,
    0.26,
    0.42,
    0.64,
    0.74,
    0.58,
    0.76,
    0.94,
    1.0,
    0.91,
    0.66,
    0.81,
    0.72,
    0.48,
    0.30,
    0.16,
  ],
  signatureMechanic: 'via_ferrata_iron',
  signatureTitle: 'Clavijas de Vía Ferrata',
  signatureVisualCue:
    'Clavijas y grapas de hierro azul acero ancladas en caliza pálida: ofrecen un impulso extra (+14 %) y un tañido metálico limpio',
  uniqueHazardName: 'Rachas de cresta y caliza suelta',
  ambientAudioProfile: 'alpine_wind',
  sections: [
    {
      id: 'valle-krma-caliza',
      name: 'Valle de Krma y Caliza',
      nameEn: 'Krma Valley & Karst Limestone',
      startY: 0,
      endY: 560,
      elevationStartM: 2260,
      elevationEndM: 2407,
      skyShift: '#2A8998',
      ambientNote:
        'Sobre el valle glaciar de Krma, el sendero remonta lapiaces de caliza blanca esculpidos por el agua y la nieve durante millones de años.',
      windBase: 0.10,
      hazardIntensity: 0.14,
    },
    {
      id: 'refugio-kredarica',
      name: 'Refugio Kredarica',
      nameEn: 'Kredarica Refuge',
      startY: 560,
      endY: 1180,
      elevationStartM: 2407,
      elevationEndM: 2570,
      skyShift: '#1E7083',
      ambientNote:
        'El Triglavski dom na Kredarici (2.515 m), impulsado por Jakob Aljaž en 1896, es el refugio de montaña y observatorio meteorológico más alto de Eslovenia.',
      windBase: 0.22,
      hazardIntensity: 0.30,
    },
    {
      id: 'cresta-mali-triglav',
      name: 'Cresta de Mali Triglav',
      nameEn: 'Mali Triglav Ridge',
      startY: 1180,
      endY: 1800,
      elevationStartM: 2570,
      elevationEndM: 2733,
      skyShift: '#155A6E',
      ambientNote:
        'La pared caliza hacia Mali Triglav (2.725 m) se equipa con clavijas y cable de acero: el viento barre ambos abismos mientras se gana altura con ritmo metálico.',
      windBase: 0.34,
      hazardIntensity: 0.52,
    },
    {
      id: 'torre-aljaz',
      name: 'Torre Aljaž',
      nameEn: 'Aljaž Tower',
      startY: 1800,
      endY: 2300,
      elevationStartM: 2733,
      elevationEndM: 2864,
      skyShift: '#0C4354',
      ambientNote:
        'La estrecha arista final conduce hasta el icónico cilindro metálico del Aljažev stolp (1895), monumento cultural y refugio simbólico en el techo de los Alpes Julianos.',
      windBase: 0.44,
      hazardIntensity: 0.66,
    },
  ],
  landmarks: [
    {
      name: 'Triglavski dom na Kredarici (2.515 m)',
      y: 970,
      side: 'right',
      kind: 'refuge',
    },
    {
      name: 'Mali Triglav (2.725 m)',
      y: 1770,
      side: 'left',
      kind: 'ridge_hut',
    },
    {
      name: 'Aljažev stolp — Cumbre (2.864 m)',
      y: 2300,
      side: 'center',
      kind: 'tower',
    },
  ],
  fauna: [
    {
      id: 'tri-fauna-marmota',
      name: 'Marmota alpina (Svizec)',
      nameEn: 'Alpine Marmot',
      species: 'Marmota marmota',
      yRange: [120, 780],
      iconKind: 'marmot',
      fact: 'Habita las terrazas pedregosas y canchales del karst juliano, donde vigila desde las rocas calizas y avisa a su colonia con silbidos agudos.',
    },
    {
      id: 'tri-fauna-ibice',
      name: 'Íbice alpino (Kozorog)',
      nameEn: 'Alpine Ibex',
      species: 'Capra ibex',
      yRange: [480, 1460],
      iconKind: 'ibex',
      fact: 'Reintroducido con éxito en el Parque Nacional del Triglav desde 1964, recorre con pasmosa seguridad las repisas vertiginosas bajo Kredarica y el valle de Zadnjica.',
    },
    {
      id: 'tri-fauna-aguila',
      name: 'Águila real (Planinski orel)',
      nameEn: 'Golden Eagle',
      species: 'Aquila chrysaetos',
      yRange: [1480, 2240],
      iconKind: 'eagle',
      fact: 'Con más de dos metros de envergadura, patrulla las térmicas de la cara norte del Triglav y los valles del Soča y Bohinj en busca de presas alpinas.',
    },
  ],
  collectibles: [
    {
      id: 'tri-col-sello',
      name: 'Sello de Kredarica',
      nameEn: 'Kredarica Hut Stamp',
      category: 'relic',
      holdId: 'tri-11',
      description:
        'Clásico sello metálico de la ruta alpina eslovena (Slovenska planinska pot) que todo montañero estampa en su libreta al pasar por Triglavski dom (2.515 m).',
      rewardCoins: 45,
    },
    {
      id: 'tri-col-clavija',
      name: 'Clavija forjada de 1895',
      nameEn: '1895 Forged Iron Peg',
      category: 'gear',
      holdId: 'tri-18',
      description:
        'Evocación de las primeras clavijas de hierro instaladas por pioneros eslovenos para asegurar la vertical cresta caliza de Mali Triglav.',
      rewardCoins: 60,
    },
    {
      id: 'tri-col-torre',
      name: 'Insignia del Aljažev stolp',
      nameEn: 'Aljaž Tower Emblem',
      category: 'flag',
      holdId: 'tri-27',
      description:
        'Medalla conmemorativa en honor a Jakob Aljaž, quien el 7 de agosto de 1895 portó junto a cinco ayudantes las planchas de acero de la torre hasta la cumbre.',
      rewardCoins: 70,
    },
  ],
  holds: [
    // --- Tramo 1: Valle de Krma y Caliza (40..560) ---
    makeHold({ id: 'tri-0', x: 210, y: 40, type: 'ledge', branch: 'main', landmarkTag: 'Kredarica' }),
    makeHold({ id: 'tri-1', x: 248, y: 138, type: 'solid', branch: 'main' }),
    makeHold({ id: 'tri-2', x: 168, y: 242, type: 'solid', branch: 'main' }),
    // Bifurcación 1: losas seguras de caliza a la izquierda vs clavijas rápidas a la derecha
    makeHold({ id: 'tri-3', x: 94, y: 344, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tri-4', x: 288, y: 368, type: 'solid', branch: 'risky', special: 'iron_peg' }),
    makeHold({ id: 'tri-5', x: 146, y: 448, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tri-6', x: 326, y: 478, type: 'loose', branch: 'risky', special: 'iron_peg', crumbleTime: 1.7 }),
    makeHold({ id: 'tri-7', x: 214, y: 556, type: 'ledge', branch: 'main', landmarkTag: 'Losa del Karst' }),

    // --- Tramo 2: Refugio Kredarica (560..1180) ---
    makeHold({ id: 'tri-8', x: 138, y: 662, type: 'solid', branch: 'main' }),
    makeHold({ id: 'tri-9', x: 246, y: 748, type: 'loose', branch: 'main', crumbleTime: 1.75 }),
    makeHold({ id: 'tri-10', x: 196, y: 836, type: 'crack', branch: 'main', landmarkTag: 'Anclaje Kredarica' }),
    // Bifurcación 2: flanco del refugio Kredarica (derecha, seguro + sello) vs vía directa de clavijas (izquierda)
    makeHold({
      id: 'tri-11',
      x: 310,
      y: 942,
      type: 'solid',
      branch: 'safe',
      landmarkTag: 'Triglavski dom (2.515 m)',
      collectibleId: 'tri-col-sello',
    }),
    makeHold({ id: 'tri-12', x: 96, y: 968, type: 'solid', branch: 'risky', special: 'iron_peg' }),
    makeHold({ id: 'tri-13', x: 274, y: 1052, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tri-14', x: 122, y: 1094, type: 'solid', branch: 'risky', special: 'iron_peg' }),
    makeHold({ id: 'tri-15', x: 204, y: 1168, type: 'ledge', branch: 'main', landmarkTag: 'Collado de Kredarica' }),

    // --- Tramo 3: Cresta de Mali Triglav (1180..1800) ---
    makeHold({ id: 'tri-16', x: 288, y: 1278, type: 'solid', branch: 'main', special: 'iron_peg' }),
    // Bifurcación 3: rampa caliza izquierda (segura) vs escalera aérea de clavijas a la derecha (riesgo + reliquia)
    makeHold({ id: 'tri-17', x: 164, y: 1378, type: 'solid', branch: 'safe' }),
    makeHold({
      id: 'tri-18',
      x: 344,
      y: 1418,
      type: 'solid',
      branch: 'risky',
      special: 'iron_peg',
      collectibleId: 'tri-col-clavija',
    }),
    makeHold({ id: 'tri-19', x: 96, y: 1486, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tri-20', x: 308, y: 1550, type: 'loose', branch: 'risky', special: 'iron_peg', crumbleTime: 1.55 }),
    makeHold({ id: 'tri-21', x: 168, y: 1554, type: 'loose', branch: 'safe', crumbleTime: 1.8 }),
    makeHold({ id: 'tri-22', x: 226, y: 1620, type: 'crack', branch: 'main', landmarkTag: 'Anclaje Mali Triglav' }),
    makeHold({
      id: 'tri-23',
      x: 132,
      y: 1730,
      type: 'solid',
      branch: 'main',
      special: 'iron_peg',
      landmarkTag: 'Mali Triglav (2.725 m)',
    }),

    // --- Tramo 4: Torre Aljaž (1800..2300) ---
    makeHold({ id: 'tri-24', x: 244, y: 1838, type: 'loose', branch: 'main', crumbleTime: 1.65 }),
    makeHold({ id: 'tri-25', x: 182, y: 1936, type: 'ledge', branch: 'main', landmarkTag: 'Arista del Triglav' }),
    // Bifurcación final: cableado clásico izquierdo vs clavijas expuestas con escarcha a la derecha
    makeHold({ id: 'tri-26', x: 84, y: 2042, type: 'solid', branch: 'safe', special: 'iron_peg' }),
    makeHold({
      id: 'tri-27',
      x: 306,
      y: 2064,
      type: 'solid',
      branch: 'risky',
      special: 'iron_peg',
      collectibleId: 'tri-col-torre',
    }),
    makeHold({ id: 'tri-28', x: 138, y: 2148, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'tri-29', x: 342, y: 2188, type: 'ice', branch: 'risky', special: 'iron_peg' }),
    makeHold({ id: 'tri-30', x: 238, y: 2216, type: 'solid', branch: 'main', special: 'iron_peg' }),
    makeHold({
      id: 'tri-31',
      x: 210,
      y: 2300,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Aljažev stolp — Triglav (2.864 m)',
    }),
  ],
  fissures: [
    {
      id: 'tri-fis-1',
      y: 902,
      height: 34,
      xMin: 0,
      xMax: 248,
      side: 'left',
      style: 'chasm',
      label: 'Sima Kárstica de Kredarica',
    },
    {
      id: 'tri-fis-2',
      y: 1474,
      height: 36,
      xMin: 148,
      xMax: 272,
      side: 'center',
      style: 'chasm',
      label: 'Brecha de Mali Triglav',
    },
  ],
  summitReward: {
    postcardId: 'postcard-triglav',
    postcardTitle: 'Aljažev stolp · Techo de Eslovenia',
    postcardQuote:
      'Tres cabezas de caliza blanca y la torre de acero de Jakob Aljaž dominando el horizonte de los Alpes Julianos.',
    flagId: 'flag-triglav-slovenia',
    flagName: 'Banderín del Triglav',
    flagColors: ['#FFFFFF', '#005DA4', '#ED1C24'],
    coins: 180,
    unlockGearId: 'gear_ferrata',
  },
};
