export type HorizonFeatureKind =
  | 'cloud_sea'
  | 'cloud_sea_ocean'
  | 'mediterranean_sea'
  | 'volcanic_sea'
  | 'glacier_basin'
  | 'glacial_lagoons'
  | 'loch_glint'
  | 'karst_sea'
  | 'dolomite_towers'
  | 'limestone_wall';

export type PeakShapeKind =
  | 'pyramid'
  | 'spire'
  | 'dome'
  | 'ridge'
  | 'crater'
  | 'twin'
  | 'wall'
  | 'horn';

export type SummitOutcropKind =
  | 'granite'
  | 'limestone'
  | 'volcanic'
  | 'snow_cornice'
  | 'slate'
  | 'dolomite';

export type PeakSnowStyle = 'none' | 'cap' | 'couloirs' | 'glacier' | 'patches' | 'rim';

export type PeakLandmarkDetail =
  | 'none'
  | 'antennas'
  | 'fumarole'
  | 'towers'
  | 'glacier_tongue'
  | 'scree_fan';

export interface SurroundingPeak {
  name: string;
  elevationM: number;
  directionEs: string;
  directionEn: string;
  /** Normalized horizontal anchor across the panorama (0..1) */
  panX: number;
  /** Depth layer: 0 = far horizon, 1 = mid range, 2 = near neighbor */
  layer: 0 | 1 | 2;
  /** Normalized vertical height above layer baseline (0.1..0.95) */
  prominence: number;
  /** Normalized half-width factor relative to viewWidth (0.08..0.32) */
  width: number;
  shape: PeakShapeKind;
  snowCap?: boolean;
  /** Show subtle label + pointer line when in viewport */
  featured?: boolean;
  /**
   * Custom real-world silhouette coordinates as normalized [u, h] pairs:
   * u in [-1..1] left-to-right across halfW, h in [0..1] height above baseY.
   * Should start at [-1, 0] and end at [1, 0].
   */
  profile?: Array<[number, number]>;
  /**
   * Secondary structural arêtes / ridge ribs descending from summit or sub-peaks
   * in normalized [u, h] coordinates, used to sculpt directional sunlit & shadowed faces.
   */
  ridgeLines?: Array<Array<[number, number]>>;
  /** Authentic alpine snow/ice distribution pattern */
  snowStyle?: PeakSnowStyle;
  /** Signature geological or man-made silhouette landmark (e.g. antennas, fumarole, glacier tongue) */
  landmarkDetail?: PeakLandmarkDetail;
  /** Optional geological rock tint override (blended with layer atmospheric color) */
  rockTone?: string;
}

export interface SummitPanoramaSpec {
  mountainId: string;
  vistaTitleEs: string;
  vistaTitleEn: string;
  horizonFeature: HorizonFeatureKind;
  sunX: number;
  sunY: number;
  summitOutcrop: SummitOutcropKind;
  ambientMotif: 'bird' | 'snow' | 'embers' | 'mist' | 'glint';
  surroundingPeaks: SurroundingPeak[];
}

export const SUMMIT_PANORAMAS: Record<string, SummitPanoramaSpec> = {
  // 1. MONTSERRAT — Rounded conglomerate monoliths & Pre-Pyrenees horizon
  montserrat: {
    mountainId: 'montserrat',
    vistaTitleEs: 'Horizonte desde Sant Jeroni · Prepirineo y Mediterráneo',
    vistaTitleEn: 'Horizon from Sant Jeroni · Pre-Pyrenees & Mediterranean',
    horizonFeature: 'mediterranean_sea',
    sunX: 0.78,
    sunY: 0.24,
    summitOutcrop: 'limestone',
    ambientMotif: 'bird',
    surroundingPeaks: [
      {
        name: 'Pedraforca',
        elevationM: 2506,
        directionEs: 'N',
        directionEn: 'N',
        panX: 0.16,
        layer: 0,
        prominence: 0.56,
        width: 0.18,
        shape: 'twin',
        snowCap: true,
        snowStyle: 'patches',
        landmarkDetail: 'scree_fan',
        featured: true,
        // Iconic asymmetric U-shaped twin prongs: Pollegó Superior (L), Enforcadura col, Pollegó Inferior (R)
        profile: [
          [-1.0, 0.0], [-0.82, 0.24], [-0.64, 0.52], [-0.46, 0.84], [-0.34, 1.0],
          [-0.24, 0.91], [-0.14, 0.64], [-0.04, 0.48], [0.08, 0.50], [0.22, 0.78],
          [0.34, 0.90], [0.46, 0.74], [0.64, 0.46], [0.84, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.34, 1.0], [-0.38, 0.66], [-0.46, 0.34], [-0.52, 0.0]],
          [[0.34, 0.90], [0.28, 0.58], [0.18, 0.28], [0.10, 0.0]],
        ],
      },
      {
        name: 'Puigmal',
        elevationM: 2910,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.44,
        layer: 0,
        prominence: 0.48,
        width: 0.22,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'patches',
        featured: false,
        // Broad rounded Eastern Pyrenean dome with wide gentle flanks
        profile: [
          [-1.0, 0.0], [-0.82, 0.26], [-0.62, 0.54], [-0.40, 0.78], [-0.18, 0.94],
          [0.02, 1.0], [0.22, 0.95], [0.44, 0.80], [0.66, 0.54], [0.84, 0.26], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [-0.08, 0.62], [-0.16, 0.30], [-0.22, 0.0]],
          [[0.22, 0.95], [0.34, 0.56], [0.48, 0.24], [0.58, 0.0]],
        ],
      },
      {
        name: "Turó de l'Home",
        elevationM: 1706,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.78,
        layer: 0,
        prominence: 0.36,
        width: 0.24,
        shape: 'ridge',
        snowStyle: 'none',
        featured: false,
        // Rolling Montseny massif with Les Agudes shoulder and rounded main crest
        profile: [
          [-1.0, 0.0], [-0.78, 0.32], [-0.54, 0.62], [-0.32, 0.80], [-0.14, 0.74],
          [0.08, 0.92], [0.26, 1.0], [0.46, 0.86], [0.68, 0.56], [0.86, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.26, 1.0], [0.18, 0.62], [0.06, 0.28], [-0.04, 0.0]],
          [[-0.32, 0.80], [-0.36, 0.46], [-0.44, 0.0]],
        ],
      },
      {
        name: 'Albarda Castellana',
        elevationM: 1178,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.34,
        layer: 1,
        prominence: 0.62,
        width: 0.16,
        shape: 'wall',
        snowStyle: 'none',
        rockTone: '#a8927c',
        featured: true,
        // Rounded bulbous Montserrat conglomerate bastion with vertical rock flutes
        profile: [
          [-1.0, 0.0], [-0.82, 0.34], [-0.70, 0.72], [-0.54, 0.88], [-0.38, 0.84],
          [-0.22, 0.96], [-0.04, 1.0], [0.14, 0.93], [0.30, 0.82], [0.46, 0.88],
          [0.62, 0.74], [0.76, 0.42], [0.88, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.04, 1.0], [-0.10, 0.66], [-0.16, 0.32], [-0.20, 0.0]],
          [[-0.54, 0.88], [-0.58, 0.50], [-0.64, 0.0]],
          [[0.46, 0.88], [0.42, 0.52], [0.36, 0.0]],
        ],
      },
      {
        name: 'Cavall Bernat',
        elevationM: 1111,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.76,
        layer: 2,
        prominence: 0.82,
        width: 0.09,
        shape: 'spire',
        snowStyle: 'none',
        rockTone: '#b59d84',
        featured: true,
        // Iconic slender vertical conglomerate finger/obelisk with rounded tip on rocky pedestal
        profile: [
          [-1.0, 0.0], [-0.76, 0.24], [-0.52, 0.40], [-0.30, 0.46], [-0.24, 0.72],
          [-0.18, 0.92], [-0.06, 0.99], [0.06, 1.0], [0.18, 0.93], [0.22, 0.70],
          [0.26, 0.44], [0.48, 0.36], [0.74, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [-0.04, 0.68], [-0.08, 0.36], [-0.14, 0.0]],
        ],
      },
    ],
  },

  // 2. PEÑALARA — Sierra de Guadarrama granite domes, Siete Picos & Bola del Mundo antennas
  penalara: {
    mountainId: 'penalara',
    vistaTitleEs: 'Vista sobre el Circo y las Cumbres de Guadarrama',
    vistaTitleEn: 'View across the Cirque & Peaks of Guadarrama',
    horizonFeature: 'glacial_lagoons',
    sunX: 0.22,
    sunY: 0.25,
    summitOutcrop: 'granite',
    ambientMotif: 'mist',
    surroundingPeaks: [
      {
        name: 'Siete Picos',
        elevationM: 2138,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.18,
        layer: 0,
        prominence: 0.44,
        width: 0.24,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'patches',
        featured: false,
        // Unmistakable serrated 7-tooth granite crest
        profile: [
          [-1.0, 0.0], [-0.84, 0.34], [-0.70, 0.76], [-0.60, 0.62], [-0.48, 0.86],
          [-0.36, 0.70], [-0.24, 0.94], [-0.12, 0.76], [0.02, 1.0], [0.14, 0.80],
          [0.26, 0.92], [0.38, 0.74], [0.50, 0.84], [0.62, 0.64], [0.74, 0.72],
          [0.86, 0.36], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [0.08, 0.60], [0.16, 0.26], [0.22, 0.0]],
          [[-0.48, 0.86], [-0.42, 0.46], [-0.34, 0.0]],
          [[0.50, 0.84], [0.56, 0.46], [0.64, 0.0]],
        ],
      },
      {
        name: 'La Maliciosa',
        elevationM: 2227,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.48,
        layer: 0,
        prominence: 0.58,
        width: 0.19,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Steep, sharp granite pyramid with a pronounced eastern shoulder (Peñotillo)
        profile: [
          [-1.0, 0.0], [-0.76, 0.28], [-0.52, 0.54], [-0.28, 0.78], [-0.08, 0.95],
          [0.02, 1.0], [0.16, 0.82], [0.32, 0.62], [0.46, 0.66], [0.64, 0.44],
          [0.84, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [0.06, 0.62], [0.14, 0.30], [0.22, 0.0]],
          [[-0.28, 0.78], [-0.20, 0.44], [-0.14, 0.0]],
        ],
      },
      {
        name: 'Bola del Mundo',
        elevationM: 2265,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.82,
        layer: 1,
        prominence: 0.56,
        width: 0.22,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'patches',
        landmarkDetail: 'antennas',
        featured: true,
        // Broad smooth granite dome topped by its 3 iconic red-and-white TV transmitter towers
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.62, 0.60], [-0.40, 0.84], [-0.18, 0.96],
          [0.0, 1.0], [0.20, 0.96], [0.42, 0.84], [0.64, 0.58], [0.84, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [0.10, 0.64], [0.20, 0.30], [0.28, 0.0]],
          [[-0.40, 0.84], [-0.30, 0.48], [-0.22, 0.0]],
        ],
      },
      {
        name: 'Cabezas de Hierro',
        elevationM: 2381,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.20,
        layer: 1,
        prominence: 0.68,
        width: 0.24,
        shape: 'twin',
        snowCap: true,
        snowStyle: 'patches',
        featured: true,
        // Massive double-humped granite massif (Cabeza Menor & Cabeza Mayor) with broad snow bowls
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.62, 0.62], [-0.42, 0.88], [-0.26, 0.94],
          [-0.10, 0.82], [0.06, 0.78], [0.24, 0.94], [0.38, 1.0], [0.54, 0.86],
          [0.72, 0.56], [0.88, 0.26], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.38, 1.0], [0.44, 0.64], [0.52, 0.30], [0.58, 0.0]],
          [[-0.26, 0.94], [-0.18, 0.58], [-0.10, 0.24], [-0.04, 0.0]],
        ],
      },
      {
        name: 'Dos Hermanas',
        elevationM: 2285,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.60,
        layer: 2,
        prominence: 0.64,
        width: 0.18,
        shape: 'twin',
        snowCap: true,
        snowStyle: 'patches',
        featured: false,
        // Close-set pair of rounded granite twins leading from Peñalara
        profile: [
          [-1.0, 0.0], [-0.78, 0.32], [-0.56, 0.66], [-0.36, 0.94], [-0.20, 1.0],
          [-0.04, 0.84], [0.08, 0.72], [0.24, 0.88], [0.38, 0.92], [0.56, 0.68],
          [0.78, 0.34], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.20, 1.0], [-0.10, 0.62], [0.0, 0.28], [0.08, 0.0]],
          [[0.38, 0.92], [0.46, 0.54], [0.56, 0.0]],
        ],
      },
    ],
  },

  // 3. BEN NEVIS — Scottish Highlands corries, whaleback ridges & snow couloirs
  'ben-nevis': {
    mountainId: 'ben-nevis',
    vistaTitleEs: 'Cresta de las Highlands y Lochaber desde la cumbre',
    vistaTitleEn: 'Highland Ridges & Lochaber from the Summit',
    horizonFeature: 'loch_glint',
    sunX: 0.72,
    sunY: 0.24,
    summitOutcrop: 'granite',
    ambientMotif: 'mist',
    surroundingPeaks: [
      {
        name: 'Stob Bàn',
        elevationM: 999,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.14,
        layer: 0,
        prominence: 0.48,
        width: 0.19,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'cap',
        rockTone: '#9ea8b4',
        featured: false,
        // Famous pale quartzite-capped conical peak of the Mamores
        profile: [
          [-1.0, 0.0], [-0.76, 0.24], [-0.52, 0.50], [-0.28, 0.76], [-0.08, 0.96],
          [0.02, 1.0], [0.14, 0.90], [0.34, 0.66], [0.58, 0.42], [0.80, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [-0.06, 0.62], [-0.14, 0.30], [-0.22, 0.0]],
        ],
      },
      {
        name: 'Binnein Mòr',
        elevationM: 1130,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.46,
        layer: 0,
        prominence: 0.56,
        width: 0.21,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // High sinuous Highland crest with sharp central summit & stepped subsidiary ridges
        profile: [
          [-1.0, 0.0], [-0.82, 0.28], [-0.62, 0.56], [-0.42, 0.72], [-0.24, 0.68],
          [-0.06, 0.92], [0.06, 1.0], [0.20, 0.86], [0.38, 0.74], [0.56, 0.64],
          [0.76, 0.36], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.06, 1.0], [-0.02, 0.64], [-0.12, 0.30], [-0.18, 0.0]],
          [[0.38, 0.74], [0.32, 0.42], [0.24, 0.0]],
        ],
      },
      {
        name: 'Aonach Mòr',
        elevationM: 1221,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.82,
        layer: 1,
        prominence: 0.64,
        width: 0.24,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Broad flat-topped whaleback plateau with sheer carved corrie cliffs & snow cornices
        profile: [
          [-1.0, 0.0], [-0.84, 0.38], [-0.68, 0.76], [-0.48, 0.94], [-0.24, 0.98],
          [0.02, 1.0], [0.26, 0.97], [0.48, 0.90], [0.64, 0.68], [0.80, 0.36], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.24, 0.98], [-0.30, 0.62], [-0.38, 0.28], [-0.44, 0.0]],
          [[0.26, 0.97], [0.20, 0.58], [0.12, 0.24], [0.06, 0.0]],
        ],
      },
      {
        name: 'Aonach Beag',
        elevationM: 1234,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.62,
        layer: 1,
        prominence: 0.62,
        width: 0.20,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Steep-sided Highland dome with snow-filled gullies
        profile: [
          [-1.0, 0.0], [-0.80, 0.30], [-0.58, 0.64], [-0.34, 0.88], [-0.12, 0.98],
          [0.08, 1.0], [0.28, 0.90], [0.50, 0.66], [0.74, 0.34], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.08, 1.0], [0.0, 0.60], [-0.10, 0.28], [-0.18, 0.0]],
        ],
      },
      {
        name: 'Càrn Mòr Dearg',
        elevationM: 1220,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.20,
        layer: 2,
        prominence: 0.72,
        width: 0.22,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#7c6460',
        featured: true,
        // Dramatic curving CMD Arête sweeping up to a sharp reddish-granite summit
        profile: [
          [-1.0, 0.0], [-0.80, 0.26], [-0.56, 0.50], [-0.34, 0.76], [-0.14, 0.95],
          [-0.02, 1.0], [0.14, 0.82], [0.34, 0.64], [0.54, 0.56], [0.76, 0.34], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.02, 1.0], [-0.10, 0.64], [-0.20, 0.32], [-0.28, 0.0]],
          [[0.34, 0.64], [0.28, 0.34], [0.20, 0.0]],
        ],
      },
    ],
  },

  // 4. TEIDE — Las Cañadas caldera walls, Pico Viejo sunken crater & Atlantic islands
  teide: {
    mountainId: 'teide',
    vistaTitleEs: 'Las Cañadas, mar de nubes y archipiélago canario',
    vistaTitleEn: 'Las Cañadas, Sea of Clouds & Canary Archipelago',
    horizonFeature: 'cloud_sea_ocean',
    sunX: 0.76,
    sunY: 0.23,
    summitOutcrop: 'volcanic',
    ambientMotif: 'glint',
    surroundingPeaks: [
      {
        name: 'Roque de los Muchachos',
        elevationM: 2426,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.14,
        layer: 0,
        prominence: 0.34,
        width: 0.20,
        shape: 'dome',
        snowStyle: 'none',
        featured: false,
        // Distant La Palma Caldera de Taburiente shield rising gently from the ocean horizon
        profile: [
          [-1.0, 0.0], [-0.78, 0.32], [-0.52, 0.66], [-0.26, 0.90], [0.0, 1.0],
          [0.24, 0.94], [0.50, 0.72], [0.76, 0.38], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.10, 0.56], [-0.20, 0.0]],
        ],
      },
      {
        name: 'Garajonay',
        elevationM: 1487,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.50,
        layer: 0,
        prominence: 0.30,
        width: 0.18,
        shape: 'dome',
        snowStyle: 'none',
        featured: true,
        // Low flat-domed volcanic shield of La Gomera floating above the sea of clouds
        profile: [
          [-1.0, 0.0], [-0.76, 0.38], [-0.48, 0.78], [-0.18, 0.96], [0.08, 1.0],
          [0.34, 0.90], [0.62, 0.64], [0.84, 0.30], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.08, 1.0], [-0.04, 0.52], [-0.14, 0.0]],
        ],
      },
      {
        name: 'Roque de la Grieta',
        elevationM: 2576,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.84,
        layer: 1,
        prominence: 0.56,
        width: 0.15,
        shape: 'spire',
        snowStyle: 'none',
        rockTone: '#6b4d3e',
        featured: false,
        // Jagged basaltic volcanic dike/crag on the Las Cañadas caldera rim
        profile: [
          [-1.0, 0.0], [-0.76, 0.28], [-0.50, 0.56], [-0.28, 0.86], [-0.10, 0.78],
          [0.04, 1.0], [0.18, 0.84], [0.36, 0.58], [0.62, 0.36], [0.84, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.04, 0.62], [-0.12, 0.28], [-0.18, 0.0]],
        ],
      },
      {
        name: 'Montaña Guajara',
        elevationM: 2715,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.80,
        layer: 1,
        prominence: 0.66,
        width: 0.23,
        shape: 'wall',
        snowStyle: 'none',
        rockTone: '#8c5e42',
        featured: true,
        // Unmistakable flat-topped tabular mesa & stratified volcanic amphitheatre cliff
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.68, 0.74], [-0.56, 0.94], [-0.30, 0.98],
          [-0.02, 1.0], [0.28, 0.97], [0.54, 0.92], [0.66, 0.68], [0.80, 0.32], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.30, 0.98], [-0.36, 0.58], [-0.44, 0.24], [-0.50, 0.0]],
          [[0.28, 0.97], [0.22, 0.56], [0.16, 0.22], [0.10, 0.0]],
        ],
      },
      {
        name: 'Pico Viejo',
        elevationM: 3135,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.20,
        layer: 2,
        prominence: 0.76,
        width: 0.28,
        shape: 'crater',
        snowCap: true,
        snowStyle: 'rim',
        rockTone: '#4f3a32',
        featured: true,
        // Massive volcanic stratocone truncated by its huge 800m sunken circular caldera
        profile: [
          [-1.0, 0.0], [-0.82, 0.26], [-0.64, 0.54], [-0.46, 0.82], [-0.32, 0.96],
          [-0.18, 0.84], [0.0, 0.78], [0.18, 0.85], [0.34, 1.0], [0.50, 0.76],
          [0.68, 0.48], [0.86, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.32, 0.96], [-0.40, 0.60], [-0.50, 0.28], [-0.58, 0.0]],
          [[0.0, 0.78], [-0.06, 0.46], [-0.12, 0.0]],
          [[0.34, 1.0], [0.26, 0.62], [0.18, 0.28], [0.12, 0.0]],
        ],
      },
    ],
  },

  // 5. MULHACÉN — Sierra Nevada dark mica-schist tajos, Veleta's sheer north cliff & Alcazaba
  mulhacen: {
    mountainId: 'mulhacen',
    vistaTitleEs: 'Sierra Nevada hacia el Mediterráneo y el Atlas',
    vistaTitleEn: 'Sierra Nevada toward the Mediterranean & Atlas',
    horizonFeature: 'mediterranean_sea',
    sunX: 0.28,
    sunY: 0.22,
    summitOutcrop: 'slate',
    ambientMotif: 'glint',
    surroundingPeaks: [
      {
        name: 'Pico del Caballo',
        elevationM: 3011,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.12,
        layer: 0,
        prominence: 0.44,
        width: 0.18,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'patches',
        featured: false,
        // Clean triangular dark-schist pyramid at the SW end of the 3,000ers
        profile: [
          [-1.0, 0.0], [-0.74, 0.28], [-0.48, 0.56], [-0.22, 0.84], [0.0, 1.0],
          [0.24, 0.80], [0.50, 0.52], [0.76, 0.24], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [0.08, 0.58], [0.18, 0.24], [0.26, 0.0]],
        ],
      },
      {
        name: 'Puntal de la Caldera',
        elevationM: 3226,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.36,
        layer: 1,
        prominence: 0.58,
        width: 0.16,
        shape: 'spire',
        snowCap: true,
        snowStyle: 'patches',
        featured: false,
        // Craggy dark schist pinnacle guarding Laguna de la Caldera
        profile: [
          [-1.0, 0.0], [-0.74, 0.30], [-0.46, 0.58], [-0.22, 0.86], [-0.04, 1.0],
          [0.14, 0.88], [0.34, 0.62], [0.58, 0.42], [0.80, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.04, 1.0], [0.06, 0.60], [0.16, 0.26], [0.24, 0.0]],
        ],
      },
      {
        name: 'Cerro de los Machos',
        elevationM: 3327,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.54,
        layer: 1,
        prominence: 0.62,
        width: 0.18,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Steep northern schist cliff wall with a serrated ridge crest
        profile: [
          [-1.0, 0.0], [-0.80, 0.34], [-0.56, 0.68], [-0.32, 0.88], [-0.10, 0.82],
          [0.10, 1.0], [0.30, 0.90], [0.52, 0.66], [0.76, 0.34], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.10, 1.0], [0.18, 0.60], [0.28, 0.26], [0.34, 0.0]],
          [[-0.32, 0.88], [-0.24, 0.48], [-0.16, 0.0]],
        ],
      },
      {
        name: 'Pico Veleta',
        elevationM: 3396,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.20,
        layer: 2,
        prominence: 0.78,
        width: 0.22,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#525b6e',
        featured: true,
        // Iconic asymmetric shark-fin / tilted slab: long smooth south ramp (L) cut off by sheer 500m north cliff (R)
        profile: [
          [-1.0, 0.0], [-0.80, 0.22], [-0.56, 0.44], [-0.30, 0.66], [-0.04, 0.84],
          [0.18, 0.96], [0.30, 1.0], [0.36, 0.74], [0.42, 0.48], [0.56, 0.34],
          [0.78, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.30, 1.0], [0.28, 0.64], [0.26, 0.32], [0.22, 0.0]],
          [[-0.04, 0.84], [0.06, 0.50], [0.14, 0.0]],
        ],
      },
      {
        name: 'La Alcazaba',
        elevationM: 3371,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.80,
        layer: 2,
        prominence: 0.74,
        width: 0.24,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#4b5568',
        featured: true,
        // Massive fortress-like dark schist wall with crenellated ridge (Peñón del Globo)
        profile: [
          [-1.0, 0.0], [-0.82, 0.36], [-0.66, 0.74], [-0.46, 0.90], [-0.26, 0.84],
          [-0.08, 0.96], [0.08, 1.0], [0.24, 0.92], [0.42, 0.86], [0.58, 0.74],
          [0.76, 0.42], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.08, 1.0], [0.16, 0.62], [0.24, 0.28], [0.32, 0.0]],
          [[-0.46, 0.90], [-0.38, 0.52], [-0.30, 0.0]],
          [[0.42, 0.86], [0.48, 0.48], [0.56, 0.0]],
        ],
      },
      {
        name: 'El Tosal / Tajos',
        elevationM: 3180,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.50,
        layer: 0,
        prominence: 0.52,
        width: 0.20,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'patches',
        featured: true,
        // Broad dark-schist shouldered massif with high snowfields
        profile: [
          [-1.0, 0.0], [-0.78, 0.30], [-0.54, 0.62], [-0.28, 0.86], [-0.04, 0.98],
          [0.14, 1.0], [0.36, 0.86], [0.60, 0.58], [0.82, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.14, 1.0], [0.22, 0.58], [0.30, 0.0]],
        ],
      },
    ],
  },

  // 6. PEDRAFORCA — Serra del Cadí rampart, El Calderer & Pollegó Inferior across the Enforcadura
  pedraforca: {
    mountainId: 'pedraforca',
    vistaTitleEs: 'El Cadí-Moixeró y el Berguedà desde el Pollegó Superior',
    vistaTitleEn: 'Cadí-Moixeró & Berguedà from Pollegó Superior',
    horizonFeature: 'limestone_wall',
    sunX: 0.74,
    sunY: 0.24,
    summitOutcrop: 'limestone',
    ambientMotif: 'bird',
    surroundingPeaks: [
      {
        name: 'Puig Canal Baridana',
        elevationM: 2647,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.16,
        layer: 0,
        prominence: 0.56,
        width: 0.22,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Sheer vertical western Cadí limestone rampart cut by snow canals
        profile: [
          [-1.0, 0.0], [-0.84, 0.38], [-0.68, 0.82], [-0.46, 0.94], [-0.22, 0.92],
          [0.02, 1.0], [0.26, 0.95], [0.50, 0.88], [0.68, 0.66], [0.84, 0.32], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [-0.04, 0.60], [-0.12, 0.26], [-0.18, 0.0]],
          [[-0.46, 0.94], [-0.52, 0.52], [-0.58, 0.0]],
        ],
      },
      {
        name: 'Vulturó · Cadí',
        elevationM: 2648,
        directionEs: 'N',
        directionEn: 'N',
        panX: 0.46,
        layer: 0,
        prominence: 0.62,
        width: 0.28,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#b0b5be',
        featured: true,
        // Iconic long crenellated limestone fortress wall of Serra del Cadí with parallel vertical couloirs
        profile: [
          [-1.0, 0.0], [-0.86, 0.42], [-0.72, 0.82], [-0.54, 0.92], [-0.38, 0.86],
          [-0.20, 0.96], [-0.02, 1.0], [0.16, 0.94], [0.34, 0.98], [0.52, 0.88],
          [0.68, 0.78], [0.84, 0.38], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.02, 1.0], [-0.08, 0.60], [-0.14, 0.26], [-0.20, 0.0]],
          [[0.34, 0.98], [0.28, 0.58], [0.22, 0.0]],
          [[-0.54, 0.92], [-0.58, 0.50], [-0.64, 0.0]],
        ],
      },
      {
        name: "Serra d'Ensija",
        elevationM: 2317,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.84,
        layer: 0,
        prominence: 0.42,
        width: 0.24,
        shape: 'ridge',
        snowStyle: 'none',
        featured: false,
        // Broad rolling limestone plateau ridge
        profile: [
          [-1.0, 0.0], [-0.78, 0.32], [-0.52, 0.66], [-0.24, 0.88], [0.04, 1.0],
          [0.32, 0.92], [0.58, 0.68], [0.80, 0.34], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.06, 0.56], [-0.16, 0.0]],
        ],
      },
      {
        name: 'El Calderer',
        elevationM: 2497,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.20,
        layer: 1,
        prominence: 0.70,
        width: 0.15,
        shape: 'spire',
        snowCap: false,
        snowStyle: 'none',
        rockTone: '#c2c5cc',
        featured: true,
        // Sharp rocky limestone gendarme tooth right beside Pollegó Superior
        profile: [
          [-1.0, 0.0], [-0.74, 0.30], [-0.46, 0.62], [-0.22, 0.88], [-0.04, 1.0],
          [0.10, 0.86], [0.26, 0.70], [0.46, 0.54], [0.72, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.04, 1.0], [-0.10, 0.62], [-0.18, 0.28], [-0.24, 0.0]],
        ],
      },
      {
        name: 'Pollegó Inferior',
        elevationM: 2445,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.78,
        layer: 2,
        prominence: 0.82,
        width: 0.19,
        shape: 'horn',
        snowStyle: 'none',
        landmarkDetail: 'scree_fan',
        rockTone: '#c8cbd2',
        featured: true,
        // Dramatic jagged pale limestone horn directly across the Enforcadura col with bright scree chute
        profile: [
          [-1.0, 0.0], [-0.78, 0.26], [-0.54, 0.54], [-0.30, 0.82], [-0.08, 0.94],
          [0.06, 1.0], [0.20, 0.84], [0.36, 0.68], [0.56, 0.46], [0.78, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.06, 1.0], [-0.02, 0.64], [-0.12, 0.32], [-0.20, 0.0]],
          [[-0.30, 0.82], [-0.38, 0.46], [-0.48, 0.0]],
        ],
      },
    ],
  },

  // 7. ETNA — Steaming summit craters, parasitic cinder cones & Sicilian mountains
  etna: {
    mountainId: 'etna',
    vistaTitleEs: 'Cráteres sommitales y mar Jónico desde Mungibeddu',
    vistaTitleEn: 'Summit Craters & Ionian Sea from Mungibeddu',
    horizonFeature: 'volcanic_sea',
    sunX: 0.26,
    sunY: 0.23,
    summitOutcrop: 'volcanic',
    ambientMotif: 'embers',
    surroundingPeaks: [
      {
        name: 'Rocca Novara',
        elevationM: 1340,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.86,
        layer: 0,
        prominence: 0.36,
        width: 0.17,
        shape: 'pyramid',
        snowStyle: 'none',
        featured: false,
        // Known as the "Matterhorn of Sicily" — sharp, distinctive rocky pyramid in the Peloritani
        profile: [
          [-1.0, 0.0], [-0.72, 0.26], [-0.44, 0.54], [-0.18, 0.84], [0.02, 1.0],
          [0.20, 0.82], [0.46, 0.50], [0.74, 0.24], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [0.08, 0.58], [0.16, 0.0]],
        ],
      },
      {
        name: 'Monte Soro',
        elevationM: 1847,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.16,
        layer: 0,
        prominence: 0.40,
        width: 0.24,
        shape: 'dome',
        snowStyle: 'none',
        featured: true,
        // Broad gentle rounded dome of the Nebrodi range
        profile: [
          [-1.0, 0.0], [-0.76, 0.32], [-0.50, 0.66], [-0.24, 0.90], [0.02, 1.0],
          [0.28, 0.92], [0.54, 0.66], [0.78, 0.32], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [0.12, 0.54], [0.22, 0.0]],
        ],
      },
      {
        name: 'Punta Lucia',
        elevationM: 2934,
        directionEs: 'N',
        directionEn: 'N',
        panX: 0.50,
        layer: 1,
        prominence: 0.58,
        width: 0.20,
        shape: 'crater',
        snowCap: true,
        snowStyle: 'rim',
        landmarkDetail: 'fumarole',
        rockTone: '#403638',
        featured: true,
        // Eroded volcanic sub-crater rim with basaltic shoulders and steam wisps
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.54, 0.58], [-0.30, 0.94], [-0.14, 0.86],
          [0.04, 0.82], [0.22, 1.0], [0.42, 0.72], [0.64, 0.44], [0.84, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.22, 1.0], [0.28, 0.60], [0.36, 0.26], [0.44, 0.0]],
          [[-0.30, 0.94], [-0.22, 0.54], [-0.14, 0.0]],
        ],
      },
      {
        name: 'Montagnola',
        elevationM: 2644,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.80,
        layer: 1,
        prominence: 0.54,
        width: 0.21,
        shape: 'dome',
        snowStyle: 'none',
        rockTone: '#493c3a',
        featured: false,
        // Classic smooth dark-cinder parasitic scoria cone with softly truncated top
        profile: [
          [-1.0, 0.0], [-0.78, 0.30], [-0.54, 0.64], [-0.30, 0.92], [-0.08, 0.99],
          [0.14, 1.0], [0.34, 0.90], [0.58, 0.60], [0.80, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.14, 1.0], [0.22, 0.58], [0.32, 0.0]],
        ],
      },
      {
        name: 'Cráter Voragine',
        elevationM: 3340,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.72,
        layer: 2,
        prominence: 0.78,
        width: 0.26,
        shape: 'crater',
        snowCap: true,
        snowStyle: 'rim',
        landmarkDetail: 'fumarole',
        rockTone: '#362d30',
        featured: true,
        // Colossal dark basaltic summit crater with breached caldera rim & active steam plume
        profile: [
          [-1.0, 0.0], [-0.82, 0.28], [-0.62, 0.58], [-0.42, 0.88], [-0.26, 0.98],
          [-0.12, 0.84], [0.04, 0.78], [0.20, 0.88], [0.34, 1.0], [0.52, 0.74],
          [0.70, 0.44], [0.86, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.26, 0.98], [-0.18, 0.60], [-0.10, 0.26], [-0.04, 0.0]],
          [[0.34, 1.0], [0.42, 0.62], [0.52, 0.28], [0.60, 0.0]],
        ],
      },
    ],
  },

  // 8. TRIGLAV — Julian Alps bleached pale limestone pyramids & Jalovec spire
  triglav: {
    mountainId: 'triglav',
    vistaTitleEs: 'Mar calizo de los Alpes Julianos desde la Torre Aljaž',
    vistaTitleEn: 'Karst Sea of the Julian Alps from Aljaž Tower',
    horizonFeature: 'karst_sea',
    sunX: 0.72,
    sunY: 0.24,
    summitOutcrop: 'limestone',
    ambientMotif: 'mist',
    surroundingPeaks: [
      {
        name: 'Kanin',
        elevationM: 2587,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.10,
        layer: 0,
        prominence: 0.46,
        width: 0.20,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Long rugged karst limestone wall with high snowfields
        profile: [
          [-1.0, 0.0], [-0.82, 0.36], [-0.64, 0.76], [-0.42, 0.92], [-0.18, 0.88],
          [0.06, 1.0], [0.30, 0.94], [0.54, 0.82], [0.74, 0.50], [0.88, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.06, 1.0], [-0.02, 0.58], [-0.12, 0.0]],
          [[-0.42, 0.92], [-0.48, 0.48], [-0.56, 0.0]],
        ],
      },
      {
        name: 'Mangart',
        elevationM: 2679,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.46,
        layer: 0,
        prominence: 0.64,
        width: 0.17,
        shape: 'horn',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#c6cdd6',
        featured: true,
        // Iconic sharp asymmetric Julian Alps limestone horn with sweeping buttresses
        profile: [
          [-1.0, 0.0], [-0.78, 0.26], [-0.54, 0.52], [-0.30, 0.76], [-0.08, 0.94],
          [0.08, 1.0], [0.22, 0.80], [0.38, 0.62], [0.60, 0.40], [0.82, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.08, 1.0], [0.0, 0.62], [-0.10, 0.30], [-0.18, 0.0]],
          [[-0.30, 0.76], [-0.38, 0.42], [-0.46, 0.0]],
        ],
      },
      {
        name: 'Jalovec',
        elevationM: 2645,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.18,
        layer: 1,
        prominence: 0.70,
        width: 0.15,
        shape: 'spire',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#d0d7e0',
        featured: true,
        // "King of the Julian Alps" — unmistakable slender razor-sharp crystalline limestone spire
        profile: [
          [-1.0, 0.0], [-0.78, 0.22], [-0.54, 0.44], [-0.32, 0.68], [-0.16, 0.88],
          [0.0, 1.0], [0.14, 0.86], [0.30, 0.64], [0.54, 0.42], [0.78, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.06, 0.64], [-0.14, 0.32], [-0.20, 0.0]],
          [[0.30, 0.64], [0.22, 0.32], [0.16, 0.0]],
        ],
      },
      {
        name: 'Razor',
        elevationM: 2601,
        directionEs: 'N',
        directionEn: 'N',
        panX: 0.66,
        layer: 1,
        prominence: 0.58,
        width: 0.18,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Broad craggy limestone pyramid with twin shoulders
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.54, 0.58], [-0.32, 0.76], [-0.14, 0.88],
          [0.02, 1.0], [0.20, 0.86], [0.40, 0.70], [0.62, 0.46], [0.82, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [-0.06, 0.60], [-0.16, 0.28], [-0.24, 0.0]],
        ],
      },
      {
        name: 'Škrlatica',
        elevationM: 2740,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.80,
        layer: 2,
        prominence: 0.78,
        width: 0.21,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#c8d0da',
        featured: true,
        // Towering multi-faceted limestone fortress pyramid with deep dihedrals & snow chutes
        profile: [
          [-1.0, 0.0], [-0.80, 0.28], [-0.60, 0.58], [-0.38, 0.82], [-0.18, 0.92],
          [-0.02, 1.0], [0.16, 0.90], [0.34, 0.78], [0.54, 0.56], [0.76, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.02, 1.0], [-0.10, 0.64], [-0.20, 0.30], [-0.28, 0.0]],
          [[0.34, 0.78], [0.26, 0.44], [0.18, 0.0]],
          [[-0.38, 0.82], [-0.46, 0.46], [-0.54, 0.0]],
        ],
      },
    ],
  },

  // 9. ANETO — Maladeta granite spires, hanging Pyrenean glaciers & Posets
  aneto: {
    mountainId: 'aneto',
    vistaTitleEs: 'Glaciares de la Maladeta y cumbres pirenaicas',
    vistaTitleEn: 'Maladeta Glaciers & High Pyrenean Peaks',
    horizonFeature: 'glacier_basin',
    sunX: 0.76,
    sunY: 0.22,
    summitOutcrop: 'granite',
    ambientMotif: 'snow',
    surroundingPeaks: [
      {
        name: 'Pico Perdiguero',
        elevationM: 3222,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.12,
        layer: 0,
        prominence: 0.50,
        width: 0.20,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'patches',
        featured: false,
        // Broad dark-granite massif with twin humped summit ridge
        profile: [
          [-1.0, 0.0], [-0.78, 0.30], [-0.54, 0.62], [-0.30, 0.88], [-0.08, 0.84],
          [0.12, 1.0], [0.34, 0.88], [0.58, 0.60], [0.80, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.12, 1.0], [0.04, 0.58], [-0.06, 0.0]],
        ],
      },
      {
        name: 'Pico Posets',
        elevationM: 3375,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.48,
        layer: 0,
        prominence: 0.68,
        width: 0.21,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Second highest in the Pyrenees — proud stepped granite pyramid with flanking buttresses
        profile: [
          [-1.0, 0.0], [-0.80, 0.26], [-0.58, 0.52], [-0.36, 0.72], [-0.16, 0.90],
          [0.0, 1.0], [0.18, 0.88], [0.38, 0.74], [0.58, 0.52], [0.80, 0.26], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.08, 0.62], [-0.18, 0.28], [-0.26, 0.0]],
          [[0.38, 0.74], [0.30, 0.42], [0.22, 0.0]],
        ],
      },
      {
        name: 'Pico Tempestades',
        elevationM: 3290,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.82,
        layer: 1,
        prominence: 0.66,
        width: 0.16,
        shape: 'spire',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Razor-sharp jagged granite knife-edge spire/crest with dramatic gendarmes
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.54, 0.58], [-0.36, 0.74], [-0.22, 0.66],
          [-0.06, 0.94], [0.04, 1.0], [0.18, 0.82], [0.32, 0.72], [0.50, 0.50],
          [0.76, 0.24], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.04, 0.62], [-0.14, 0.28], [-0.22, 0.0]],
          [[-0.36, 0.74], [-0.42, 0.42], [-0.48, 0.0]],
        ],
      },
      {
        name: 'Pico de la Maladeta',
        elevationM: 3308,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.18,
        layer: 1,
        prominence: 0.70,
        width: 0.20,
        shape: 'twin',
        snowCap: true,
        snowStyle: 'glacier',
        landmarkDetail: 'glacier_tongue',
        featured: true,
        // Iconic double-shouldered granite massif cradling the Maladeta Glacier
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.62, 0.62], [-0.40, 0.88], [-0.22, 0.92],
          [-0.06, 0.78], [0.12, 0.94], [0.26, 1.0], [0.44, 0.82], [0.64, 0.54],
          [0.82, 0.26], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.26, 1.0], [0.18, 0.62], [0.08, 0.28], [0.0, 0.0]],
          [[-0.22, 0.92], [-0.30, 0.56], [-0.40, 0.0]],
        ],
      },
      {
        name: 'Pico Maldito',
        elevationM: 3350,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.60,
        layer: 2,
        prominence: 0.76,
        width: 0.18,
        shape: 'horn',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Sharp crooked granite horn rising above the Aneto glacier
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.52, 0.56], [-0.28, 0.82], [-0.06, 0.96],
          [0.08, 1.0], [0.22, 0.80], [0.40, 0.60], [0.62, 0.38], [0.82, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.08, 1.0], [0.0, 0.62], [-0.10, 0.30], [-0.20, 0.0]],
          [[-0.28, 0.82], [-0.36, 0.44], [-0.46, 0.0]],
        ],
      },
    ],
  },

  // 10. NARANJO DE BULNES (PICU URRIELLU) — Bleached pale karst limestone fangs of Picos de Europa
  naranjo: {
    mountainId: 'naranjo',
    vistaTitleEs: 'Macizo Central de Picos de Europa desde Picu Urriellu',
    vistaTitleEn: 'Central Massif of Picos de Europa from Urriellu',
    horizonFeature: 'cloud_sea',
    sunX: 0.26,
    sunY: 0.23,
    summitOutcrop: 'limestone',
    ambientMotif: 'bird',
    surroundingPeaks: [
      {
        name: 'Peña Santa de Castilla',
        elevationM: 2596,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.12,
        layer: 0,
        prominence: 0.52,
        width: 0.22,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#d2d6dc',
        featured: false,
        // Huge elongated sheer pale limestone wall with jagged horizontal crown
        profile: [
          [-1.0, 0.0], [-0.84, 0.38], [-0.70, 0.80], [-0.50, 0.94], [-0.28, 0.90],
          [-0.06, 1.0], [0.18, 0.96], [0.42, 0.90], [0.64, 0.78], [0.82, 0.38], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.06, 1.0], [0.02, 0.58], [0.12, 0.0]],
          [[0.42, 0.90], [0.48, 0.48], [0.56, 0.0]],
        ],
      },
      {
        name: 'Torre de la Párdida',
        elevationM: 2596,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.34,
        layer: 1,
        prominence: 0.62,
        width: 0.18,
        shape: 'pyramid',
        snowCap: false,
        snowStyle: 'none',
        rockTone: '#cbd0d8',
        featured: false,
        // Steep pyramidal limestone massif with crisp vertical strata
        profile: [
          [-1.0, 0.0], [-0.78, 0.30], [-0.52, 0.60], [-0.26, 0.86], [-0.04, 1.0],
          [0.18, 0.88], [0.40, 0.64], [0.64, 0.38], [0.84, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.04, 1.0], [0.06, 0.60], [0.16, 0.28], [0.24, 0.0]],
        ],
      },
      {
        name: 'Pico de los Cabrones',
        elevationM: 2552,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.49,
        layer: 1,
        prominence: 0.68,
        width: 0.14,
        shape: 'spire',
        snowStyle: 'none',
        rockTone: '#d4d8df',
        featured: true,
        // One of the sharpest needle-like limestone fangs in Picos de Europa
        profile: [
          [-1.0, 0.0], [-0.74, 0.24], [-0.48, 0.50], [-0.26, 0.78], [-0.10, 0.94],
          [0.0, 1.0], [0.12, 0.88], [0.26, 0.66], [0.48, 0.46], [0.74, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [0.06, 0.62], [0.14, 0.30], [0.20, 0.0]],
        ],
      },
      {
        name: 'Torre de Cerredo',
        elevationM: 2650,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.18,
        layer: 2,
        prominence: 0.80,
        width: 0.22,
        shape: 'horn',
        snowCap: true,
        snowStyle: 'couloirs',
        landmarkDetail: 'scree_fan',
        rockTone: '#d6dae0',
        featured: true,
        // Highest peak of Picos de Europa — towering pale-limestone double-shouldered monolith
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.60, 0.60], [-0.38, 0.82], [-0.20, 0.88],
          [-0.04, 0.96], [0.10, 1.0], [0.26, 0.84], [0.44, 0.66], [0.64, 0.42],
          [0.84, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.10, 1.0], [0.18, 0.64], [0.26, 0.30], [0.34, 0.0]],
          [[-0.20, 0.88], [-0.12, 0.50], [-0.04, 0.0]],
        ],
      },
      {
        name: 'Peña Vieja',
        elevationM: 2619,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.82,
        layer: 2,
        prominence: 0.74,
        width: 0.22,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'patches',
        rockTone: '#cfd4dc',
        featured: true,
        // Broad, proud pale-limestone pyramid with diagonal strata bands & snow patches
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.54, 0.58], [-0.30, 0.82], [-0.08, 0.96],
          [0.04, 1.0], [0.22, 0.86], [0.44, 0.64], [0.68, 0.36], [0.86, 0.18], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [0.14, 0.62], [0.24, 0.28], [0.34, 0.0]],
          [[-0.30, 0.82], [-0.22, 0.46], [-0.14, 0.0]],
        ],
      },
    ],
  },

  // 11. TRE CIME DI LAVAREDO — Rose-tinted vertical Dolomite towers, needles & campanili
  'tre-cime': {
    mountainId: 'tre-cime',
    vistaTitleEs: 'Torres dolomíticas encendidas desde Cima Grande',
    vistaTitleEn: 'Glowing Dolomite Towers from Cima Grande',
    horizonFeature: 'dolomite_towers',
    sunX: 0.78,
    sunY: 0.24,
    summitOutcrop: 'dolomite',
    ambientMotif: 'glint',
    surroundingPeaks: [
      {
        name: 'Monte Cristallo',
        elevationM: 3221,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.14,
        layer: 0,
        prominence: 0.60,
        width: 0.22,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#d9b5ae',
        featured: false,
        // Majestic multi-spired Dolomite massif with crenellated crest & hanging snowfields
        profile: [
          [-1.0, 0.0], [-0.82, 0.32], [-0.64, 0.68], [-0.46, 0.86], [-0.30, 0.74],
          [-0.12, 0.96], [0.04, 1.0], [0.20, 0.88], [0.36, 0.94], [0.54, 0.76],
          [0.74, 0.44], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.04, 0.60], [-0.12, 0.26], [-0.18, 0.0]],
          [[0.36, 0.94], [0.30, 0.54], [0.24, 0.0]],
        ],
      },
      {
        name: 'Cadini di Misurina',
        elevationM: 2839,
        directionEs: 'S',
        directionEn: 'S',
        panX: 0.42,
        layer: 0,
        prominence: 0.56,
        width: 0.18,
        shape: 'spire',
        snowStyle: 'none',
        landmarkDetail: 'towers',
        rockTone: '#d6afa7',
        featured: false,
        // Iconic gothic cathedral cluster of razor-sharp vertical Dolomite spires & needles
        profile: [
          [-1.0, 0.0], [-0.80, 0.34], [-0.64, 0.78], [-0.52, 0.54], [-0.38, 0.90],
          [-0.24, 0.62], [-0.08, 0.96], [0.04, 1.0], [0.16, 0.68], [0.30, 0.92],
          [0.44, 0.60], [0.58, 0.80], [0.76, 0.40], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.02, 0.58], [-0.08, 0.0]],
          [[-0.38, 0.90], [-0.42, 0.48], [-0.48, 0.0]],
          [[0.30, 0.92], [0.24, 0.48], [0.18, 0.0]],
        ],
      },
      {
        name: 'Croda dei Toni',
        elevationM: 3094,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.86,
        layer: 0,
        prominence: 0.58,
        width: 0.19,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        rockTone: '#d4b1a9',
        featured: false,
        // Blocky vertical Dolomite bastion wall with toothy crown
        profile: [
          [-1.0, 0.0], [-0.82, 0.38], [-0.66, 0.82], [-0.44, 0.94], [-0.20, 0.88],
          [0.04, 1.0], [0.28, 0.94], [0.52, 0.86], [0.68, 0.68], [0.84, 0.32], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.02, 0.58], [-0.10, 0.0]],
          [[0.52, 0.86], [0.46, 0.46], [0.40, 0.0]],
        ],
      },
      {
        name: 'Monte Paterno',
        elevationM: 2744,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.50,
        layer: 1,
        prominence: 0.70,
        width: 0.18,
        shape: 'horn',
        snowStyle: 'none',
        rockTone: '#dfb8ad',
        featured: true,
        // Sharp tilted Dolomite horn/fang directly opposite Tre Cime with vertical ribs
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.54, 0.58], [-0.30, 0.84], [-0.08, 0.94],
          [0.10, 1.0], [0.22, 0.80], [0.36, 0.66], [0.56, 0.46], [0.80, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.10, 1.0], [0.02, 0.64], [-0.08, 0.30], [-0.16, 0.0]],
          [[-0.30, 0.84], [-0.36, 0.46], [-0.44, 0.0]],
        ],
      },
      {
        name: 'Cima Ovest',
        elevationM: 2973,
        directionEs: 'O',
        directionEn: 'W',
        panX: 0.18,
        layer: 2,
        prominence: 0.86,
        width: 0.15,
        shape: 'wall',
        snowStyle: 'none',
        landmarkDetail: 'towers',
        rockTone: '#e6bfb2',
        featured: true,
        // Iconic sheer vertical Dolomite monolith tower with overhanging north roof & blocky summit
        profile: [
          [-1.0, 0.0], [-0.78, 0.28], [-0.58, 0.56], [-0.52, 0.86], [-0.36, 0.96],
          [-0.12, 1.0], [0.14, 0.95], [0.36, 0.90], [0.46, 0.68], [0.58, 0.44],
          [0.78, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.12, 1.0], [-0.16, 0.64], [-0.22, 0.30], [-0.26, 0.0]],
          [[0.36, 0.90], [0.30, 0.52], [0.24, 0.0]],
        ],
      },
      {
        name: 'Cima Piccola',
        elevationM: 2857,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.82,
        layer: 2,
        prominence: 0.84,
        width: 0.12,
        shape: 'spire',
        snowStyle: 'none',
        landmarkDetail: 'towers',
        rockTone: '#e8c3b5',
        featured: true,
        // Slender soaring gothic Dolomite flame/obelisk flanked by Punta Frida shoulder spire
        profile: [
          [-1.0, 0.0], [-0.76, 0.26], [-0.52, 0.48], [-0.36, 0.74], [-0.22, 0.64],
          [-0.12, 0.88], [0.0, 1.0], [0.14, 0.86], [0.24, 0.62], [0.40, 0.46],
          [0.70, 0.24], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.04, 0.64], [-0.10, 0.32], [-0.16, 0.0]],
        ],
      },
    ],
  },

  // 12. MONT BLANC — Glaciated giants, granite Aiguilles, Grandes Jorasses & distant Matterhorn
  'mont-blanc': {
    mountainId: 'mont-blanc',
    vistaTitleEs: 'Techo de los Alpes · Del Macizo al Cervino',
    vistaTitleEn: 'Roof of the Alps · From the Massif to the Matterhorn',
    horizonFeature: 'cloud_sea',
    sunX: 0.74,
    sunY: 0.21,
    summitOutcrop: 'snow_cornice',
    ambientMotif: 'snow',
    surroundingPeaks: [
      {
        name: 'Matterhorn',
        elevationM: 4478,
        directionEs: 'ENE',
        directionEn: 'ENE',
        panX: 0.82,
        layer: 0,
        prominence: 0.56,
        width: 0.14,
        shape: 'horn',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Unmistakable crooked bent pyramidal horn even from afar
        profile: [
          [-1.0, 0.0], [-0.74, 0.26], [-0.48, 0.52], [-0.26, 0.78], [-0.06, 0.94],
          [0.10, 1.0], [0.22, 0.76], [0.38, 0.52], [0.62, 0.30], [0.84, 0.14], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.10, 1.0], [0.02, 0.62], [-0.08, 0.30], [-0.16, 0.0]],
        ],
      },
      {
        name: 'Monte Rosa',
        elevationM: 4634,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.62,
        layer: 0,
        prominence: 0.58,
        width: 0.24,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'glacier',
        featured: false,
        // Vast glacier-draped multi-peaked alpine massif (Nordend, Dufourspitze, Zumsteinspitze)
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.62, 0.62], [-0.40, 0.88], [-0.20, 0.84],
          [0.0, 1.0], [0.20, 0.92], [0.42, 0.86], [0.64, 0.60], [0.84, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.08, 0.60], [-0.18, 0.0]],
          [[0.42, 0.86], [0.34, 0.48], [0.26, 0.0]],
        ],
      },
      {
        name: 'Aiguille Verte',
        elevationM: 4122,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.36,
        layer: 0,
        prominence: 0.54,
        width: 0.16,
        shape: 'spire',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Steep granite-and-ice pyramidal spire with flanking Dru shoulder
        profile: [
          [-1.0, 0.0], [-0.78, 0.26], [-0.54, 0.56], [-0.36, 0.74], [-0.22, 0.66],
          [-0.08, 0.90], [0.04, 1.0], [0.18, 0.84], [0.38, 0.58], [0.66, 0.32], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.04, 0.62], [-0.14, 0.0]],
        ],
      },
      {
        name: 'Aiguille du Midi',
        elevationM: 3842,
        directionEs: 'N',
        directionEn: 'N',
        panX: 0.16,
        layer: 1,
        prominence: 0.64,
        width: 0.13,
        shape: 'spire',
        snowCap: true,
        snowStyle: 'couloirs',
        landmarkDetail: 'towers',
        featured: false,
        // Razor-sharp vertical Chamonix granite needle rising above snow slopes
        profile: [
          [-1.0, 0.0], [-0.78, 0.26], [-0.54, 0.48], [-0.30, 0.68], [-0.14, 0.92],
          [0.0, 1.0], [0.14, 0.90], [0.28, 0.66], [0.52, 0.44], [0.78, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.06, 0.62], [-0.14, 0.28], [-0.20, 0.0]],
        ],
      },
      {
        name: 'Grandes Jorasses',
        elevationM: 4208,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.50,
        layer: 1,
        prominence: 0.72,
        width: 0.24,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Monumental sawtooth granite wall with Pointe Walker, Whymper, Croz & hanging icefields
        profile: [
          [-1.0, 0.0], [-0.84, 0.36], [-0.68, 0.76], [-0.50, 0.92], [-0.36, 0.80],
          [-0.20, 0.96], [-0.06, 0.86], [0.10, 1.0], [0.26, 0.88], [0.42, 0.94],
          [0.58, 0.76], [0.78, 0.40], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.10, 1.0], [0.02, 0.62], [-0.08, 0.28], [-0.16, 0.0]],
          [[-0.50, 0.92], [-0.56, 0.52], [-0.64, 0.0]],
          [[0.42, 0.94], [0.36, 0.54], [0.28, 0.0]],
        ],
      },
      {
        name: 'Mont Maudit',
        elevationM: 4465,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.20,
        layer: 2,
        prominence: 0.78,
        width: 0.24,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'glacier',
        landmarkDetail: 'glacier_tongue',
        featured: true,
        // Heavily glaciated snow-and-ice dome with hanging serac walls
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.60, 0.62], [-0.36, 0.86], [-0.14, 0.96],
          [0.06, 1.0], [0.28, 0.92], [0.50, 0.72], [0.72, 0.42], [0.88, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.06, 1.0], [-0.04, 0.64], [-0.16, 0.30], [-0.26, 0.0]],
          [[0.28, 0.92], [0.20, 0.54], [0.12, 0.0]],
        ],
      },
    ],
  },

  // 13. MATTERHORN — Ring of Pennine 4,000ers: Weisshorn, Monte Rosa, Liskamm, Dent Blanche, Breithorn
  matterhorn: {
    mountainId: 'matterhorn',
    vistaTitleEs: 'Corona de cuatromiles peninos desde el Cervino',
    vistaTitleEn: 'Ring of Pennine 4,000ers from the Matterhorn',
    horizonFeature: 'glacier_basin',
    sunX: 0.26,
    sunY: 0.22,
    summitOutcrop: 'snow_cornice',
    ambientMotif: 'snow',
    surroundingPeaks: [
      {
        name: 'Weisshorn',
        elevationM: 4506,
        directionEs: 'N',
        directionEn: 'N',
        panX: 0.18,
        layer: 0,
        prominence: 0.64,
        width: 0.19,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'glacier',
        featured: true,
        // Celebrated as the most perfect sculpted 3-ridged snow-and-rock pyramid in the Alps
        profile: [
          [-1.0, 0.0], [-0.76, 0.24], [-0.52, 0.50], [-0.28, 0.76], [-0.10, 0.94],
          [0.0, 1.0], [0.12, 0.92], [0.30, 0.72], [0.54, 0.46], [0.78, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [0.06, 0.62], [0.14, 0.30], [0.22, 0.0]],
          [[-0.28, 0.76], [-0.20, 0.42], [-0.14, 0.0]],
        ],
      },
      {
        name: 'Dom',
        elevationM: 4545,
        directionEs: 'NE',
        directionEn: 'NE',
        panX: 0.48,
        layer: 0,
        prominence: 0.60,
        width: 0.20,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'glacier',
        featured: false,
        // Broad glaciated Mischabel massif with high snow dome & flanking Täschhorn shoulder
        profile: [
          [-1.0, 0.0], [-0.80, 0.30], [-0.56, 0.62], [-0.32, 0.86], [-0.12, 0.96],
          [0.08, 1.0], [0.28, 0.88], [0.46, 0.78], [0.66, 0.54], [0.84, 0.26], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.08, 1.0], [0.16, 0.60], [0.26, 0.0]],
        ],
      },
      {
        name: 'Monte Rosa',
        elevationM: 4634,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.80,
        layer: 1,
        prominence: 0.72,
        width: 0.26,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'glacier',
        landmarkDetail: 'glacier_tongue',
        featured: true,
        // Immense glacier-draped multi-summit alpine wall (Nordend, Dufourspitze, Zumsteinspitze, Signalkuppe)
        profile: [
          [-1.0, 0.0], [-0.84, 0.32], [-0.66, 0.66], [-0.46, 0.90], [-0.28, 0.84],
          [-0.08, 1.0], [0.12, 0.92], [0.32, 0.94], [0.52, 0.84], [0.70, 0.58],
          [0.86, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.08, 1.0], [0.02, 0.62], [0.12, 0.28], [0.20, 0.0]],
          [[0.32, 0.94], [0.40, 0.56], [0.50, 0.0]],
          [[-0.46, 0.90], [-0.38, 0.52], [-0.30, 0.0]],
        ],
      },
      {
        name: 'Liskamm',
        elevationM: 4527,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.60,
        layer: 1,
        prominence: 0.64,
        width: 0.22,
        shape: 'ridge',
        snowCap: true,
        snowStyle: 'glacier',
        featured: false,
        // Famous "Maneater" knife-edge corniced snow crest with East & West high points
        profile: [
          [-1.0, 0.0], [-0.80, 0.30], [-0.58, 0.64], [-0.36, 0.92], [-0.14, 0.94],
          [0.08, 0.90], [0.30, 1.0], [0.52, 0.80], [0.74, 0.46], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.30, 1.0], [0.38, 0.60], [0.48, 0.24], [0.56, 0.0]],
          [[-0.36, 0.92], [-0.26, 0.52], [-0.16, 0.0]],
        ],
      },
      {
        name: 'Dent Blanche',
        elevationM: 4357,
        directionEs: 'NO',
        directionEn: 'NW',
        panX: 0.49,
        layer: 2,
        prominence: 0.78,
        width: 0.17,
        shape: 'horn',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Steep four-ridged dark-rock-and-snow pyramid/horn with dramatic curved arêtes
        profile: [
          [-1.0, 0.0], [-0.78, 0.26], [-0.52, 0.54], [-0.26, 0.80], [-0.08, 0.96],
          [0.06, 1.0], [0.22, 0.80], [0.42, 0.56], [0.66, 0.32], [0.86, 0.14], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.06, 1.0], [0.14, 0.62], [0.22, 0.28], [0.30, 0.0]],
          [[-0.26, 0.80], [-0.18, 0.46], [-0.10, 0.0]],
        ],
      },
      {
        name: 'Breithorn',
        elevationM: 4164,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.86,
        layer: 2,
        prominence: 0.56,
        width: 0.20,
        shape: 'dome',
        snowCap: true,
        snowStyle: 'glacier',
        featured: false,
        // Broad unmistakable heavily glaciated snow plateau ridge with rounded snowy crown
        profile: [
          [-1.0, 0.0], [-0.82, 0.36], [-0.60, 0.74], [-0.36, 0.94], [-0.10, 0.98],
          [0.16, 1.0], [0.40, 0.92], [0.64, 0.68], [0.84, 0.34], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.16, 1.0], [0.26, 0.60], [0.38, 0.0]],
        ],
      },
    ],
  },

  // 14. EIGER — Bernese Oberland giants: Mönch, Jungfrau (+ Silberhorn), Wetterhorn, Schreckhorn, Finsteraarhorn
  eiger: {
    mountainId: 'eiger',
    vistaTitleEs: 'Mönch, Jungfrau y los gigantes del Oberland Bernés',
    vistaTitleEn: 'Mönch, Jungfrau & Bernese Oberland Giants',
    horizonFeature: 'glacier_basin',
    sunX: 0.78,
    sunY: 0.22,
    summitOutcrop: 'snow_cornice',
    ambientMotif: 'snow',
    surroundingPeaks: [
      {
        name: 'Finsteraarhorn',
        elevationM: 4274,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.50,
        layer: 0,
        prominence: 0.66,
        width: 0.18,
        shape: 'horn',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: true,
        // Highest peak of the Bernese Alps — dramatic shark-fin asymmetric horn
        profile: [
          [-1.0, 0.0], [-0.78, 0.24], [-0.54, 0.50], [-0.28, 0.78], [-0.06, 0.95],
          [0.10, 1.0], [0.24, 0.78], [0.42, 0.54], [0.66, 0.32], [0.86, 0.14], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.10, 1.0], [0.02, 0.62], [-0.08, 0.28], [-0.16, 0.0]],
        ],
      },
      {
        name: 'Schreckhorn',
        elevationM: 4078,
        directionEs: 'SE',
        directionEn: 'SE',
        panX: 0.68,
        layer: 0,
        prominence: 0.58,
        width: 0.17,
        shape: 'spire',
        snowCap: true,
        snowStyle: 'couloirs',
        featured: false,
        // Dark, rugged, fiercely jagged pyramidal granite spire with steep rock buttresses
        profile: [
          [-1.0, 0.0], [-0.78, 0.26], [-0.52, 0.56], [-0.30, 0.76], [-0.14, 0.92],
          [0.0, 1.0], [0.16, 0.84], [0.34, 0.68], [0.56, 0.44], [0.80, 0.20], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.0, 1.0], [-0.08, 0.60], [-0.18, 0.0]],
        ],
      },
      {
        name: 'Wetterhorn',
        elevationM: 3692,
        directionEs: 'E',
        directionEn: 'E',
        panX: 0.88,
        layer: 1,
        prominence: 0.62,
        width: 0.20,
        shape: 'wall',
        snowCap: true,
        snowStyle: 'cap',
        featured: false,
        // Unmistakable sheer vertical anvil-like prow rising abruptly above Grindelwald
        profile: [
          [-1.0, 0.0], [-0.82, 0.34], [-0.64, 0.76], [-0.44, 0.92], [-0.20, 0.88],
          [0.04, 1.0], [0.24, 0.94], [0.46, 0.84], [0.64, 0.60], [0.82, 0.28], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.04, 1.0], [-0.04, 0.60], [-0.14, 0.26], [-0.22, 0.0]],
          [[-0.44, 0.92], [-0.50, 0.50], [-0.58, 0.0]],
        ],
      },
      {
        name: 'Jungfrau',
        elevationM: 4158,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.80,
        layer: 1,
        prominence: 0.74,
        width: 0.24,
        shape: 'twin',
        snowCap: true,
        snowStyle: 'glacier',
        landmarkDetail: 'glacier_tongue',
        featured: true,
        // Iconic Jungfrau summit (L) paired with the gleaming rounded snow-cone of Silberhorn (R)
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.60, 0.64], [-0.36, 0.92], [-0.20, 1.0],
          [-0.02, 0.84], [0.14, 0.74], [0.30, 0.86], [0.44, 0.82], [0.62, 0.56],
          [0.82, 0.26], [1.0, 0.0],
        ],
        ridgeLines: [
          [[-0.20, 1.0], [-0.28, 0.62], [-0.38, 0.28], [-0.46, 0.0]],
          [[0.30, 0.86], [0.22, 0.50], [0.12, 0.0]],
        ],
      },
      {
        name: 'Mönch',
        elevationM: 4107,
        directionEs: 'SO',
        directionEn: 'SW',
        panX: 0.20,
        layer: 2,
        prominence: 0.82,
        width: 0.26,
        shape: 'pyramid',
        snowCap: true,
        snowStyle: 'glacier',
        landmarkDetail: 'glacier_tongue',
        featured: true,
        // Massive steep-sided snow-and-ice armored pyramid/wall directly adjacent to Eiger
        profile: [
          [-1.0, 0.0], [-0.82, 0.30], [-0.60, 0.62], [-0.38, 0.86], [-0.16, 0.96],
          [0.02, 1.0], [0.22, 0.92], [0.44, 0.74], [0.66, 0.48], [0.84, 0.22], [1.0, 0.0],
        ],
        ridgeLines: [
          [[0.02, 1.0], [-0.08, 0.64], [-0.20, 0.30], [-0.30, 0.0]],
          [[0.22, 0.92], [0.14, 0.54], [0.06, 0.0]],
          [[-0.38, 0.86], [-0.46, 0.48], [-0.56, 0.0]],
        ],
      },
    ],
  },
};

export function getSummitPanorama(mountainId: string): SummitPanoramaSpec {
  return SUMMIT_PANORAMAS[mountainId] ?? SUMMIT_PANORAMAS.teide;
}
