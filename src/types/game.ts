export type HoldType = 'solid' | 'loose' | 'ice' | 'ledge' | 'crack';

export type RouteBranch = 'main' | 'safe' | 'risky';

export type HoldSpecial =
  | 'none'
  | 'thermal_vent'     // Teide: updraft below/around hold
  | 'sun_frost'        // Mulhacén: alternates dry/slick with sun cycle
  | 'cornice'          // Aneto: narrow exposed crest hold
  | 'overhang'         // Naranjo: overhanging limestone (dyno bonus)
  | 'bolo'             // Montserrat: bulbous conglomerate crown
  | 'wind_gate'        // Pedraforca: saddle crosswind corridor
  | 'mist_veiled'      // Peñalara: hidden in fog until close or pulsed
  | 'oxygen_pocket'    // Mont Blanc: sheltered breath recovery pocket
  | 'ridge_switch'     // Matterhorn: switches face exposure
  | 'chute_lane'       // Eiger: sits inside a rockfall chute lane
  | 'chimney_wall'     // Tre Cime: enables wall-kick rebound
  | 'iron_peg'         // Triglav: via ferrata peg (+launch snap)
  | 'wet_rock'         // Ben Nevis: turns slick during squalls
  | 'volcanic_crust';  // Etna: trembles during seismic waves

export interface Hold {
  id: string;
  x: number;           // 48..372 in logical 420-wide portrait space
  y: number;           // 0..summitY (increases upward)
  type: HoldType;
  radius: number;      // visual & base hitbox size (typically 18..34)
  branch: RouteBranch;
  special?: HoldSpecial;
  crumbleTime?: number; // seconds before loose hold breaks (default 1.65s)
  landmarkTag?: string; // optional landmark label shown briefly when passed
  collectibleId?: string; // optional hidden collectible perched on/near hold
}

export interface HoldRuntimeState {
  crumbleProgress: number; // 0..1 for loose holds
  broken: boolean;
  respawnTimer: number;
  clipped: boolean;        // for crack checkpoints
  visited: boolean;
  wetness: number;         // 0..1 (Ben Nevis / Mulhacén)
  highlightPulse: number;
  collectibleTaken: boolean;
}

export type GrabQuality = 'perfect' | 'good' | 'nearmiss' | 'miss';

export type ClimberState =
  | 'hanging'
  | 'aiming'
  | 'airborne'
  | 'falling'
  | 'rope_catch'
  | 'summit';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Climber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: ClimberState;
  currentHoldId: string | null;
  lastCheckpointHoldId: string | null;
  stamina: number;        // 0..100
  maxStamina: number;     // 100
  facing: -1 | 1;
  combo: number;          // consecutive perfect or fast dyno grabs
  perfectGrabs: number;
  nearMisses: number;
  falls: number;
  jumps: number;
  timeSinceLastGrab: number;
  grabBufferTimer: number; // tap input buffer for crisp grabbing
  whiffCooldown: number;
  rotation: number;        // radians (for tumble/jump arc)
  angularVel: number;
  reachTarget: Vec2 | null;
  wallKickAvailable: boolean;
  lastGrabQuality: GrabQuality | null;
  lastGrabPopupTimer: number;
  lastGrabPopupText: string;
  hangTimeOnHold: number;
  rescueUsedThisRun: boolean;
  airTime: number;
}

export interface DragAimState {
  active: boolean;
  pointerId: number | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  launchVx: number;
  launchVy: number;
  power: number; // 0..1
  valid: boolean;
}

export interface HazardEvent {
  id: string;
  kind: 'rockfall' | 'gust' | 'squall' | 'tremor' | 'thermal' | 'fog' | 'glare' | 'thin_air';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: 'warning' | 'active' | 'fading';
  timer: number;
  duration: number;
}

export interface GhostFrame {
  t: number;  // elapsed seconds
  x: number;
  y: number;
  state: 'h' | 'a' | 'f' | 's'; // hanging, airborne, falling, summit
}

export interface GhostRun {
  id: string;
  playerName: string;
  mountainId: string;
  dateIso: string;
  timeSec: number;
  outfitColor: string;
  frames: GhostFrame[];
  isFriend?: boolean;
}

export interface FallReport {
  mountainId: string;
  mountainName: string;
  altitudeM: number;
  summitElevationM: number;
  progressPct: number;
  sectionName: string;
  cause: 'stamina' | 'loose' | 'missed_grab' | 'hazard' | 'ice_slip';
  timeSec: number;
  jumps: number;
  perfectGrabs: number;
  nearMisses: number;
  canCheckpointRespawn: boolean;
  canRewardedRescue: boolean;
  x: number;
  y: number;
}

export interface SummitReport {
  mountainId: string;
  mountainName: string;
  summitElevationM: number;
  timeSec: number;
  isNewRecord: boolean;
  previousBestSec: number | null;
  falls: number;
  jumps: number;
  perfectGrabs: number;
  nearMisses: number;
  collectiblesFound: string[];
  faunaSpotted: string[];
  coinsEarned: number;
  leaguePointsEarned: number;
  seasonXpEarned: number;
  isDaily: boolean;
  dateIso: string;
  ghostCode: string;
}
