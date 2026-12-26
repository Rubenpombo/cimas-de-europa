import {
  formatMeters,
  formatTime,
  getCosmeticCategoryLabel,
  getLeagueTierLabel,
  getSignatureMechanicLabel,
  t,
  type Lang,
} from '../i18n/strings';
import type {
  CosmeticCategory,
  CosmeticItem,
  StoreProduct,
} from '../types/economy';
import type { MountainDefinition, MountainFauna } from '../types/mountain';
import type {
  DailyLeaderboardEntry,
  LeagueTierId,
  SaveData,
  SeasonRewardNode,
} from '../types/retention';
import { shareImageOrDownload } from './share';
import {
  renderClimberLoadoutStageSvg,
  renderCosmeticPreviewSvg,
} from './equipmentPreview';
import { renderMountainHeroBannerSvg } from './mountainBanner';

export type ShellTab =
  | 'peaks'
  | 'daily'
  | 'league'
  | 'collection'
  | 'shop'
  | 'settings';

export type CollectionSubTab =
  | 'postcards'
  | 'flags'
  | 'fauna'
  | 'relics'
  | 'ghosts';

export type NotificationPrefKey =
  | 'dailyClimbReminder'
  | 'streakProtectionAlert'
  | 'weeklyLeagueSummary';

export interface ShellActions {
  startClimb(mountainId: string, isDaily: boolean): void;
  claimMission(id: string): void;
  claimSeason(level: number): void;
  buyCosmetic(id: string): void;
  equipCosmetic(id: string): void;
  buyRemoveAds(): void;
  importGhost(code: string): void;
  toggleSound(): void;
  toggleHaptics(): void;
  setLang(lang: Lang): void;
  setPlayerName(name: string): void;
  toggleNotifications(): void;
  updateNotificationPref(key: NotificationPrefKey, val: boolean): void;
  exportSave(): void;
  dismissTitleAndPlay(): void;
}

export interface ShellViewModel {
  save: SaveData;
  mountains: MountainDefinition[];
  activeMountainId: string;
  dailyMountainId: string;
  dailyDateKey: string;
  dailyLeaderboard: DailyLeaderboardEntry[];
  seasonNodes: SeasonRewardNode[];
  cosmetics: CosmeticItem[];
  storeProducts: StoreProduct[];
  isStoreSimulated: boolean;
  getPostcardDataUrl?: (mountainId: string) => string | null;
}

const LEAGUE_TIERS: LeagueTierId[] = [
  'valle',
  'collado',
  'cresta',
  'glaciar',
  'cumbre',
];

const ICON_PEAKS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 20L9.5 6.5L13.5 13L16.5 9L22 20H2Z"/><path d="M7.2 10.7L9.5 12.2L11.5 10.2"/></svg>`;
const ICON_DAILY = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>`;
const ICON_LEAGUE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3.5C6.5 3.5 5 5.6 5 8.5V15.5C5 18.6 7.4 20.5 10.8 20.5H13.2C16.6 20.5 19 18.6 19 15.5V11"/><path d="M9 3.5H14.5C17.2 3.5 19 5.3 19 7.8V8.5"/><line x1="19" y1="8.5" x2="15.5" y2="12"/><path d="M9.5 15L12 11.5L14.5 15H9.5Z"/></svg>`;
const ICON_COLLECTION = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v20H7.5A2.5 2.5 0 0 1 5 19.5v-15Z"/><path d="M5 17.5h14"/><path d="M9 13l2.6-4.2 1.9 2.6 1.4-1.8L17 13H9Z"/></svg>`;
const ICON_SHOP = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 6V4.5A2.5 2.5 0 0 1 11 2h2a2.5 2.5 0 0 1 2.5 2.5V6"/><rect x="5" y="6" width="14" height="15" rx="3.5"/><path d="M5 11.5h14"/><path d="M9.5 11.5v3.5M14.5 11.5v3.5"/></svg>`;
const ICON_SETTINGS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 19.5 7.5 19.5 16.5 12 21 4.5 16.5 4.5 7.5 12 3"/><circle cx="12" cy="12" r="3"/></svg>`;
const ICON_CLOSE = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
const ICON_SHIELD = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`;
const ICON_STAR = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>`;
const ICON_COIN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/></svg>`;
const ICON_FLAME = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 1 1-10 0c0-2.5 1.5-4.5 2.5-6 0 2 1 3 2 3-.5-3-.5-5 .5-8z"/></svg>`;
const ICON_CLIMB_CHEVRON = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l8-9 8 9"/><path d="M8 20l4-4.5L16 20"/></svg>`;
const ICON_INFO = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><circle cx="12" cy="8.5" r="0.6" fill="currentColor"/></svg>`;

const TITLE_RIDGE_DIVIDER = `<svg class="title-ridge-svg" viewBox="0 0 180 18" aria-hidden="true"><path d="M4 15 L52 15 L68 7 L78 12 L90 3 L103 12 L113 8 L128 15 L176 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SHEET_RIDGE_DIVIDER = `<svg class="sheet-ridge-svg" viewBox="0 0 420 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 13 L44 13 L64 6 L82 11 L110 3 L134 12 L198 12 L214 5 L228 11 L248 2 L270 12 L338 12 L358 6 L376 13 L420 13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderStars(count: number, lang: Lang): string {
  let html = `<span class="stars-row" aria-label="${escapeHtml(t(lang, 'peaks.difficulty', { n: count }))}">`;
  for (let i = 1; i <= 5; i++) {
    html += `<span class="${i <= count ? '' : 'star-off'}">${ICON_STAR}</span>`;
  }
  html += '</span>';
  return html;
}

function renderFaunaIcon(kind: MountainFauna['iconKind']): string {
  switch (kind) {
    case 'bird':
    case 'eagle':
    case 'raven':
    case 'ptarmigan':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c3-5 7-5 9-1 2-4 6-4 9 1"/><path d="M7 15c2-1 4-1 5 1 1-2 3-2 5-1"/></svg>`;
    case 'ibex':
    case 'chamois':
    case 'deer':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10c0-4 2-6 5-6s5 2 5 6"/><path d="M9 10l-1 8M15 10l1 8M8 14h8"/></svg>`;
    default:
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><circle cx="10" cy="10" r="1"/><circle cx="14" cy="10" r="1"/><path d="M9 14c1.5 1.2 4.5 1.2 6 0"/></svg>`;
  }
}

function normalizeTab(tab?: string): ShellTab {
  switch (tab) {
    case 'daily':
    case 'diario':
      return 'daily';
    case 'league':
    case 'liga':
      return 'league';
    case 'collection':
    case 'coleccion':
      return 'collection';
    case 'shop':
    case 'tienda':
      return 'shop';
    case 'settings':
    case 'ajustes':
      return 'settings';
    default:
      return 'peaks';
  }
}

export class ShellController {
  private readonly root: HTMLElement;
  private readonly actions: ShellActions;
  private vm: ShellViewModel | null = null;

  private titleVisible = true;
  private activeTab: ShellTab | null = null;
  private collectionSubTab: CollectionSubTab = 'postcards';
  private shopFilter: 'all' | CosmeticCategory = 'all';
  private shopPreviewIds: Partial<Record<CosmeticCategory, string>> = {};
  private previewPostcardMountainId: string | null = null;
  private expandedPeakInfoIds = new Set<string>();
  private ghostInputDraft = '';

  private readonly handleKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape') return;
    if (this.previewPostcardMountainId) {
      ev.preventDefault();
      this.previewPostcardMountainId = null;
      this.render();
      return;
    }
    if (this.activeTab) {
      ev.preventDefault();
      this.closeSheet();
    }
  };

  constructor(root: HTMLElement, actions: ShellActions) {
    this.root = root;
    this.actions = actions;
    window.addEventListener('keydown', this.handleKeyDown);
  }

  public update(vm: ShellViewModel): void {
    this.vm = vm;
    this.render();
  }

  public showTitle(): void {
    this.titleVisible = true;
    this.activeTab = null;
    this.previewPostcardMountainId = null;
    this.render();
  }

  public hideTitle(): void {
    this.titleVisible = false;
    this.render();
  }

  public openTab(tab: ShellTab | string = 'peaks'): void {
    this.activeTab = normalizeTab(tab);
    this.previewPostcardMountainId = null;
    this.render();
  }

  public closeSheet(): void {
    this.activeTab = null;
    this.previewPostcardMountainId = null;
    this.shopPreviewIds = {};
    this.render();
  }

  public isSheetOpen(): boolean {
    return this.activeTab !== null;
  }

  public isTitleOpen(): boolean {
    return this.titleVisible;
  }

  public getActiveTab(): ShellTab | null {
    return this.activeTab;
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    this.root.innerHTML = '';
  }

  private render(): void {
    if (!this.vm) return;

    const prevBody = this.root.querySelector('.sheet-body') as HTMLElement | null;
    const prevScrollTop = prevBody ? prevBody.scrollTop : 0;

    let html = '';
    if (this.titleVisible && !this.activeTab) {
      html += this.renderTitleOverlay(this.vm);
    }
    if (this.activeTab) {
      html += this.renderSheet(this.vm, this.activeTab);
    }
    if (this.previewPostcardMountainId) {
      html += this.renderPostcardLightbox(this.vm, this.previewPostcardMountainId);
    }

    this.root.innerHTML = html;
    this.bindEvents();

    const nextBody = this.root.querySelector('.sheet-body') as HTMLElement | null;
    if (nextBody && prevScrollTop > 0) {
      nextBody.scrollTop = prevScrollTop;
    }
  }

  private getDockItems(vm: ShellViewModel): Array<{
    id: ShellTab;
    label: string;
    icon: string;
    hasBadge: boolean;
  }> {
    const lang = vm.save.language;
    const hasClaimableMission = vm.save.dailyMissions.some(
      (m) => !m.claimed && m.progress >= m.target
    );
    const hasClaimableSeason = vm.seasonNodes.some(
      (n) =>
        !n.claimed &&
        !vm.save.season.claimedLevels.includes(n.level) &&
        vm.save.season.xp >= n.xpRequired
    );

    return [
      { id: 'peaks', label: t(lang, 'nav.peaks'), icon: ICON_PEAKS, hasBadge: false },
      { id: 'daily', label: t(lang, 'nav.daily'), icon: ICON_DAILY, hasBadge: hasClaimableMission },
      { id: 'league', label: t(lang, 'nav.league'), icon: ICON_LEAGUE, hasBadge: hasClaimableSeason },
      { id: 'collection', label: t(lang, 'nav.collection'), icon: ICON_COLLECTION, hasBadge: false },
      { id: 'shop', label: t(lang, 'nav.shop'), icon: ICON_SHOP, hasBadge: false },
      { id: 'settings', label: t(lang, 'nav.settings'), icon: ICON_SETTINGS, hasBadge: false },
    ];
  }

  private renderDock(vm: ShellViewModel): string {
    const items = this.getDockItems(vm);
    const navAriaLabel =
      vm.save.language === 'es' ? 'Navegación principal' : 'Main navigation';
    return `
      <nav class="bottom-dock" aria-label="${navAriaLabel}">
        ${items
          .map(
            (item) => `
          <button
            type="button"
            class="dock-btn ${this.activeTab === item.id ? 'is-active' : ''}"
            data-nav-tab="${item.id}"
            aria-pressed="${this.activeTab === item.id ? 'true' : 'false'}"
          >
            ${item.icon}
            <span class="dock-label">${escapeHtml(item.label)}</span>
            ${item.hasBadge ? '<span class="dock-dot" aria-hidden="true"></span>' : ''}
          </button>
        `
          )
          .join('')}
      </nav>
    `;
  }

  private renderTitleOverlay(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const sorted = [...vm.mountains].sort((a, b) => a.order - b.order);
    const activeMountain =
      sorted.find((m) => m.id === vm.activeMountainId) ?? sorted[0];
    const dailyMountain =
      sorted.find((m) => m.id === vm.dailyMountainId) ?? sorted[0];
    const summitedCount = sorted.filter(
      (m) => vm.save.records[m.id]?.summited
    ).length;
    const dailyDone = Boolean(
      vm.save.dailyClimb &&
        vm.save.dailyClimb.dateKey === vm.dailyDateKey &&
        vm.save.dailyClimb.completed
    );

    return `
      <div class="title-overlay">
        <div class="title-top">
          <div class="title-status-bar">
            <div class="status-pills">
              <span class="mini-pill tabular">${escapeHtml(t(lang, 'title.summitsProgress', { done: summitedCount, total: sorted.length }))}</span>
              <span class="mini-pill tabular">${ICON_FLAME} ${escapeHtml(t(lang, 'title.streakDays', { days: vm.save.streak.currentStreak }))}</span>
            </div>
            <span class="mini-pill mini-pill--gold tabular">${ICON_COIN} ${vm.save.coins}</span>
          </div>

          <div class="title-brand">
            <h1 class="title-logo">${escapeHtml(t(lang, 'app.title'))}</h1>
            ${TITLE_RIDGE_DIVIDER}
            <p class="title-sub">${escapeHtml(t(lang, 'app.subtitle'))}</p>
          </div>
        </div>

        <div class="title-bottom">
          ${
            activeMountain
              ? `
            <div class="title-peak-card">
              <div class="title-peak-meta">
                <span class="title-peak-kicker">${escapeHtml(t(lang, 'title.nextPeak'))} · #${activeMountain.order}</span>
                <span class="title-peak-name">${escapeHtml(activeMountain.name)}</span>
                <span class="title-peak-loc tabular">${escapeHtml(activeMountain.region)} · ${escapeHtml(formatMeters(activeMountain.summitElevationM, lang))}</span>
              </div>
              <button
                type="button"
                class="title-daily-pill"
                data-action="start-daily"
                data-mountain-id="${escapeHtml(dailyMountain?.id ?? activeMountain.id)}"
              >
                ${ICON_DAILY}
                <span>${escapeHtml(t(lang, dailyDone ? 'title.dailyDone' : 'title.dailyPill'))}</span>
              </button>
            </div>
          `
              : ''
          }

          <button type="button" class="btn btn-primary btn-primary--hero" data-action="title-play">
            ${ICON_CLIMB_CHEVRON}
            <span>${escapeHtml(t(lang, 'title.play'))}</span>
          </button>
          <p class="title-play-hint">${escapeHtml(t(lang, 'title.playHint'))}</p>

          ${this.renderDock(vm)}
        </div>
      </div>
    `;
  }

  private renderSheet(vm: ShellViewModel, tab: ShellTab): string {
    const lang = vm.save.language;
    let title = '';
    let subtitle = '';
    let body = '';
    let tabIcon = ICON_PEAKS;

    switch (tab) {
      case 'peaks':
        title = t(lang, 'peaks.title');
        subtitle = t(lang, 'peaks.subtitle');
        body = this.renderPeaksBody(vm);
        tabIcon = ICON_PEAKS;
        break;
      case 'daily':
        title = t(lang, 'daily.title');
        subtitle = t(lang, 'daily.subtitle', { date: vm.dailyDateKey });
        body = this.renderDailyBody(vm);
        tabIcon = ICON_DAILY;
        break;
      case 'league':
        title = t(lang, 'league.title');
        subtitle = t(lang, 'league.subtitle');
        body = this.renderLeagueBody(vm);
        tabIcon = ICON_LEAGUE;
        break;
      case 'collection':
        title = t(lang, 'collection.title');
        subtitle = t(lang, 'collection.subtitle');
        body = this.renderCollectionBody(vm);
        tabIcon = ICON_COLLECTION;
        break;
      case 'shop':
        title = t(lang, 'shop.title');
        subtitle = t(lang, 'shop.subtitle');
        body = this.renderShopBody(vm);
        tabIcon = ICON_SHOP;
        break;
      case 'settings':
        title = t(lang, 'settings.title');
        subtitle = t(lang, 'settings.subtitle');
        body = this.renderSettingsBody(vm);
        tabIcon = ICON_SETTINGS;
        break;
    }

    return `
      <div class="sheet-backdrop" data-action="backdrop-close">
        <section class="sheet-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
          <header class="sheet-header">
            <div class="sheet-title-wrap">
              <span class="sheet-emblem" aria-hidden="true">${tabIcon}</span>
              <div class="sheet-title-group">
                <h2 class="sheet-title">${escapeHtml(title)}</h2>
                <p class="sheet-subtitle">${escapeHtml(subtitle)}</p>
              </div>
            </div>
            <button type="button" class="sheet-close-btn" data-action="close-sheet" aria-label="${escapeHtml(t(lang, 'common.close'))}">
              ${ICON_CLOSE}
            </button>
            ${SHEET_RIDGE_DIVIDER}
          </header>
          <div class="sheet-body">${body}</div>
          <div class="sheet-dock-wrap">${this.renderDock(vm)}</div>
        </section>
      </div>
    `;
  }

  /* ===== PESTAÑA 1: CUMBRES (14 MONTAÑAS) ===== */
  private renderPeaksBody(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const sorted = [...vm.mountains].sort((a, b) => a.order - b.order);

    return sorted
      .map((m) => {
        const rec = vm.save.records[m.id];
        const pct = rec ? Math.min(100, Math.round(rec.bestProgressPct)) : 0;
        const summited = Boolean(rec?.summited);
        const collectiblesFound = rec?.collectiblesFound.length ?? 0;
        const collectiblesTotal = m.collectibles.length;
        const faunaFound = rec?.faunaSpotted.length ?? 0;
        const faunaTotal = m.fauna.length;
        const estMin = Math.max(1, Math.round(m.estimatedTimeSec / 60));
        const isExpanded = this.expandedPeakInfoIds.has(m.id);

        return `
          <article class="card peak-card ${m.id === vm.activeMountainId ? 'card--highlight' : ''}">
            <div class="peak-hero-banner">
              ${renderMountainHeroBannerSvg(m)}
              <div class="peak-hero-scrim" aria-hidden="true"></div>
              <div class="peak-hero-top">
                <div class="peak-hero-pills">
                  <span class="peak-hero-pill">#${m.order} · ${escapeHtml(m.country)}</span>
                  ${
                    summited
                      ? `<span class="peak-hero-pill peak-hero-pill--emerald">${escapeHtml(t(lang, 'peaks.summited'))}</span>`
                      : ''
                  }
                </div>
                <div class="peak-hero-right">
                  <span class="peak-hero-pill peak-hero-pill--elev tabular">${escapeHtml(formatMeters(m.summitElevationM, lang))}</span>
                  <span class="peak-hero-stars">${renderStars(m.difficulty, lang)}</span>
                </div>
              </div>
              <div class="peak-hero-bottom">
                <h3 class="peak-name">${escapeHtml(m.name)}</h3>
                <div class="peak-hero-range">${escapeHtml(m.range)}</div>
              </div>
            </div>

            <div class="peak-body-compact">
              <div class="peak-meta-row">
                <span class="tabular">
                  ${
                    rec?.bestTimeSec != null
                      ? escapeHtml(t(lang, 'peaks.bestTime', { time: formatTime(rec.bestTimeSec) }))
                      : escapeHtml(t(lang, 'peaks.progress', { pct }))
                  }
                </span>
                <span class="tabular">${escapeHtml(t(lang, 'peaks.estTime', { min: estMin }))}</span>
              </div>
              <div class="progress-bar">
                <div class="progress-bar-fill ${summited ? 'progress-bar-fill--emerald' : ''}" style="width: ${summited ? 100 : pct}%"></div>
              </div>

              <div class="peak-footer">
                <span class="chip chip--cyan peak-mech-chip">${escapeHtml(getSignatureMechanicLabel(m.signatureMechanic, lang))}</span>
                <div class="peak-footer-actions">
                  <button
                    type="button"
                    class="peak-info-btn ${isExpanded ? 'is-open' : ''}"
                    data-action="toggle-peak-info"
                    data-mountain-id="${escapeHtml(m.id)}"
                    aria-expanded="${isExpanded ? 'true' : 'false'}"
                  >
                    ${ICON_INFO}
                    <span>${escapeHtml(t(lang, isExpanded ? 'peaks.infoClose' : 'peaks.infoToggle'))}</span>
                  </button>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    data-action="start-peak"
                    data-mountain-id="${escapeHtml(m.id)}"
                  >
                    <span>${escapeHtml(t(lang, 'peaks.climb'))}</span>
                  </button>
                </div>
              </div>

              ${
                isExpanded
                  ? `
                <div class="peak-info-drawer">
                  <div class="peak-protected">${escapeHtml(m.protectedArea)}</div>
                  ${m.localName ? `<div class="peak-drawer-local">${escapeHtml(m.localName)}</div>` : ''}
                  <p class="peak-note">${escapeHtml(m.culturalNote)}</p>
                  <div class="chip-row">
                    ${m.signatureTitle ? `<span class="chip chip--cyan">${escapeHtml(m.signatureTitle)}</span>` : ''}
                    <span class="chip">${escapeHtml(m.uniqueHazardName)}</span>
                    <span class="chip tabular">${escapeHtml(t(lang, 'peaks.collectibles', { found: collectiblesFound, total: collectiblesTotal }))}</span>
                    <span class="chip tabular">${escapeHtml(t(lang, 'peaks.fauna', { found: faunaFound, total: faunaTotal }))}</span>
                  </div>
                </div>
              `
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ===== PESTAÑA 2: DIARIO (RETO + RACHA + 3 MISIONES + LEADERBOARD) ===== */
  private renderDailyBody(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const dailyMountain =
      vm.mountains.find((m) => m.id === vm.dailyMountainId) ?? vm.mountains[0];
    const progress =
      vm.save.dailyClimb && vm.save.dailyClimb.dateKey === vm.dailyDateKey
        ? vm.save.dailyClimb
        : null;
    const streak = vm.save.streak;
    const forgivenAvailable =
      streak.forgivenGraceAvailable && !streak.forgivenDayUsedThisWeek;

    const missionsHtml = vm.save.dailyMissions
      .map((mission) => {
        const title = lang === 'en' ? mission.titleEn : mission.title;
        const pct = Math.min(
          100,
          Math.round((mission.progress / Math.max(1, mission.target)) * 100)
        );
        const ready = !mission.claimed && mission.progress >= mission.target;

        return `
          <div class="card">
            <div class="card-row">
              <div>
                <div style="font-size: 14px; font-weight: 700;">${escapeHtml(title)}</div>
                <div class="chip-row" style="margin-top: 5px;">
                  <span class="chip chip--gold tabular">+${mission.rewardCoins}</span>
                  <span class="chip chip--cyan tabular">+${mission.rewardXp} XP</span>
                  <span class="chip tabular">${Math.min(mission.progress, mission.target)}/${mission.target}</span>
                </div>
              </div>
              <button
                type="button"
                class="btn btn-sm ${ready ? 'btn-primary' : 'btn-ghost'}"
                data-action="claim-mission"
                data-mission-id="${escapeHtml(mission.id)}"
                ${ready ? '' : 'disabled'}
              >
                <span>${escapeHtml(t(lang, mission.claimed ? 'daily.claimed' : 'daily.claim'))}</span>
              </button>
            </div>
            <div class="progress-bar">
              <div class="progress-bar-fill ${mission.claimed || ready ? 'progress-bar-fill--emerald' : ''}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const leaderboardHtml =
      vm.dailyLeaderboard.length === 0
        ? `<p class="overlay-subtitle">${escapeHtml(t(lang, 'daily.leaderboardEmpty'))}</p>`
        : `
          <div class="rank-list">
            ${vm.dailyLeaderboard
              .map(
                (entry) => `
              <div class="rank-row ${entry.isPlayer ? 'is-player' : ''}">
                <span class="rank-num tabular">#${entry.rank}</span>
                <span class="rank-name">${escapeHtml(entry.name)}</span>
                <span class="rank-country">${escapeHtml(entry.countryCode)}</span>
                <span class="rank-metric tabular">${escapeHtml(formatTime(entry.timeSec))}</span>
              </div>
            `
              )
              .join('')}
          </div>
        `;

    return `
      ${
        dailyMountain
          ? `
        <div class="card card--highlight">
          <div class="card-row">
            <div>
              <div class="peak-order">${escapeHtml(vm.dailyDateKey)} · ${escapeHtml(dailyMountain.country)}</div>
              <h3 class="peak-name">${escapeHtml(dailyMountain.name)}</h3>
              <div class="peak-region tabular">${escapeHtml(formatMeters(dailyMountain.summitElevationM, lang))} · ${escapeHtml(dailyMountain.signatureTitle)}</div>
            </div>
            ${
              progress?.completed && progress.bestTimeSec !== null
                ? `<span class="chip chip--emerald tabular">${escapeHtml(t(lang, 'daily.completedBadge', { time: formatTime(progress.bestTimeSec) }))}</span>`
                : ''
            }
          </div>
          ${
            progress && progress.attempts > 0
              ? `<div style="font-size: 12px; color: var(--text-secondary);" class="tabular">${escapeHtml(t(lang, 'daily.attempts', { n: progress.attempts }))} · ${Math.round(progress.bestAltitudePct)}%</div>`
              : ''
          }
          <button
            type="button"
            class="btn btn-primary"
            data-action="start-daily"
            data-mountain-id="${escapeHtml(dailyMountain.id)}"
          >
            <span>${escapeHtml(t(lang, progress?.completed ? 'daily.replay' : 'daily.play'))}</span>
          </button>
        </div>
      `
          : ''
      }

      <div class="card">
        <div class="card-row">
          <div>
            <div class="section-heading" style="margin: 0;">${escapeHtml(t(lang, 'daily.streakTitle'))}</div>
            <div style="font-size: 22px; font-weight: 800; margin-top: 2px;" class="tabular">
              ${escapeHtml(t(lang, 'daily.streakCurrent', { days: streak.currentStreak }))}
            </div>
          </div>
          <span class="chip chip--gold tabular">${escapeHtml(t(lang, 'daily.streakBest', { days: streak.bestStreak }))}</span>
        </div>
        <div class="streak-shield ${forgivenAvailable ? '' : 'is-used'}">
          <span style="color: ${forgivenAvailable ? 'var(--accent-emerald)' : 'var(--text-muted)'}; flex-shrink: 0;">${ICON_SHIELD}</span>
          <div>
            <div style="font-size: 13px; font-weight: 700;">
              ${escapeHtml(t(lang, forgivenAvailable ? 'daily.forgivenReady' : 'daily.forgivenUsed'))}
            </div>
            <div style="font-size: 11px; color: var(--text-secondary);">
              ${escapeHtml(t(lang, 'daily.forgivenInfo'))}
            </div>
          </div>
        </div>
      </div>

      <h3 class="section-heading">${escapeHtml(t(lang, 'daily.missionsTitle'))}</h3>
      ${missionsHtml}

      <h3 class="section-heading">${escapeHtml(t(lang, 'daily.leaderboardTitle'))}</h3>
      <div class="card">${leaderboardHtml}</div>
    `;
  }

  /* ===== PESTAÑA 3: LIGA SEMANAL Y PASE DE TEMPORADA ===== */
  private renderLeagueBody(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const league = vm.save.league;
    const sortedEntries = [...league.entries].sort((a, b) => b.points - a.points);
    const totalEntries = sortedEntries.length;

    const tiersHtml = `
      <div class="tier-strip">
        ${LEAGUE_TIERS.map(
          (tier) => `
          <div class="tier-pill ${tier === league.tier ? 'is-current' : ''}">
            ${escapeHtml(getLeagueTierLabel(tier, lang))}
          </div>
        `
        ).join('')}
      </div>
    `;

    const entriesHtml = sortedEntries
      .map((entry, idx) => {
        const rank = idx + 1;
        const isPromote = rank <= 3 && league.tier !== 'cumbre';
        const isDemote =
          totalEntries >= 8 &&
          rank > totalEntries - 3 &&
          league.tier !== 'valle';

        return `
          <div class="rank-row ${entry.isPlayer ? 'is-player' : ''} ${isPromote ? 'is-promote' : ''} ${isDemote ? 'is-demote' : ''}">
            <span class="rank-num tabular">${rank}</span>
            <span class="color-dot" style="background: ${escapeHtml(entry.badgeColor)}; flex-shrink: 0;" aria-hidden="true"></span>
            <span class="rank-name">
              ${escapeHtml(entry.name)}
              ${entry.isPlayer ? ` <span class="chip chip--gold">${escapeHtml(t(lang, 'league.you'))}</span>` : ''}
            </span>
            <span class="rank-country">${escapeHtml(entry.countryCode)}</span>
            <span class="rank-metric tabular">${escapeHtml(t(lang, 'league.points', { n: entry.points }))}</span>
          </div>
        `;
      })
      .join('');

    const maxXp = vm.seasonNodes.reduce(
      (acc, n) => Math.max(acc, n.xpRequired),
      100
    );
    const seasonPct = Math.min(100, Math.round((vm.save.season.xp / maxXp) * 100));

    const seasonNodesHtml = vm.seasonNodes
      .map((node) => {
        const claimed =
          node.claimed || vm.save.season.claimedLevels.includes(node.level);
        const ready = !claimed && vm.save.season.xp >= node.xpRequired;

        return `
          <div class="season-node ${ready ? 'is-ready' : ''}">
            <div>
              <div style="font-size: 11px; font-weight: 800; color: var(--accent-cyan);">
                ${escapeHtml(t(lang, 'season.level', { n: node.level }))} · ${node.xpRequired} XP
              </div>
              <div style="font-size: 14px; font-weight: 700;">${escapeHtml(node.label)}</div>
            </div>
            <button
              type="button"
              class="btn btn-sm ${ready ? 'btn-primary' : 'btn-ghost'}"
              data-action="claim-season"
              data-season-level="${node.level}"
              ${ready ? '' : 'disabled'}
            >
              <span>
                ${escapeHtml(
                  claimed
                    ? t(lang, 'season.claimed')
                    : ready
                      ? t(lang, 'season.claim')
                      : t(lang, 'season.locked', { xp: node.xpRequired })
                )}
              </span>
            </button>
          </div>
        `;
      })
      .join('');

    return `
      <div class="card">
        <div class="card-row">
          <div>
            <div class="peak-order">${escapeHtml(t(lang, 'league.weekLabel', { week: league.weekKey }))}</div>
            <h3 class="peak-name">${escapeHtml(getLeagueTierLabel(league.tier, lang))}</h3>
          </div>
          <span class="chip chip--gold tabular">${escapeHtml(t(lang, 'league.points', { n: league.playerPoints }))}</span>
        </div>
        ${tiersHtml}
        <div class="chip-row">
          <span class="chip chip--emerald">${escapeHtml(t(lang, 'league.promoteZone'))}</span>
          <span class="chip chip--coral">${escapeHtml(t(lang, 'league.demoteZone'))}</span>
        </div>
        <div class="rank-list">${entriesHtml}</div>
      </div>

      <div class="card card--highlight">
        <div class="card-row">
          <div>
            <div class="peak-order">${escapeHtml(t(lang, 'season.freeTrack'))}</div>
            <h3 class="peak-name">${escapeHtml(vm.save.season.seasonName || t(lang, 'season.title'))}</h3>
          </div>
          <span class="chip chip--gold tabular">${escapeHtml(t(lang, 'season.xpProgress', { xp: vm.save.season.xp }))}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width: ${seasonPct}%"></div>
        </div>
        <div style="font-size: 11px; color: var(--text-secondary);">
          ${escapeHtml(t(lang, 'season.ends', { date: vm.save.season.endsIso.slice(0, 10) }))}
        </div>
        <div class="season-list">${seasonNodesHtml}</div>
      </div>
    `;
  }

  /* ===== PESTAÑA 4: COLECCIÓN (POSTALES, BANDERINES, FAUNA, EQUIPO, FANTASMAS) ===== */
  private renderCollectionBody(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const subTabs: Array<{ id: CollectionSubTab; label: string }> = [
      { id: 'postcards', label: t(lang, 'collection.tab.postcards') },
      { id: 'flags', label: t(lang, 'collection.tab.flags') },
      { id: 'fauna', label: t(lang, 'collection.tab.fauna') },
      { id: 'relics', label: t(lang, 'collection.tab.relics') },
      { id: 'ghosts', label: t(lang, 'collection.tab.ghosts') },
    ];

    const subBar = `
      <div class="subtab-bar" role="tablist">
        ${subTabs
          .map(
            (st) => `
          <button
            type="button"
            role="tab"
            class="subtab-btn ${this.collectionSubTab === st.id ? 'is-active' : ''}"
            data-collection-subtab="${st.id}"
            aria-selected="${this.collectionSubTab === st.id ? 'true' : 'false'}"
          >
            ${escapeHtml(st.label)}
          </button>
        `
          )
          .join('')}
      </div>
    `;

    let content = '';
    if (this.collectionSubTab === 'postcards') {
      content = this.renderPostcardsSubtab(vm);
    } else if (this.collectionSubTab === 'flags') {
      content = this.renderFlagsSubtab(vm);
    } else if (this.collectionSubTab === 'fauna') {
      content = this.renderFaunaSubtab(vm);
    } else if (this.collectionSubTab === 'relics') {
      content = this.renderRelicsSubtab(vm);
    } else {
      content = this.renderGhostsSubtab(vm);
    }

    return `${subBar}${content}`;
  }

  private renderPostcardsSubtab(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const sorted = [...vm.mountains].sort((a, b) => a.order - b.order);
    const unlockedCount = sorted.filter(
      (m) =>
        vm.save.unlockedPostcards.includes(m.summitReward.postcardId) ||
        vm.save.records[m.id]?.summited
    ).length;

    return `
      <div class="chip-row">
        <span class="chip chip--gold tabular">${escapeHtml(t(lang, 'collection.unlocked', { done: unlockedCount, total: sorted.length }))}</span>
      </div>
      <div class="postcard-grid">
        ${sorted
          .map((m) => {
            const unlocked =
              vm.save.unlockedPostcards.includes(m.summitReward.postcardId) ||
              Boolean(vm.save.records[m.id]?.summited);
            const grad = `linear-gradient(150deg, ${m.palette.skyTop}, ${m.palette.skyMid}, ${m.palette.rockBase})`;

            return `
              <button
                type="button"
                class="postcard-tile ${unlocked ? 'is-unlocked' : ''}"
                data-action="preview-postcard"
                data-mountain-id="${escapeHtml(m.id)}"
                ${unlocked ? '' : 'disabled'}
              >
                <div class="postcard-thumb ${unlocked ? '' : 'is-locked'}" style="background: ${escapeHtml(grad)};">
                  <span style="font-size: 11px; font-weight: 800; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,0.8);" class="tabular">
                    ${escapeHtml(formatMeters(m.summitElevationM, lang))}
                  </span>
                </div>
                <div style="font-size: 13px; font-weight: 800;">${escapeHtml(m.name)}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">
                  ${escapeHtml(unlocked ? m.summitReward.postcardTitle : t(lang, 'collection.lockedPostcard', { mountain: m.name }))}
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  private renderFlagsSubtab(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const sorted = [...vm.mountains].sort((a, b) => a.order - b.order);
    const unlockedCount = sorted.filter(
      (m) =>
        vm.save.unlockedFlags.includes(m.summitReward.flagId) ||
        vm.save.records[m.id]?.summited
    ).length;

    return `
      <div class="chip-row">
        <span class="chip chip--gold tabular">${escapeHtml(t(lang, 'collection.unlocked', { done: unlockedCount, total: sorted.length }))}</span>
      </div>
      ${sorted
        .map((m) => {
          const flag = m.summitReward;
          const unlocked =
            vm.save.unlockedFlags.includes(flag.flagId) ||
            vm.save.ownedItemIds.includes(flag.flagId) ||
            Boolean(vm.save.records[m.id]?.summited);
          const equipped = vm.save.equippedFlagId === flag.flagId;

          return `
            <div class="card">
              <div class="card-row">
                <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                  <div class="flag-swatch" style="${unlocked ? '' : 'opacity: 0.35; filter: grayscale(1);'}">
                    ${flag.flagColors
                      .map(
                        (c) =>
                          `<span class="flag-stripe" style="background: ${escapeHtml(c)};"></span>`
                      )
                      .join('')}
                  </div>
                  <div style="min-width: 0;">
                    <div style="font-size: 14px; font-weight: 800;">${escapeHtml(flag.flagName)}</div>
                    <div style="font-size: 11px; color: var(--text-secondary);">${escapeHtml(m.name)} · ${escapeHtml(m.country)}</div>
                  </div>
                </div>
                ${
                  unlocked
                    ? `<button
                         type="button"
                         class="btn btn-sm ${equipped ? 'btn-emerald' : 'btn-secondary'}"
                         data-action="equip-cosmetic"
                         data-item-id="${escapeHtml(flag.flagId)}"
                         ${equipped ? 'disabled' : ''}
                       >
                         <span>${escapeHtml(t(lang, equipped ? 'shop.equipped' : 'shop.equip'))}</span>
                       </button>`
                    : `<span class="chip">${escapeHtml(t(lang, 'peaks.notClimbed'))}</span>`
                }
              </div>
            </div>
          `;
        })
        .join('')}
    `;
  }

  private renderFaunaSubtab(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const allFauna: Array<{ mountain: MountainDefinition; fauna: MountainFauna }> = [];
    for (const m of [...vm.mountains].sort((a, b) => a.order - b.order)) {
      for (const f of m.fauna) {
        allFauna.push({ mountain: m, fauna: f });
      }
    }
    const spottedSet = new Set(vm.save.spottedFaunaIds);
    const spottedCount = allFauna.filter((item) => spottedSet.has(item.fauna.id)).length;

    return `
      <div class="chip-row">
        <span class="chip chip--emerald tabular">${escapeHtml(t(lang, 'collection.unlocked', { done: spottedCount, total: allFauna.length }))}</span>
      </div>
      ${allFauna
        .map(({ mountain, fauna }) => {
          const spotted = spottedSet.has(fauna.id);
          const displayName = lang === 'en' ? fauna.nameEn : fauna.name;

          return `
            <div class="card">
              <div class="card-row">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span style="color: ${spotted ? 'var(--accent-emerald)' : 'var(--text-muted)'};">${renderFaunaIcon(fauna.iconKind)}</span>
                  <div>
                    <div style="font-size: 14px; font-weight: 800;">${escapeHtml(displayName)}</div>
                    <div style="font-size: 11px; font-style: italic; color: var(--accent-cyan);">${escapeHtml(fauna.species)}</div>
                  </div>
                </div>
                <span class="chip ${spotted ? 'chip--emerald' : ''}">
                  ${escapeHtml(mountain.name)}
                </span>
              </div>
              <p class="peak-note">
                ${escapeHtml(spotted ? fauna.fact : t(lang, 'collection.faunaHidden', { mountain: mountain.name }))}
              </p>
            </div>
          `;
        })
        .join('')}
    `;
  }

  private renderRelicsSubtab(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const foundSet = new Set(vm.save.collectedRelicIds);
    const rows: string[] = [];

    for (const m of [...vm.mountains].sort((a, b) => a.order - b.order)) {
      const rec = vm.save.records[m.id];
      for (const col of m.collectibles) {
        const found =
          foundSet.has(col.id) || Boolean(rec?.collectiblesFound.includes(col.id));
        const name = lang === 'en' ? col.nameEn : col.name;

        rows.push(`
          <div class="card">
            <div class="card-row">
              <div>
                <div style="font-size: 14px; font-weight: 800;">${escapeHtml(name)}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${escapeHtml(m.name)}</div>
              </div>
              <span class="chip ${found ? 'chip--gold' : ''}">
                ${escapeHtml(found ? t(lang, 'collection.relicFound') : t(lang, 'collection.relicMissing', { mountain: m.name }))}
              </span>
            </div>
            <p class="peak-note">${escapeHtml(col.description)}</p>
          </div>
        `);
      }
    }

    const ownedGear = vm.cosmetics.filter(
      (c) =>
        (c.category === 'gear' || c.category === 'outfit') &&
        vm.save.ownedItemIds.includes(c.id)
    );
    const gearHtml = ownedGear
      .map((item) => {
        const equipped =
          vm.save.equippedGearId === item.id ||
          vm.save.equippedOutfitId === item.id;
        return `
          <div class="card">
            <div class="card-row">
              <div>
                <div style="font-size: 14px; font-weight: 800;">${escapeHtml(lang === 'en' ? item.nameEn : item.name)}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${escapeHtml(getCosmeticCategoryLabel(item.category, lang))}</div>
              </div>
              <button
                type="button"
                class="btn btn-sm ${equipped ? 'btn-emerald' : 'btn-secondary'}"
                data-action="equip-cosmetic"
                data-item-id="${escapeHtml(item.id)}"
                ${equipped ? 'disabled' : ''}
              >
                <span>${escapeHtml(t(lang, equipped ? 'shop.equipped' : 'shop.equip'))}</span>
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    return `${gearHtml}${rows.join('')}`;
  }

  private renderGhostsSubtab(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const mountainMap = new Map(vm.mountains.map((m) => [m.id, m.name]));

    const ghostListHtml =
      vm.save.ghosts.length === 0
        ? `<div class="card"><p class="peak-note">${escapeHtml(t(lang, 'collection.ghostEmpty'))}</p></div>`
        : vm.save.ghosts
            .map((g) => {
              const peakName = mountainMap.get(g.mountainId) ?? g.mountainId;
              return `
                <div class="card">
                  <div class="card-row">
                    <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                      <span class="color-dot" style="background: ${escapeHtml(g.outfitColor)}; flex-shrink: 0;"></span>
                      <div style="min-width: 0;">
                        <div style="font-size: 14px; font-weight: 800;">${escapeHtml(g.playerName)}</div>
                        <div style="font-size: 12px; color: var(--text-secondary);" class="tabular">
                          ${escapeHtml(peakName)} · ${escapeHtml(formatTime(g.timeSec))}
                        </div>
                      </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 6px;">
                      <span class="chip ${g.isFriend ? 'chip--cyan' : ''}">
                        ${escapeHtml(t(lang, g.isFriend ? 'collection.ghostFriend' : 'collection.ghostPersonal'))}
                      </span>
                      <button
                        type="button"
                        class="btn btn-primary btn-sm"
                        data-action="start-peak"
                        data-mountain-id="${escapeHtml(g.mountainId)}"
                      >
                        <span>${escapeHtml(t(lang, 'collection.ghostRace'))}</span>
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('');

    return `
      <div class="card card--highlight">
        <div style="font-size: 15px; font-weight: 800;">${escapeHtml(t(lang, 'collection.ghostTitle'))}</div>
        <p class="peak-note">${escapeHtml(t(lang, 'collection.ghostDesc'))}</p>
        <div class="input-row">
          <input
            type="text"
            class="text-input"
            data-input="ghost-code"
            value="${escapeHtml(this.ghostInputDraft)}"
            placeholder="${escapeHtml(t(lang, 'collection.ghostPlaceholder'))}"
            autocomplete="off"
            spellcheck="false"
          />
          <button type="button" class="btn btn-primary btn-sm" data-action="import-ghost">
            <span>${escapeHtml(t(lang, 'collection.ghostImport'))}</span>
          </button>
        </div>
      </div>
      ${ghostListHtml}
    `;
  }

  /* ===== PESTAÑA 5: TIENDA (100% COSMÉTICA + VISTAS PREVIAS + SIN ANUNCIOS) ===== */
  private renderShopBody(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const removeAdsProduct = vm.storeProducts.find(
      (p) => p.id === 'remove_ads_once'
    );
    const priceDisplay = removeAdsProduct?.priceDisplay ?? '2,99 €';

    const findCosmetic = (id: string, cat: CosmeticCategory): CosmeticItem =>
      vm.cosmetics.find((c) => c.id === id) ??
      vm.cosmetics.find((c) => c.category === cat) ??
      vm.cosmetics[0];

    const previewOutfitId = this.shopPreviewIds.outfit ?? vm.save.equippedOutfitId;
    const previewChalkId = this.shopPreviewIds.chalk ?? vm.save.equippedChalkId;
    const previewGearId = this.shopPreviewIds.gear ?? vm.save.equippedGearId;
    const previewFlagId = this.shopPreviewIds.flag ?? vm.save.equippedFlagId;

    const previewOutfit = findCosmetic(previewOutfitId, 'outfit');
    const previewChalk = findCosmetic(previewChalkId, 'chalk');
    const previewGear = findCosmetic(previewGearId, 'gear');
    const previewFlag = findCosmetic(previewFlagId, 'flag');

    const hasCustomPreview =
      previewOutfitId !== vm.save.equippedOutfitId ||
      previewChalkId !== vm.save.equippedChalkId ||
      previewGearId !== vm.save.equippedGearId ||
      previewFlagId !== vm.save.equippedFlagId;

    const latestPreviewItem = (() => {
      const ids = [
        this.shopPreviewIds.outfit,
        this.shopPreviewIds.chalk,
        this.shopPreviewIds.gear,
        this.shopPreviewIds.flag,
      ].filter((x): x is string => Boolean(x));
      if (ids.length === 0) return null;
      return vm.cosmetics.find((c) => c.id === ids[ids.length - 1]) ?? null;
    })();

    const previewStatusLabel = latestPreviewItem
      ? t(lang, 'shop.previewActive', {
          item: lang === 'en' ? latestPreviewItem.nameEn : latestPreviewItem.name,
        })
      : t(lang, 'shop.previewCurrent');

    const categories: Array<{ id: 'all' | CosmeticCategory; label: string }> = [
      { id: 'all', label: t(lang, 'shop.cat.all') },
      { id: 'outfit', label: t(lang, 'shop.cat.outfit') },
      { id: 'chalk', label: t(lang, 'shop.cat.chalk') },
      { id: 'gear', label: t(lang, 'shop.cat.gear') },
      { id: 'flag', label: t(lang, 'shop.cat.flag') },
    ];

    const filtered =
      this.shopFilter === 'all'
        ? vm.cosmetics
        : vm.cosmetics.filter((c) => c.category === this.shopFilter);

    const cardsHtml = filtered
      .map((item) => {
        const owned = vm.save.ownedItemIds.includes(item.id);
        const equipped =
          vm.save.equippedOutfitId === item.id ||
          vm.save.equippedChalkId === item.id ||
          vm.save.equippedGearId === item.id ||
          vm.save.equippedFlagId === item.id;
        const isPreviewing = this.shopPreviewIds[item.category] === item.id;
        const canAfford = vm.save.coins >= item.priceCoins;
        const unlockOnly = !owned && item.priceCoins <= 0;
        const displayName = lang === 'en' ? item.nameEn : item.name;

        let buttonHtml = '';
        if (equipped) {
          buttonHtml = `<button type="button" class="btn btn-emerald btn-sm" disabled><span>${escapeHtml(t(lang, 'shop.equipped'))}</span></button>`;
        } else if (owned) {
          buttonHtml = `<button type="button" class="btn btn-secondary btn-sm" data-action="equip-cosmetic" data-item-id="${escapeHtml(item.id)}"><span>${escapeHtml(t(lang, 'shop.equip'))}</span></button>`;
        } else if (unlockOnly) {
          buttonHtml = `<button type="button" class="btn btn-ghost btn-sm" disabled><span>${escapeHtml(item.unlockHint || t(lang, 'shop.unlockByPlay'))}</span></button>`;
        } else {
          buttonHtml = `<button type="button" class="btn btn-primary btn-sm" data-action="buy-cosmetic" data-item-id="${escapeHtml(item.id)}" ${canAfford ? '' : 'disabled'}><span>${escapeHtml(t(lang, 'shop.buy', { coins: item.priceCoins }))}</span></button>`;
        }

        return `
          <div class="cosmetic-card ${equipped ? 'is-equipped' : ''} ${isPreviewing ? 'is-previewing' : ''}">
            <div style="display: flex; flex-direction: column; gap: 7px;">
              <button
                type="button"
                class="cosmetic-preview-box"
                data-action="preview-cosmetic"
                data-item-id="${escapeHtml(item.id)}"
                data-item-cat="${escapeHtml(item.category)}"
                aria-label="${escapeHtml(displayName)}"
              >
                ${renderCosmeticPreviewSvg(item)}
                <span class="cosmetic-rarity-pill">${escapeHtml(t(lang, `shop.rarity.${item.rarity}`))}</span>
              </button>
              <div class="cosmetic-swatch-row">
                <div style="font-size: 13.5px; font-weight: 800; line-height: 1.2;">${escapeHtml(displayName)}</div>
                <div class="color-dots" aria-hidden="true">
                  <span class="color-dot" style="background: ${escapeHtml(item.primaryColor)};"></span>
                  <span class="color-dot" style="background: ${escapeHtml(item.secondaryColor)};"></span>
                  <span class="color-dot" style="background: ${escapeHtml(item.accentColor)};"></span>
                </div>
              </div>
              <div style="font-size: 11px; color: var(--text-secondary); line-height: 1.35;">${escapeHtml(item.description)}</div>
            </div>
            ${buttonHtml}
          </div>
        `;
      })
      .join('');

    return `
      <div class="card-row">
        <span class="chip chip--gold tabular">${ICON_COIN} ${escapeHtml(t(lang, 'common.coins', { n: vm.save.coins }))}</span>
        <span class="chip">${escapeHtml(t(lang, 'shop.fairBannerTitle'))}</span>
      </div>

      <div class="card loadout-stage-card">
        <div class="card-row">
          <div>
            <div style="font-size: 14px; font-weight: 800;">${escapeHtml(t(lang, 'shop.previewTitle'))}</div>
            <div style="font-size: 11.5px; color: ${hasCustomPreview ? 'var(--accent-gold)' : 'var(--text-secondary)'}; margin-top: 2px;">
              ${escapeHtml(previewStatusLabel)}
            </div>
          </div>
          ${
            hasCustomPreview
              ? `<button type="button" class="btn btn-ghost btn-sm" data-action="reset-shop-preview"><span>${escapeHtml(t(lang, 'shop.previewReset'))}</span></button>`
              : `<span class="chip chip--cyan">${escapeHtml(t(lang, 'shop.previewHint'))}</span>`
          }
        </div>
        <div class="loadout-stage-frame">
          ${renderClimberLoadoutStageSvg(previewOutfit, previewChalk, previewGear, previewFlag)}
        </div>
        <div class="loadout-summary-row">
          <span class="chip">${escapeHtml(lang === 'en' ? previewOutfit.nameEn : previewOutfit.name)}</span>
          <span class="chip">${escapeHtml(lang === 'en' ? previewChalk.nameEn : previewChalk.name)}</span>
          <span class="chip">${escapeHtml(lang === 'en' ? previewGear.nameEn : previewGear.name)}</span>
          <span class="chip">${escapeHtml(lang === 'en' ? previewFlag.nameEn : previewFlag.name)}</span>
        </div>
      </div>

      <div class="subtab-bar" role="tablist">
        ${categories
          .map(
            (cat) => `
          <button
            type="button"
            role="tab"
            class="subtab-btn ${this.shopFilter === cat.id ? 'is-active' : ''}"
            data-shop-filter="${cat.id}"
            aria-selected="${this.shopFilter === cat.id ? 'true' : 'false'}"
          >
            ${escapeHtml(cat.label)}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="cosmetic-grid">${cardsHtml}</div>

      <div class="fair-banner">
        <strong>${escapeHtml(t(lang, 'shop.fairBannerTitle'))}</strong>
        <p>${escapeHtml(t(lang, 'shop.fairBannerDesc'))}</p>
      </div>

      <div class="card card--highlight">
        <div class="card-row">
          <div>
            <div style="font-size: 15px; font-weight: 800;">${escapeHtml(t(lang, 'shop.removeAdsTitle'))}</div>
            <p class="peak-note" style="margin-top: 3px;">${escapeHtml(t(lang, 'shop.removeAdsDesc'))}</p>
          </div>
        </div>
        ${
          vm.save.adFreePurchased
            ? `<button type="button" class="btn btn-emerald" disabled><span>${escapeHtml(t(lang, 'shop.removeAdsOwned'))}</span></button>`
            : `<button type="button" class="btn btn-primary" data-action="buy-remove-ads"><span>${escapeHtml(t(lang, 'shop.removeAdsBuy', { price: priceDisplay }))}</span></button>`
        }
        ${
          vm.isStoreSimulated
            ? `<div style="font-size: 11px; color: var(--text-muted);">${escapeHtml(t(lang, 'shop.simulatedNotice'))}</div>`
            : ''
        }
      </div>
    `;
  }

  /* ===== PESTAÑA 6: AJUSTES ===== */
  private renderSettingsBody(vm: ShellViewModel): string {
    const lang = vm.save.language;
    const notif = vm.save.notifications;
    const stats = vm.save.stats;

    return `
      <div class="card">
        <div class="setting-title">${escapeHtml(t(lang, 'settings.profile'))}</div>
        <div class="input-row">
          <input
            type="text"
            class="text-input"
            maxlength="24"
            data-input="player-name"
            value="${escapeHtml(vm.save.playerName)}"
            placeholder="${escapeHtml(t(lang, 'settings.profilePlaceholder'))}"
          />
          <button type="button" class="btn btn-primary btn-sm" data-action="save-name">
            <span>${escapeHtml(t(lang, 'settings.saveName'))}</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="setting-title">${escapeHtml(t(lang, 'settings.language'))}</div>
        <div class="lang-switch">
          <button
            type="button"
            class="btn btn-sm ${lang === 'es' ? 'btn-primary' : 'btn-secondary'}"
            data-action="set-lang"
            data-lang="es"
          >
            <span>${escapeHtml(t(lang, 'settings.langEs'))}</span>
          </button>
          <button
            type="button"
            class="btn btn-sm ${lang === 'en' ? 'btn-primary' : 'btn-secondary'}"
            data-action="set-lang"
            data-lang="en"
          >
            <span>${escapeHtml(t(lang, 'settings.langEn'))}</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="setting-row">
          <div class="setting-info">
            <span class="setting-title">${escapeHtml(t(lang, 'settings.audio'))}</span>
            <span class="setting-desc">${escapeHtml(t(lang, 'settings.audioDesc'))}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked="${vm.save.soundEnabled ? 'true' : 'false'}"
            class="toggle-btn"
            data-action="toggle-sound"
            aria-label="${escapeHtml(t(lang, 'settings.audio'))}"
          >
            <span class="toggle-thumb"></span>
          </button>
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <span class="setting-title">${escapeHtml(t(lang, 'settings.haptics'))}</span>
            <span class="setting-desc">${escapeHtml(t(lang, 'settings.hapticsDesc'))}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked="${vm.save.hapticsEnabled ? 'true' : 'false'}"
            class="toggle-btn"
            data-action="toggle-haptics"
            aria-label="${escapeHtml(t(lang, 'settings.haptics'))}"
          >
            <span class="toggle-thumb"></span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="setting-row">
          <div class="setting-info">
            <span class="setting-title">${escapeHtml(t(lang, 'settings.notifications'))}</span>
            <span class="setting-desc">${escapeHtml(t(lang, 'settings.notificationsDesc'))}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked="${notif.enabled ? 'true' : 'false'}"
            class="toggle-btn"
            data-action="toggle-notifications"
            aria-label="${escapeHtml(t(lang, 'settings.notifications'))}"
          >
            <span class="toggle-thumb"></span>
          </button>
        </div>

        <div class="chip-row">
          <span class="chip">${escapeHtml(t(lang, `settings.notifPerm.${notif.permission}`))}</span>
        </div>

        <div class="setting-row">
          <span class="setting-desc">${escapeHtml(t(lang, 'settings.notifDaily'))}</span>
          <button
            type="button"
            role="switch"
            aria-checked="${notif.dailyClimbReminder ? 'true' : 'false'}"
            class="toggle-btn"
            data-action="notif-pref"
            data-pref-key="dailyClimbReminder"
            data-pref-next="${notif.dailyClimbReminder ? 'false' : 'true'}"
            ${notif.enabled ? '' : 'disabled'}
          >
            <span class="toggle-thumb"></span>
          </button>
        </div>

        <div class="setting-row">
          <span class="setting-desc">${escapeHtml(t(lang, 'settings.notifStreak'))}</span>
          <button
            type="button"
            role="switch"
            aria-checked="${notif.streakProtectionAlert ? 'true' : 'false'}"
            class="toggle-btn"
            data-action="notif-pref"
            data-pref-key="streakProtectionAlert"
            data-pref-next="${notif.streakProtectionAlert ? 'false' : 'true'}"
            ${notif.enabled ? '' : 'disabled'}
          >
            <span class="toggle-thumb"></span>
          </button>
        </div>

        <div class="setting-row">
          <span class="setting-desc">${escapeHtml(t(lang, 'settings.notifLeague'))}</span>
          <button
            type="button"
            role="switch"
            aria-checked="${notif.weeklyLeagueSummary ? 'true' : 'false'}"
            class="toggle-btn"
            data-action="notif-pref"
            data-pref-key="weeklyLeagueSummary"
            data-pref-next="${notif.weeklyLeagueSummary ? 'false' : 'true'}"
            ${notif.enabled ? '' : 'disabled'}
          >
            <span class="toggle-thumb"></span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="setting-title">${escapeHtml(t(lang, 'settings.statsTitle'))}</div>
        <div class="stats-2col">
          <div class="stat-chip">
            <span class="stat-chip-label">${escapeHtml(t(lang, 'settings.statAlt'))}</span>
            <span class="stat-chip-value tabular">${escapeHtml(formatMeters(stats.totalAltitudeM, lang))}</span>
          </div>
          <div class="stat-chip">
            <span class="stat-chip-label">${escapeHtml(t(lang, 'settings.statSummits'))}</span>
            <span class="stat-chip-value tabular">${stats.totalSummits}</span>
          </div>
          <div class="stat-chip">
            <span class="stat-chip-label">${escapeHtml(t(lang, 'settings.statPerfects'))}</span>
            <span class="stat-chip-value tabular">${stats.totalPerfectGrabs}</span>
          </div>
          <div class="stat-chip">
            <span class="stat-chip-label">${escapeHtml(t(lang, 'settings.statJumps'))}</span>
            <span class="stat-chip-value tabular">${stats.totalJumps}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="setting-title">${escapeHtml(t(lang, 'settings.saveTitle'))}</div>
        <p class="peak-note">${escapeHtml(t(lang, 'settings.saveDesc'))}</p>
        <button type="button" class="btn btn-secondary" data-action="export-save">
          <span>${escapeHtml(t(lang, 'settings.exportSave'))}</span>
        </button>
      </div>
    `;
  }

  /* ===== LIGHTBOX DE POSTAL DESBLOQUEADA ===== */
  private renderPostcardLightbox(vm: ShellViewModel, mountainId: string): string {
    const lang = vm.save.language;
    const mountain = vm.mountains.find((m) => m.id === mountainId);
    if (!mountain) return '';

    const dataUrl = vm.getPostcardDataUrl?.(mountainId) ?? null;
    const grad = `linear-gradient(155deg, ${mountain.palette.skyTop}, ${mountain.palette.skyMid}, ${mountain.palette.rockBase})`;

    return `
      <div class="lightbox-backdrop" data-action="close-lightbox">
        <div class="lightbox-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(mountain.summitReward.postcardTitle)}">
          <div class="card-row">
            <div>
              <div class="peak-order">${escapeHtml(mountain.country)} · ${escapeHtml(formatMeters(mountain.summitElevationM, lang))}</div>
              <h3 class="peak-name">${escapeHtml(mountain.summitReward.postcardTitle)}</h3>
            </div>
            <button type="button" class="sheet-close-btn" data-action="close-lightbox-btn" aria-label="${escapeHtml(t(lang, 'collection.close'))}">
              ${ICON_CLOSE}
            </button>
          </div>

          ${
            dataUrl
              ? `<div class="summit-postcard-wrap">
                   <img class="summit-postcard-img" src="${escapeHtml(dataUrl)}" alt="${escapeHtml(mountain.summitReward.postcardTitle)}" />
                 </div>`
              : `<div class="lightbox-fallback-art" style="background: ${escapeHtml(grad)};">
                   <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.1em;">CIMAS · ${escapeHtml(mountain.coordinates)}</div>
                   <div>
                     <div style="font-size: 22px; font-weight: 900;">${escapeHtml(mountain.name)}</div>
                     <div style="font-size: 13px; opacity: 0.9;">"${escapeHtml(mountain.summitReward.postcardQuote)}"</div>
                   </div>
                 </div>`
          }

          <p class="peak-note">"${escapeHtml(mountain.summitReward.postcardQuote)}"</p>

          <div class="btn-row">
            ${
              dataUrl
                ? `<button type="button" class="btn btn-primary btn-sm" data-action="download-lightbox-postcard" data-mountain-id="${escapeHtml(mountain.id)}">
                     <span>${escapeHtml(t(lang, 'collection.downloadPostcard'))}</span>
                   </button>`
                : ''
            }
            <button type="button" class="btn btn-secondary btn-sm" data-action="close-lightbox-btn">
              <span>${escapeHtml(t(lang, 'collection.close'))}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /* ===== ENLACE DE EVENTOS ===== */
  private bindEvents(): void {
    if (!this.vm) return;
    const vm = this.vm;

    this.root.querySelectorAll('[data-nav-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = (el as HTMLElement).dataset.navTab as ShellTab;
        if (this.activeTab === target) {
          this.closeSheet();
        } else {
          this.openTab(target);
        }
      });
    });

    this.root
      .querySelector('[data-action="title-play"]')
      ?.addEventListener('click', () => {
        this.titleVisible = false;
        this.activeTab = null;
        this.render();
        this.actions.dismissTitleAndPlay();
      });

    this.root.querySelectorAll('[data-action="start-daily"]').forEach((el) => {
      el.addEventListener('click', () => {
        const id =
          (el as HTMLElement).dataset.mountainId || vm.dailyMountainId;
        this.titleVisible = false;
        this.activeTab = null;
        this.render();
        this.actions.startClimb(id, true);
      });
    });

    this.root.querySelectorAll('[data-action="start-peak"]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.mountainId;
        if (!id) return;
        this.titleVisible = false;
        this.activeTab = null;
        this.render();
        this.actions.startClimb(id, false);
      });
    });

    this.root
      .querySelectorAll('[data-action="toggle-peak-info"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const id = (el as HTMLElement).dataset.mountainId;
          if (!id) return;
          if (this.expandedPeakInfoIds.has(id)) {
            this.expandedPeakInfoIds.delete(id);
          } else {
            this.expandedPeakInfoIds.add(id);
          }
          this.render();
        });
      });

    this.root
      .querySelector('[data-action="close-sheet"]')
      ?.addEventListener('click', () => this.closeSheet());

    this.root
      .querySelector('[data-action="backdrop-close"]')
      ?.addEventListener('click', (ev) => {
        if (ev.target === ev.currentTarget) {
          this.closeSheet();
        }
      });

    this.root
      .querySelectorAll('[data-action="claim-mission"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const id = (el as HTMLElement).dataset.missionId;
          if (id) this.actions.claimMission(id);
        });
      });

    this.root
      .querySelectorAll('[data-action="claim-season"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const level = Number((el as HTMLElement).dataset.seasonLevel);
          if (Number.isFinite(level)) this.actions.claimSeason(level);
        });
      });

    this.root
      .querySelectorAll('[data-collection-subtab]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          this.collectionSubTab = (el as HTMLElement).dataset
            .collectionSubtab as CollectionSubTab;
          this.render();
        });
      });

    this.root.querySelectorAll('[data-shop-filter]').forEach((el) => {
      el.addEventListener('click', () => {
        this.shopFilter = (el as HTMLElement).dataset.shopFilter as
          | 'all'
          | CosmeticCategory;
        this.render();
      });
    });

    this.root
      .querySelectorAll('[data-action="buy-cosmetic"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const id = (el as HTMLElement).dataset.itemId;
          if (id) this.actions.buyCosmetic(id);
        });
      });

    this.root
      .querySelectorAll('[data-action="preview-cosmetic"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const id = (el as HTMLElement).dataset.itemId;
          const cat = (el as HTMLElement).dataset.itemCat as CosmeticCategory | undefined;
          if (id && cat) {
            this.shopPreviewIds[cat] = id;
            this.render();
          }
        });
      });

    this.root
      .querySelector('[data-action="reset-shop-preview"]')
      ?.addEventListener('click', () => {
        this.shopPreviewIds = {};
        this.render();
      });

    this.root
      .querySelectorAll('[data-action="equip-cosmetic"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const id = (el as HTMLElement).dataset.itemId;
          if (id) {
            this.shopPreviewIds = {};
            this.actions.equipCosmetic(id);
          }
        });
      });

    this.root
      .querySelector('[data-action="buy-remove-ads"]')
      ?.addEventListener('click', () => this.actions.buyRemoveAds());

    const ghostInput = this.root.querySelector(
      '[data-input="ghost-code"]'
    ) as HTMLInputElement | null;
    ghostInput?.addEventListener('input', () => {
      this.ghostInputDraft = ghostInput.value;
    });

    this.root
      .querySelector('[data-action="import-ghost"]')
      ?.addEventListener('click', () => {
        const code = (ghostInput?.value ?? this.ghostInputDraft).trim();
        if (!code) return;
        this.actions.importGhost(code);
        this.ghostInputDraft = '';
        if (ghostInput) ghostInput.value = '';
      });

    this.root
      .querySelectorAll('[data-action="preview-postcard"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          const id = (el as HTMLElement).dataset.mountainId;
          if (id) {
            this.previewPostcardMountainId = id;
            this.render();
          }
        });
      });

    this.root
      .querySelector('[data-action="close-lightbox"]')
      ?.addEventListener('click', (ev) => {
        if (ev.target === ev.currentTarget) {
          this.previewPostcardMountainId = null;
          this.render();
        }
      });

    this.root
      .querySelectorAll('[data-action="close-lightbox-btn"]')
      .forEach((el) => {
        el.addEventListener('click', () => {
          this.previewPostcardMountainId = null;
          this.render();
        });
      });

    this.root
      .querySelector('[data-action="download-lightbox-postcard"]')
      ?.addEventListener('click', () => {
        const id = this.previewPostcardMountainId;
        if (!id) return;
        const mountain = vm.mountains.find((m) => m.id === id);
        const dataUrl = vm.getPostcardDataUrl?.(id);
        if (!mountain || !dataUrl) return;
        const lang = vm.save.language;
        void shareImageOrDownload(
          dataUrl,
          `cimas-postal-${mountain.id}.png`,
          t(lang, 'share.summitTitle', { mountain: mountain.name }),
          `${mountain.name} (${mountain.summitElevationM} m) — CIMAS`
        );
      });

    // Ajustes
    const nameInput = this.root.querySelector(
      '[data-input="player-name"]'
    ) as HTMLInputElement | null;
    this.root
      .querySelector('[data-action="save-name"]')
      ?.addEventListener('click', () => {
        const trimmed = (nameInput?.value ?? '').trim();
        if (trimmed) this.actions.setPlayerName(trimmed);
      });

    this.root.querySelectorAll('[data-action="set-lang"]').forEach((el) => {
      el.addEventListener('click', () => {
        const nextLang = (el as HTMLElement).dataset.lang as Lang;
        if (nextLang === 'es' || nextLang === 'en') {
          this.actions.setLang(nextLang);
        }
      });
    });

    this.root
      .querySelector('[data-action="toggle-sound"]')
      ?.addEventListener('click', () => this.actions.toggleSound());

    this.root
      .querySelector('[data-action="toggle-haptics"]')
      ?.addEventListener('click', () => this.actions.toggleHaptics());

    this.root
      .querySelector('[data-action="toggle-notifications"]')
      ?.addEventListener('click', () => this.actions.toggleNotifications());

    this.root.querySelectorAll('[data-action="notif-pref"]').forEach((el) => {
      el.addEventListener('click', () => {
        const key = (el as HTMLElement).dataset.prefKey as NotificationPrefKey;
        const nextVal = (el as HTMLElement).dataset.prefNext === 'true';
        if (key) this.actions.updateNotificationPref(key, nextVal);
      });
    });

    this.root
      .querySelector('[data-action="export-save"]')
      ?.addEventListener('click', () => this.actions.exportSave());
  }
}
