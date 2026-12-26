import type { MountainDefinition } from '../types/mountain';
import type { SaveData } from '../types/retention';
import type { Lang } from '../i18n/strings';
import { clamp } from './physics';

export type CinematicKind = 'mountain_intro' | 'first_summit';

export type ParkAnimationMotif =
  | 'serrated_monastery'   // Montserrat
  | 'guadarrama_mist'      // Peñalara
  | 'highland_squall'      // Ben Nevis
  | 'teide_cloudsea'       // Teide
  | 'sierra_solana'        // Mulhacén
  | 'twin_fork_wind'       // Pedraforca
  | 'etna_embers'          // Etna
  | 'triglav_tower'        // Triglav
  | 'pyrenean_glacier'     // Aneto
  | 'urriellu_alpenglow'   // Naranjo de Bulnes
  | 'dolomite_enrosadira'  // Tre Cime di Lavaredo
  | 'stratospheric_ice'    // Mont Blanc
  | 'hornli_split'         // Matterhorn
  | 'nordwand_drama';      // Eiger

interface CuratedParkTheme {
  motif: ParkAnimationMotif;
  introTagEs: string;
  introTagEn: string;
  summitTagEs: string;
  summitTagEn: string;
  secondaryGlow: string;
  cameraSweepY: number;
}

const CURATED_PARK_THEMES: Record<string, CuratedParkTheme> = {
  montserrat: {
    motif: 'serrated_monastery',
    introTagEs: 'Agujas de conglomerado sobre la abadía',
    introTagEn: 'Serrated conglomerate spires above the abbey',
    summitTagEs: 'Sant Jeroni coronado · Horizonte catalán',
    summitTagEn: 'Sant Jeroni summited · Catalan horizon',
    secondaryGlow: '#f2cfa0',
    cameraSweepY: 380,
  },
  penalara: {
    motif: 'guadarrama_mist',
    introTagEs: 'Circos de granito entre niebla serrana',
    introTagEn: 'Granite cirques emerging through mountain mist',
    summitTagEs: 'Techo de Guadarrama · Lagunas a tus pies',
    summitTagEn: 'Roof of Guadarrama · Glacial lagoons below',
    secondaryGlow: '#c6bcd6',
    cameraSweepY: 390,
  },
  'ben-nevis': {
    motif: 'highland_squall',
    introTagEs: 'Turbonadas atlánticas y luz en las Highlands',
    introTagEn: 'Atlantic squalls breaking over the Highlands',
    summitTagEs: 'Ruinas del Observatorio · Cima británica',
    summitTagEn: 'Observatory Ruins · Summit of Britain',
    secondaryGlow: '#e6c66b',
    cameraSweepY: 400,
  },
  teide: {
    motif: 'teide_cloudsea',
    introTagEs: 'Mar de nubes y térmicas sobre Echeyde',
    introTagEn: 'Sea of clouds and volcanic thermals over Echeyde',
    summitTagEs: 'Pilón de Azúcar · Techo de España',
    summitTagEn: 'Pilón de Azúcar · Roof of Spain',
    secondaryGlow: '#f5b700',
    cameraSweepY: 430,
  },
  mulhacen: {
    motif: 'sierra_solana',
    introTagEs: 'Solana andaluza y lajas de micaesquisto',
    introTagEn: 'Andalusian sun glare and alpine mica-schist',
    summitTagEs: 'Techo ibérico · Del glaciar al Mediterráneo',
    summitTagEn: 'Iberian rooftop · From snowfields to the sea',
    secondaryGlow: '#f2c879',
    cameraSweepY: 420,
  },
  pedraforca: {
    motif: 'twin_fork_wind',
    introTagEs: 'Los dos pollegons y el viento de l’Enforcadura',
    introTagEn: 'Twin limestone prongs and L’Enforcadura wind',
    summitTagEs: 'Pollegó Superior · Silueta eterna del Berguedà',
    summitTagEn: 'Pollegó Superior · Icon of Cadí-Moixeró',
    secondaryGlow: '#d98a36',
    cameraSweepY: 430,
  },
  etna: {
    motif: 'etna_embers',
    introTagEs: 'Basalto vivo y brasas de Mungibeddu',
    introTagEn: 'Living basalt and embers of Mungibeddu',
    summitTagEs: 'Borde del Cráter · Volcán activo de Europa',
    summitTagEn: 'Crater Rim · Europe’s living volcano',
    secondaryGlow: '#ff5e2b',
    cameraSweepY: 435,
  },
  triglav: {
    motif: 'triglav_tower',
    introTagEs: 'Tres cabezas de caliza rumbo a la Torre Aljaž',
    introTagEn: 'Three karst peaks toward the Aljaž Tower',
    summitTagEs: 'Aljažev stolp · Corazón de los Alpes Julianos',
    summitTagEn: 'Aljažev stolp · Heart of the Julian Alps',
    secondaryGlow: '#7ee0d8',
    cameraSweepY: 435,
  },
  aneto: {
    motif: 'pyrenean_glacier',
    introTagEs: 'Hielo azul glaciar hacia el Paso de Mahoma',
    introTagEn: 'Blue glacier ice toward Paso de Mahoma',
    summitTagEs: 'Techo de los Pirineos · 3.404 metros',
    summitTagEn: 'Roof of the Pyrenees · 3,404 meters',
    secondaryGlow: '#5ce1e6',
    cameraSweepY: 440,
  },
  naranjo: {
    motif: 'urriellu_alpenglow',
    introTagEs: 'Caliza naranja y leyenda de El Cainejo',
    introTagEn: 'Sunset-lit orange limestone of Picu Urriellu',
    summitTagEs: 'Picu Urriellu · Monolito de Picos de Europa',
    summitTagEn: 'Picu Urriellu · Monolith of Picos de Europa',
    secondaryGlow: '#ffb764',
    cameraSweepY: 445,
  },
  'tre-cime': {
    motif: 'dolomite_enrosadira',
    introTagEs: 'Enrosadira sobre las tres torres dolomíticas',
    introTagEn: 'Rose Enrosadira glowing on the Three Peaks',
    summitTagEs: 'Cima Grande · Catedral vertical de Dolomitas',
    summitTagEn: 'Cima Grande · Vertical cathedral of the Dolomites',
    secondaryGlow: '#f2a663',
    cameraSweepY: 450,
  },
  'mont-blanc': {
    motif: 'stratospheric_ice',
    introTagEs: 'Cielo cobalto y aire fino en la Arête des Bosses',
    introTagEn: 'Stratospheric cobalt and thin air on Bosses Ridge',
    summitTagEs: 'Techo de Europa Occidental · 4.808 metros',
    summitTagEn: 'Roof of Western Europe · 4,808 meters',
    secondaryGlow: '#7dd3fc',
    cameraSweepY: 465,
  },
  matterhorn: {
    motif: 'hornli_split',
    introTagEs: 'Luz y sombra en la pirámide de la Arista Hörnli',
    introTagEn: 'Sun and shadow split across the Hörnli Ridge',
    summitTagEs: 'Techo del Cervino · Pirámide mítica alpina',
    summitTagEn: 'Matterhorn Roof · Iconic alpine pyramid',
    secondaryGlow: '#ffd275',
    cameraSweepY: 470,
  },
  eiger: {
    motif: 'nordwand_drama',
    introTagEs: 'La Pared Norte, Stollenloch y la Araña Blanca',
    introTagEn: 'The North Face, Stollenloch and the White Spider',
    summitTagEs: 'Nordwand superada · Arista Mittellegi',
    summitTagEn: 'Nordwand conquered · Mittellegi Ridge',
    secondaryGlow: '#f2c15a',
    cameraSweepY: 480,
  },
};

export function getCuratedParkMotif(mountainId: string): ParkAnimationMotif {
  return CURATED_PARK_THEMES[mountainId]?.motif ?? 'serrated_monastery';
}

export interface ActiveCinematicRenderState {
  kind: CinematicKind;
  mountainId: string;
  motif: ParkAnimationMotif;
  progress: number;          // 0..1 normalized
  elapsedSec: number;
  durationSec: number;
  parkName: string;
  title: string;
  subtitle: string;
  kicker: string;
  skipHint: string;
  elevationM: number;
  accentColor: string;
  secondaryGlow: string;
  skyTop: string;
  flagColors: [string, string, string];
  silhouetteProfile: number[];
  anchorX: number;
  anchorY: number;
}

interface InternalCinematic extends ActiveCinematicRenderState {
  cameraOffsetStartY: number;
  cameraOffsetEndY: number;
  onComplete?: () => void;
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function formatCuratedParkBadge(protectedArea: string): string {
  const hasUnesco = /UNESCO/i.test(protectedArea);
  const withoutParens = protectedArea.replace(/\s*\([^)]*\)/g, '').trim();
  const base = withoutParens.split('·')[0].trim();
  const label = hasUnesco && !/UNESCO/i.test(base) ? `${base} · UNESCO` : base;
  return label.length <= 42 ? label : `${label.slice(0, 41)}…`;
}

/**
 * Controlador ligero de micro-animaciones personalizadas por parque natural / montaña
 * que solo se ejecutan la primera vez que el jugador explora o corona cada cumbre.
 */
export class CinematicController {
  private active: InternalCinematic | null = null;

  public isActive(): boolean {
    return this.active !== null;
  }

  public getActiveKind(): CinematicKind | null {
    return this.active?.kind ?? null;
  }

  /**
   * Dispara la micro-introducción personalizada del parque SOLO la primera vez
   * que se explora esta montaña. Devuelve false en visitas posteriores.
   */
  public triggerMountainIntroIfFirst(
    mountain: MountainDefinition,
    save: SaveData,
    lang: Lang,
    onComplete?: () => void
  ): boolean {
    if (save.seenMountainIntros.includes(mountain.id)) {
      return false;
    }

    save.seenMountainIntros.push(mountain.id);

    const reduced = prefersReducedMotion();
    const startHold = mountain.holds[0];
    const theme = CURATED_PARK_THEMES[mountain.id] ?? {
      motif: 'serrated_monastery' as ParkAnimationMotif,
      introTagEs: mountain.signatureTitle,
      introTagEn: mountain.signatureTitle,
      summitTagEs: mountain.region,
      summitTagEn: mountain.region,
      secondaryGlow: mountain.palette.accent,
      cameraSweepY: 400,
    };

    this.active = {
      kind: 'mountain_intro',
      mountainId: mountain.id,
      motif: theme.motif,
      progress: 0,
      elapsedSec: 0,
      durationSec: reduced ? 0.6 : 2.35,
      cameraOffsetStartY: reduced ? 40 : theme.cameraSweepY,
      cameraOffsetEndY: 0,
      parkName: formatCuratedParkBadge(mountain.protectedArea),
      title: mountain.name,
      subtitle: lang === 'es' ? theme.introTagEs : theme.introTagEn,
      kicker: lang === 'es' ? 'PRIMERA EXPLORACIÓN' : 'FIRST EXPLORATION',
      skipHint: lang === 'es' ? 'Toca para comenzar' : 'Tap to begin',
      elevationM: mountain.summitElevationM,
      accentColor: mountain.palette.accent,
      secondaryGlow: theme.secondaryGlow,
      skyTop: mountain.palette.skyTop,
      flagColors: mountain.summitReward.flagColors,
      silhouetteProfile: mountain.silhouetteProfile,
      anchorX: startHold?.x ?? 210,
      anchorY: startHold?.y ?? 40,
      onComplete,
    };
    return true;
  }

  /**
   * Dispara la celebración en cumbre personalizada del parque SOLO la primera vez
   * que se corona esta montaña. En ascensiones posteriores pasa directo a la postal.
   */
  public triggerFirstSummitIfFirst(
    mountain: MountainDefinition,
    save: SaveData,
    lang: Lang,
    flagColors: [string, string, string],
    onComplete?: () => void
  ): boolean {
    if (save.seenMountainSummits.includes(mountain.id)) {
      return false;
    }

    save.seenMountainSummits.push(mountain.id);

    const reduced = prefersReducedMotion();
    const summitHold = mountain.holds[mountain.holds.length - 1];
    const theme = CURATED_PARK_THEMES[mountain.id] ?? {
      motif: 'serrated_monastery' as ParkAnimationMotif,
      introTagEs: mountain.signatureTitle,
      introTagEn: mountain.signatureTitle,
      summitTagEs: mountain.region,
      summitTagEn: mountain.region,
      secondaryGlow: mountain.palette.accent,
      cameraSweepY: 400,
    };

    this.active = {
      kind: 'first_summit',
      mountainId: mountain.id,
      motif: theme.motif,
      progress: 0,
      elapsedSec: 0,
      durationSec: reduced ? 0.65 : 2.15,
      cameraOffsetStartY: 0,
      cameraOffsetEndY: reduced ? 18 : 68,
      parkName: formatCuratedParkBadge(mountain.protectedArea),
      title: mountain.name,
      subtitle: lang === 'es' ? theme.summitTagEs : theme.summitTagEn,
      kicker: lang === 'es' ? '¡PRIMERA CUMBRE!' : 'FIRST SUMMIT!',
      skipHint: lang === 'es' ? 'Toca para ver tu postal' : 'Tap for postcard',
      elevationM: mountain.summitElevationM,
      accentColor: mountain.palette.accent,
      secondaryGlow: theme.secondaryGlow,
      skyTop: mountain.palette.skyTop,
      flagColors,
      silhouetteProfile: mountain.silhouetteProfile,
      anchorX: summitHold?.x ?? 210,
      anchorY: summitHold?.y ?? mountain.summitY,
      onComplete,
    };
    return true;
  }

  public update(dt: number): void {
    if (!this.active) return;
    this.active.elapsedSec += Math.max(0, dt);
    if (this.active.elapsedSec >= this.active.durationSec) {
      const done = this.active.onComplete;
      this.active = null;
      done?.();
    }
  }

  public skip(): boolean {
    if (!this.active) return false;
    const done = this.active.onComplete;
    this.active = null;
    done?.();
    return true;
  }

  public cancel(): void {
    this.active = null;
  }

  public getCameraOffsetY(): number {
    if (!this.active) return 0;
    const p = clamp(this.active.elapsedSec / Math.max(0.01, this.active.durationSec), 0, 1);
    const eased =
      this.active.kind === 'mountain_intro' ? easeInOutCubic(p) : easeOutCubic(p);
    return (
      this.active.cameraOffsetStartY +
      (this.active.cameraOffsetEndY - this.active.cameraOffsetStartY) * eased
    );
  }

  public getRenderState(): ActiveCinematicRenderState | null {
    if (!this.active) return null;
    const progress = clamp(
      this.active.elapsedSec / Math.max(0.01, this.active.durationSec),
      0,
      1
    );
    return {
      kind: this.active.kind,
      mountainId: this.active.mountainId,
      motif: this.active.motif,
      progress,
      elapsedSec: this.active.elapsedSec,
      durationSec: this.active.durationSec,
      parkName: this.active.parkName,
      title: this.active.title,
      subtitle: this.active.subtitle,
      kicker: this.active.kicker,
      skipHint: this.active.skipHint,
      elevationM: this.active.elevationM,
      accentColor: this.active.accentColor,
      secondaryGlow: this.active.secondaryGlow,
      skyTop: this.active.skyTop,
      flagColors: this.active.flagColors,
      silhouetteProfile: this.active.silhouetteProfile,
      anchorX: this.active.anchorX,
      anchorY: this.active.anchorY,
    };
  }
}
