import type { MountainDefinition } from '../types/mountain';
import { makeHold } from './shared';

/**
 * Matterhorn / Cervino / Mont Cervin (4.478 m) — Alpes Peninos (Valais, Suiza / Valle de Aosta, Italia).
 *
 * Pirámide glaciar esculpida en gneis oscuro y anfibolita del manto de Dent Blanche, alzada entre
 * Zermatt y Breuil-Cervinia. La ruta clásica recorre la afilada Arista Hörnli (Hörnligrat) desde
 * la Hörnlihütte (3.260 m), pasa junto al refugio de emergencia Solvayhütte (4.003 m), supera
 * El Hombro Helado (Schulter) y las cuerdas fijas superiores hasta el techo nevado de 4.478 m.
 */
export const matterhornMountain: MountainDefinition = {
  id: 'matterhorn',
  order: 13,
  name: 'Matterhorn',
  localName: 'Cervino / Mont Cervin',
  country: 'Suiza / Italia',
  region: 'Valais (Zermatt) / Valle de Aosta (Breuil-Cervinia)',
  range: 'Alpes Peninos',
  summitElevationM: 4478,
  baseElevationM: 3260,
  coordinates: '45°58\'35"N 7°39\'31"E',
  protectedArea: 'Inventario Federal BLN 1707 Dent Blanche – Matterhorn – Monte Rosa',
  culturalNote:
    'Coronado por primera vez el 14 de julio de 1865 por la cordada de Edward Whymper desde Zermatt por la Arista Hörnli —y tres días después por Jean-Antoine Carrel desde Breuil-Cervinia—, el Cervino encarna la historia del alpinismo europeo. La Solvayhütte (4.003 m), mantenida por el Club Alpino Suizo desde 1917, es estrictamente un refugio de emergencia: nunca debe planificarse como vivac, y el entorno protegido BLN 1707 exige descender todos los residuos y respetar las normas locales de Zermatt y del Valle de Aosta.',
  difficulty: 5,
  difficultyLabel: 'Legendario',
  estimatedTimeSec: 155,
  summitY: 2740,
  palette: {
    skyTop: '#0D1E38',
    skyMid: '#284B7A',
    skyBottom: '#E89A4C',
    sunOrMoon: '#FFD275',
    distantRange: '#2A3E5C',
    midSilhouette: '#1A2738',
    rockBase: '#3C434D',
    rockShadow: '#192333',
    rockHighlight: '#D49B54',
    accent: '#F2A93B',
    snowOrDust: '#F3F7FC',
    fogTint: '#C6D8EC',
  },
  // Silueta de 16 puntos: la inconfundible pirámide curvada en aleta de tiburón del Cervino
  // vista desde Zermatt — barrido cóncavo de la arista Hörnli a la izquierda, ápice ganchudo
  // en el centro-derecha y caída vertiginosa sobre El Hombro (Schulter) y la Cara Norte.
  silhouetteProfile: [
    0.10,
    0.14,
    0.21,
    0.30,
    0.42,
    0.57,
    0.73,
    0.88,
    1.00,
    0.93,
    0.67,
    0.51,
    0.43,
    0.32,
    0.21,
    0.12,
  ],
  signatureMechanic: 'arete_switchback',
  signatureTitle: 'Cambio de arista (Hörnligrat)',
  signatureVisualCue:
    'Cruza el filo de la Arista Hörnli entre el gneis dorado al sol de la Cara Este y la sombra helada en azul pizarra de la Cara Norte',
  uniqueHazardName: 'Ráfagas de arista y verglás en Cara Norte',
  ambientAudioProfile: 'high_glacier',
  sections: [
    {
      id: 'hornlihutte',
      name: 'Hörnlihütte',
      nameEn: 'Hörnli Hut',
      startY: 0,
      endY: 520,
      elevationStartM: 3260,
      elevationEndM: 3500,
      skyShift: '#D98943',
      ambientNote:
        'A 3.260 m sobre Zermatt, la Hörnlihütte despide a las cordadas antes del alba. Los primeros largos ascienden el zócalo de gneis oscuro iluminado en ámbar por el primer sol de la Cara Este.',
      windBase: 0.16,
      hazardIntensity: 0.24,
    },
    {
      id: 'arista-hornli-inferior',
      name: 'Arista Hörnli Inferior',
      nameEn: 'Lower Hörnli Ridge',
      startY: 520,
      endY: 1120,
      elevationStartM: 3500,
      elevationEndM: 3780,
      skyShift: '#385D8A',
      ambientNote:
        'Un laberinto vertical de placas de anfibolita, canales y repisas fracturadas donde la arista exige cambiar de vertiente constantemente entre la roca soleada y la sombra gélida.',
      windBase: -0.34,
      hazardIntensity: 0.46,
    },
    {
      id: 'refugio-solvay',
      name: 'Refugio Solvay — 4.003 m',
      nameEn: 'Solvay Hut — 4,003 m',
      startY: 1120,
      endY: 1680,
      elevationStartM: 3780,
      elevationEndM: 4030,
      skyShift: '#233B5E',
      ambientNote:
        'Colgada sobre un filo de 58 grados desde 1917, la cabaña de madera de la Solvayhütte (4.003 m) es solo un refugio de emergencia del SAC para tormentas o accidentes, nunca un alojamiento de ruta.',
      windBase: 0.45,
      hazardIntensity: 0.64,
    },
    {
      id: 'el-hombro-helado',
      name: 'El Hombro Helado',
      nameEn: 'The Frozen Shoulder',
      startY: 1680,
      endY: 2240,
      elevationStartM: 4030,
      elevationEndM: 4270,
      skyShift: '#182C4A',
      ambientNote:
        'En la Schulter la arista se afila sobre el abismo de 1.200 metros de la Cara Norte. El verglás y las placas de hielo duro exigen precisión quirúrgica antes del muro superior.',
      windBase: -0.60,
      hazardIntensity: 0.80,
    },
    {
      id: 'el-techo-del-cervino',
      name: 'El Techo del Cervino',
      nameEn: 'The Matterhorn Roof',
      startY: 2240,
      endY: 2740,
      elevationStartM: 4270,
      elevationEndM: 4478,
      skyShift: '#2B4B73',
      ambientNote:
        'Superadas las históricas cuerdas fijas del muro terminal, el reluciente techo nevado enlaza la cima suiza (4.478 m) y la cima italiana (4.477 m) sobre Zermatt y Breuil-Cervinia.',
      windBase: 0.70,
      hazardIntensity: 0.92,
    },
  ],
  landmarks: [
    {
      name: 'Hörnlihütte (3.260 m)',
      y: 40,
      side: 'center',
      kind: 'refuge',
    },
    {
      name: 'Solvayhütte (4.003 m)',
      y: 1468,
      side: 'right',
      kind: 'ridge_hut',
    },
    {
      name: 'El Hombro (Schulter)',
      y: 1924,
      side: 'left',
      kind: 'spire',
    },
    {
      name: 'Cima Cervino (4.478 m)',
      y: 2740,
      side: 'center',
      kind: 'cross',
    },
  ],
  fauna: [
    {
      id: 'mat-ibex',
      name: 'Íbice alpino (Steinbock)',
      nameEn: 'Alpine Ibex',
      species: 'Capra ibex',
      yRange: [40, 860],
      iconKind: 'ibex',
      fact: 'Reintroducido con éxito en los Alpes del Valais, recorre las repisas de gneis oscuro en torno a la Hörnlihütte gracias a sus pezuñas flexibles y adherentes.',
    },
    {
      id: 'mat-chough',
      name: 'Chova piquigualda (Alpendohle)',
      nameEn: 'Alpine Chough',
      species: 'Pyrrhocorax graculus',
      yRange: [880, 2140],
      iconKind: 'bird',
      fact: 'Acróbata aérea de alta montaña capaz de aprovechar las corrientes ascendentes del Hörnligrat por encima de los 4.000 metros, pasando en segundos del sol al frío de la Cara Norte.',
    },
    {
      id: 'mat-eagle',
      name: 'Águila real alpina',
      nameEn: 'Golden Eagle',
      species: 'Aquila chrysaetos',
      yRange: [1520, 2680],
      iconKind: 'eagle',
      fact: 'Con más de dos metros de envergadura, patrulla las térmicas entre Zermatt y Breuil-Cervinia vigilando las aristas cristalinas del macizo.',
    },
  ],
  collectibles: [
    {
      id: 'mat-col-crampon',
      name: 'Clavija Histórica de 1865',
      nameEn: '1865 Pioneer Piton',
      category: 'relic',
      holdId: 'mat-12',
      description:
        'Reliquia forjada en homenaje a las primeras cordadas pioneras de Zermatt y Breuil-Cervinia que abrieron la Arista Hörnli y la Arista del León en julio de 1865.',
      rewardCoins: 75,
    },
    {
      id: 'mat-col-solvay',
      name: 'Argolla de la Cuerda Fija',
      nameEn: 'Fixed Rope Iron Ring',
      category: 'gear',
      holdId: 'mat-22',
      description:
        'Anclaje alpino escondido en el cambio de arista helado sobre la Solvayhütte, donde la Cara Norte cae a plomo hacia el glaciar del Matterhorn.',
      rewardCoins: 85,
    },
    {
      id: 'mat-col-chough',
      name: 'Pluma de Alpendohle',
      nameEn: 'Alpine Chough Feather',
      category: 'fauna',
      holdId: 'mat-34',
      description:
        'Pluma negra tornasolada hallada en un espolón expuesto de la Cara Este, a pocos metros del techo nevado del Cervino.',
      rewardCoins: 95,
    },
  ],
  holds: [
    // ── Tramo 1: Hörnlihütte (y: 40..540) ──
    makeHold({ id: 'mat-0', x: 210, y: 40, type: 'ledge', branch: 'main', landmarkTag: 'Hörnlihütte' }),
    makeHold({ id: 'mat-1', x: 172, y: 140, type: 'solid', branch: 'main' }),
    makeHold({ id: 'mat-2', x: 248, y: 242, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-3', x: 312, y: 344, type: 'loose', branch: 'safe', crumbleTime: 1.85 }),
    makeHold({ id: 'mat-4', x: 156, y: 356, type: 'solid', branch: 'risky', special: 'ridge_switch' }),
    makeHold({ id: 'mat-5', x: 236, y: 454, type: 'solid', branch: 'main' }),
    // Repisa de descanso #1
    makeHold({ id: 'mat-6', x: 286, y: 540, type: 'ledge', branch: 'main', landmarkTag: 'Placas del Hörnli' }),

    // ── Tramo 2: Arista Hörnli Inferior (y: 540..1120) ──
    makeHold({ id: 'mat-7', x: 212, y: 636, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-8', x: 122, y: 734, type: 'loose', branch: 'main', crumbleTime: 1.75 }),
    makeHold({ id: 'mat-9', x: 288, y: 744, type: 'solid', branch: 'safe' }),
    makeHold({ id: 'mat-10', x: 204, y: 838, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-11', x: 314, y: 882, type: 'loose', branch: 'safe', crumbleTime: 1.7 }),
    // Coleccionable #1 en cambio de arista expuesto por la Cara Norte
    makeHold({
      id: 'mat-12',
      x: 78,
      y: 868,
      type: 'ice',
      branch: 'risky',
      special: 'ridge_switch',
      collectibleId: 'mat-col-crampon',
    }),
    // Checkpoint #1 (~y 980)
    makeHold({ id: 'mat-13', x: 196, y: 992, type: 'crack', branch: 'main', landmarkTag: 'Torreón Inferior' }),
    makeHold({ id: 'mat-14', x: 294, y: 1084, type: 'solid', branch: 'main', special: 'ridge_switch' }),

    // ── Tramo 3: Refugio Solvay — 4.003 m (y: 1120..1680) ──
    makeHold({ id: 'mat-15', x: 344, y: 1190, type: 'loose', branch: 'safe', crumbleTime: 1.65 }),
    makeHold({ id: 'mat-16', x: 168, y: 1188, type: 'ice', branch: 'risky', special: 'ridge_switch' }),
    makeHold({ id: 'mat-17', x: 254, y: 1304, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-18', x: 158, y: 1396, type: 'loose', branch: 'main', crumbleTime: 1.6 }),
    // Repisa de descanso #2: Refugio de emergencia Solvayhütte (4.003 m)
    makeHold({ id: 'mat-19', x: 274, y: 1468, type: 'ledge', branch: 'main', landmarkTag: 'Solvayhütte (4.003 m)' }),
    makeHold({ id: 'mat-20', x: 202, y: 1574, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-21', x: 320, y: 1662, type: 'loose', branch: 'safe', crumbleTime: 1.6 }),

    // ── Tramo 4: El Hombro Helado (y: 1680..2240) ──
    // Coleccionable #2 en travesía helada arriesgada hacia la Cara Norte
    makeHold({
      id: 'mat-22',
      x: 110,
      y: 1686,
      type: 'ice',
      branch: 'risky',
      special: 'ridge_switch',
      collectibleId: 'mat-col-solvay',
    }),
    makeHold({ id: 'mat-23', x: 224, y: 1794, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-24', x: 132, y: 1864, type: 'ice', branch: 'main' }),
    // Checkpoint #2 (~y 1920): El Hombro (Schulter)
    makeHold({ id: 'mat-25', x: 214, y: 1924, type: 'crack', branch: 'main', landmarkTag: 'El Hombro (Schulter)' }),
    makeHold({ id: 'mat-26', x: 304, y: 2022, type: 'ice', branch: 'safe', special: 'ridge_switch' }),
    makeHold({ id: 'mat-27', x: 120, y: 2036, type: 'ice', branch: 'risky', special: 'ridge_switch' }),
    makeHold({ id: 'mat-28', x: 218, y: 2134, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-29', x: 124, y: 2226, type: 'ice', branch: 'main' }),

    // ── Tramo 5: El Techo del Cervino (y: 2240..2740) ──
    makeHold({ id: 'mat-30', x: 294, y: 2236, type: 'loose', branch: 'safe', crumbleTime: 1.55 }),
    // Repisa de descanso #3: Base de las cuerdas fijas del techo
    makeHold({ id: 'mat-31', x: 206, y: 2324, type: 'ledge', branch: 'main', landmarkTag: 'Cuerdas Fijas' }),
    makeHold({ id: 'mat-32', x: 112, y: 2414, type: 'ice', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-33', x: 296, y: 2426, type: 'solid', branch: 'safe', special: 'ridge_switch' }),
    // Coleccionable #3 en espolón aéreo soleado bajo el techo nevado
    makeHold({
      id: 'mat-34',
      x: 348,
      y: 2524,
      type: 'ice',
      branch: 'risky',
      special: 'ridge_switch',
      collectibleId: 'mat-col-chough',
    }),
    makeHold({ id: 'mat-35', x: 206, y: 2532, type: 'solid', branch: 'main', special: 'ridge_switch' }),
    makeHold({ id: 'mat-36', x: 266, y: 2612, type: 'ice', branch: 'main' }),
    makeHold({ id: 'mat-37', x: 146, y: 2642, type: 'ice', branch: 'risky', special: 'ridge_switch' }),
    makeHold({
      id: 'mat-38',
      x: 210,
      y: 2740,
      type: 'ledge',
      branch: 'main',
      landmarkTag: 'Matterhorn / Cervino (4.478 m)',
    }),
  ],
  fissures: [
    {
      id: 'mat-fis-1',
      y: 1130,
      height: 34,
      xMin: 0,
      xMax: 248,
      side: 'left',
      style: 'overhang_roof',
      label: 'Techo del Hörnli',
    },
    {
      id: 'mat-fis-2',
      y: 1732,
      height: 34,
      xMin: 174,
      xMax: 420,
      side: 'right',
      style: 'ice_crevasse',
      label: 'Cornisa Helada de Solvay',
    },
    {
      id: 'mat-fis-3',
      y: 2472,
      height: 34,
      xMin: 0,
      xMax: 248,
      side: 'left',
      style: 'overhang_roof',
      label: 'Techo del Cervino',
    },
  ],
  summitReward: {
    postcardId: 'postcard-matterhorn',
    postcardTitle: 'Amanecer en la Arista Hörnli',
    postcardQuote:
      'En el filo exacto entre el sol dorado de la Cara Este y la sombra glacial de la Cara Norte, el Cervino recompensa la precisión y el respeto por la montaña.',
    flagId: 'flag-matterhorn',
    flagName: 'Banderín del Cervino (4.478 m)',
    flagColors: ['#D52B1E', '#F3F7FC', '#D49B54'],
    coins: 260,
    unlockGearId: 'gear_summit',
  },
};
