import type { Hold } from './game';

export type SignatureMechanicId =
  | 'volcanic_thermal'
  | 'sun_glare_melt'
  | 'glacier_bridge'
  | 'limestone_overhang'
  | 'conglomerate_bolas'
  | 'twin_saddle_wind'
  | 'granite_fog_clear'
  | 'altitude_thin_air'
  | 'arete_switchback'
  | 'north_face_rockfall'
  | 'dolomite_chimney'
  | 'via_ferrata_iron'
  | 'scottish_squall'
  | 'lava_tremor';

export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export interface MountainPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunOrMoon: string;
  distantRange: string;
  midSilhouette: string;
  rockBase: string;
  rockShadow: string;
  rockHighlight: string;
  accent: string;
  snowOrDust: string;
  fogTint: string;
}

export interface AltitudeSection {
  id: string;
  name: string;             // Real landmark/section name (es-ES)
  nameEn: string;
  startY: number;           // World Y start
  endY: number;             // World Y end
  elevationStartM: number;  // Real meters
  elevationEndM: number;    // Real meters
  skyShift: string;         // Subtle color tint for section atmosphere
  ambientNote: string;      // Cultural/geological note shown on postcard/details
  windBase: number;         // Base wind force (-1..1 scale)
  hazardIntensity: number;  // 0..1 intensity of local hazard in this section
}

export interface MountainLandmark {
  name: string;
  y: number;
  side: 'left' | 'right' | 'center';
  kind:
    | 'cable_car'
    | 'volcano_cone'
    | 'shelter'
    | 'cross'
    | 'monastery'
    | 'twin_peak'
    | 'glacier'
    | 'spire'
    | 'refuge'
    | 'tower'
    | 'ruins'
    | 'crater'
    | 'ridge_hut'
    | 'bridge';
}

export interface MountainFauna {
  id: string;
  name: string;
  nameEn: string;
  species: string;          // Real scientific/local species name
  yRange: [number, number];
  iconKind: 'bird' | 'ibex' | 'marmot' | 'chamois' | 'lizard' | 'eagle' | 'raven' | 'deer' | 'fox' | 'ptarmigan';
  fact: string;             // Respectful real ecological fact
}

export interface MountainCollectible {
  id: string;
  name: string;
  nameEn: string;
  category: 'fauna' | 'gear' | 'flag' | 'relic';
  holdId: string;           // Attached to a specific hold (often on the risky branch!)
  description: string;
  rewardCoins: number;
}

export interface SummitReward {
  postcardId: string;
  postcardTitle: string;
  postcardQuote: string;
  flagId: string;
  flagName: string;
  flagColors: [string, string, string];
  coins: number;
  unlockGearId?: string;
  unlockOutfitId?: string;
}

export type FissureStyle = 'chasm' | 'overhang_roof' | 'ice_crevasse' | 'lava_rift';

export interface WallFissure {
  id: string;
  y: number;           // Vertical center in world units
  height: number;      // Thickness of the blocking fissure band (typically 28..44)
  xMin: number;        // Left bound (0..WORLD_WIDTH)
  xMax: number;        // Right bound (0..WORLD_WIDTH)
  side: 'left' | 'right' | 'center'; // Which part of the wall it seals off
  style: FissureStyle;
  label?: string;      // Optional brief crux landmark name (e.g. "Techo de la Cara Oeste")
}

export interface MountainDefinition {
  id: string;
  order: number;            // 1..14 progression order by difficulty curve
  name: string;
  localName?: string;       // e.g. Picu Urriellu, Cervino, Pollegó
  country: string;
  region: string;
  range: string;            // Mountain range
  summitElevationM: number; // Exact real summit elevation in meters
  baseElevationM: number;   // Real trailhead / climbing start elevation in meters
  coordinates: string;      // Real geographic coordinates
  protectedArea: string;    // Real National/Natural Park or UNESCO site
  culturalNote: string;     // Respectful local culture & conservation note
  difficulty: DifficultyTier;
  difficultyLabel: string;
  estimatedTimeSec: number; // Target 1-3 minute session (60..180s)
  summitY: number;          // World Y of summit hold
  palette: MountainPalette;
  silhouetteProfile: number[]; // Normalized 0..1 ridge heights across 16 points for recognizable silhouette
  signatureMechanic: SignatureMechanicId;
  signatureTitle: string;
  signatureVisualCue: string;
  uniqueHazardName: string;
  ambientAudioProfile: 'volcanic' | 'alpine_wind' | 'mediterranean' | 'atlantic_storm' | 'dolomite_echo' | 'high_glacier';
  sections: AltitudeSection[]; // 3-5 altitude sections
  landmarks: MountainLandmark[];
  fauna: MountainFauna[];
  collectibles: MountainCollectible[];
  holds: Hold[];
  fissures?: WallFissure[];
  summitReward: SummitReward;
}
