import {
  formatMeters,
  formatTime,
  getFallCauseLabel,
  t,
  type Lang,
} from '../i18n/strings';
import type { FallReport, SummitReport } from '../types/game';

export interface HudCallbacks {
  onPause(): void;
  onResume(): void;
  onRetryStart(): void;
  onRetryCheckpoint(): void;
  onRewardedRescue(): void;
  onRewardedDoubleCoins(): void;
  onNextMountain(): void;
  onOpenMenu(tab?: string): void;
  onShareFall(): void;
  onShareSummit(): void;
  onCopyGhost(): void;
  onToggleMute(): void;
}

export interface LiveHudParams {
  altitudeM: number;
  summitElevationM: number;
  progressPct: number;
  sectionName: string;
  nextGoalLabel: string;
  nextGoalDistM: number;
  combo: number;
  elapsedSec: number;
  isDaily: boolean;
  soundEnabled: boolean;
  lang: Lang;
}

const ICON_PAUSE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/></svg>`;
const ICON_SOUND_ON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`;
const ICON_SOUND_OFF = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
const ICON_SUMMIT_FLAG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 5h12l-3 4 3 4H5"/></svg>`;
const ICON_SHARE = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg>`;
const ICON_COPY = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const ICON_RETRY = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class HudController {
  private readonly hudRoot: HTMLElement;
  private readonly toastRoot: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private readonly liveWrap: HTMLDivElement;
  private readonly altValueEl: HTMLSpanElement;
  private readonly timerEl: HTMLSpanElement;
  private readonly dailyTagEl: HTMLSpanElement;
  private readonly goalTextEl: HTMLSpanElement;
  private readonly comboEl: HTMLSpanElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly pauseBtn: HTMLButtonElement;
  private readonly railEl: HTMLDivElement;
  private readonly railFillEl: HTMLDivElement;
  private readonly railMarkerEl: HTMLDivElement;
  private readonly railPctEl: HTMLSpanElement;
  private readonly sectionBannerEl: HTMLDivElement;
  private readonly sectionElevEl: HTMLSpanElement;
  private readonly sectionNameEl: HTMLSpanElement;

  private readonly overlaySlot: HTMLDivElement;
  private readonly adSlot: HTMLDivElement;

  private bannerTimer: number | null = null;
  private adInitialSec = 3;
  private lastLang: Lang = 'es';
  private lastSoundEnabled = true;

  // Caché para evitar escrituras redundantes en el DOM a 60 fps
  private cachedAltText = '';
  private cachedTimerText = '';
  private cachedGoalText = '';
  private cachedCombo = -1;
  private cachedPct = -1;
  private cachedIsDaily: boolean | null = null;
  private cachedSound: boolean | null = null;
  private cachedLang: Lang | null = null;

  private readonly handleKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape' && this.overlaySlot.dataset.overlay === 'pause') {
      ev.preventDefault();
      this.callbacks.onResume();
    }
  };

  constructor(
    hudRoot: HTMLElement,
    toastRoot: HTMLElement,
    callbacks: HudCallbacks
  ) {
    this.hudRoot = hudRoot;
    this.toastRoot = toastRoot;
    this.callbacks = callbacks;

    this.hudRoot.innerHTML = '';

    this.liveWrap = document.createElement('div');
    this.liveWrap.className = 'hud-live is-dimmed';
    this.liveWrap.innerHTML = `
      <div class="hud-topbar">
        <div class="hud-metrics">
          <div class="hud-alt-row">
            <span class="hud-alt-value tabular" data-hud="alt">0 m</span>
            <span class="hud-timer tabular" data-hud="timer">0:00.0</span>
            <span class="hud-daily-tag is-hidden" data-hud="daily">DIARIO</span>
          </div>
          <div class="hud-sub-row">
            <span class="hud-goal-pill">
              <span class="hud-goal-dot" aria-hidden="true"></span>
              <span data-hud="goal">—</span>
            </span>
            <span class="hud-combo-badge tabular is-empty" data-hud="combo">x2</span>
          </div>
        </div>
        <div class="hud-actions">
          <button type="button" class="hud-icon-btn" data-hud="mute" aria-label="Silenciar audio">${ICON_SOUND_ON}</button>
          <button type="button" class="hud-icon-btn" data-hud="pause" aria-label="Pausar">${ICON_PAUSE}</button>
        </div>
      </div>
      <div class="hud-rail" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <span class="hud-rail-summit-icon">${ICON_SUMMIT_FLAG}</span>
        <div class="hud-rail-track">
          <div class="hud-rail-fill" data-hud="rail-fill"></div>
          <div class="hud-rail-marker" data-hud="rail-marker"></div>
        </div>
        <span class="hud-rail-pct tabular" data-hud="rail-pct">0%</span>
      </div>
      <div class="hud-section-banner" data-hud="section-banner" aria-live="polite">
        <span class="hud-section-elev tabular" data-hud="section-elev"></span>
        <span class="hud-section-name" data-hud="section-name"></span>
      </div>
    `;

    this.overlaySlot = document.createElement('div');
    this.overlaySlot.dataset.overlay = 'none';

    this.adSlot = document.createElement('div');
    this.adSlot.dataset.ad = 'none';

    this.hudRoot.appendChild(this.liveWrap);
    this.hudRoot.appendChild(this.overlaySlot);
    this.hudRoot.appendChild(this.adSlot);

    this.altValueEl = this.liveWrap.querySelector('[data-hud="alt"]') as HTMLSpanElement;
    this.timerEl = this.liveWrap.querySelector('[data-hud="timer"]') as HTMLSpanElement;
    this.dailyTagEl = this.liveWrap.querySelector('[data-hud="daily"]') as HTMLSpanElement;
    this.goalTextEl = this.liveWrap.querySelector('[data-hud="goal"]') as HTMLSpanElement;
    this.comboEl = this.liveWrap.querySelector('[data-hud="combo"]') as HTMLSpanElement;
    this.muteBtn = this.liveWrap.querySelector('[data-hud="mute"]') as HTMLButtonElement;
    this.pauseBtn = this.liveWrap.querySelector('[data-hud="pause"]') as HTMLButtonElement;
    this.railEl = this.liveWrap.querySelector('.hud-rail') as HTMLDivElement;
    this.railFillEl = this.liveWrap.querySelector('[data-hud="rail-fill"]') as HTMLDivElement;
    this.railMarkerEl = this.liveWrap.querySelector('[data-hud="rail-marker"]') as HTMLDivElement;
    this.railPctEl = this.liveWrap.querySelector('[data-hud="rail-pct"]') as HTMLSpanElement;
    this.sectionBannerEl = this.liveWrap.querySelector('[data-hud="section-banner"]') as HTMLDivElement;
    this.sectionElevEl = this.liveWrap.querySelector('[data-hud="section-elev"]') as HTMLSpanElement;
    this.sectionNameEl = this.liveWrap.querySelector('[data-hud="section-name"]') as HTMLSpanElement;

    this.muteBtn.addEventListener('click', () => this.callbacks.onToggleMute());
    this.pauseBtn.addEventListener('click', () => this.callbacks.onPause());
    window.addEventListener('keydown', this.handleKeyDown);
  }

  public setHudVisible(visible: boolean): void {
    this.liveWrap.classList.toggle('is-dimmed', !visible);
  }

  public setLanguage(lang: Lang, soundEnabled = this.lastSoundEnabled): void {
    this.lastLang = lang;
    this.lastSoundEnabled = soundEnabled;
    this.cachedLang = lang;
    this.cachedSound = soundEnabled;
    this.muteBtn.innerHTML = soundEnabled ? ICON_SOUND_ON : ICON_SOUND_OFF;
    this.muteBtn.setAttribute(
      'aria-label',
      t(lang, soundEnabled ? 'hud.mute' : 'hud.unmute')
    );
    this.pauseBtn.setAttribute('aria-label', t(lang, 'hud.pause'));
    this.dailyTagEl.textContent = t(lang, 'hud.dailyBadge');
    const pct = this.cachedPct >= 0 ? this.cachedPct : 0;
    this.railEl.setAttribute('aria-label', t(lang, 'hud.progressAria', { pct }));
    if (this.cachedCombo >= 2) {
      this.comboEl.textContent = t(lang, 'hud.combo', {
        combo: this.cachedCombo,
      });
    }
  }

  public updateLiveHud(params: LiveHudParams): void {
    const langChanged = params.lang !== this.cachedLang;
    this.lastLang = params.lang;
    this.lastSoundEnabled = params.soundEnabled;

    const altRounded = Math.max(0, Math.round(params.altitudeM));
    const altText = formatMeters(altRounded, params.lang);
    if (altText !== this.cachedAltText) {
      this.cachedAltText = altText;
      this.altValueEl.textContent = altText;
    }

    const timerText = formatTime(params.elapsedSec);
    if (timerText !== this.cachedTimerText) {
      this.cachedTimerText = timerText;
      this.timerEl.textContent = timerText;
    }

    const distRounded = Math.max(0, Math.round(params.nextGoalDistM));
    const rawLabel = params.nextGoalLabel || params.sectionName;
    const shortLabel = rawLabel.length > 22 ? `${rawLabel.slice(0, 21)}…` : rawLabel;
    const goalText = params.nextGoalLabel
      ? t(params.lang, 'hud.nextGoal', {
          label: shortLabel,
          m: distRounded,
        })
      : shortLabel;
    if (goalText !== this.cachedGoalText) {
      this.cachedGoalText = goalText;
      this.goalTextEl.textContent = goalText;
    }

    if (params.combo !== this.cachedCombo || langChanged) {
      this.cachedCombo = params.combo;
      if (params.combo >= 2) {
        this.comboEl.textContent = t(params.lang, 'hud.combo', {
          combo: params.combo,
        });
        this.comboEl.classList.remove('is-empty');
      } else {
        this.comboEl.classList.add('is-empty');
      }
    }

    const pct = Math.max(0, Math.min(100, Math.round(params.progressPct)));
    if (pct !== this.cachedPct || langChanged) {
      this.cachedPct = pct;
      this.railFillEl.style.height = `${pct}%`;
      this.railMarkerEl.style.bottom = `${pct}%`;
      this.railPctEl.textContent = `${pct}%`;
      this.railEl.setAttribute('aria-valuenow', String(pct));
      this.railEl.setAttribute(
        'aria-label',
        t(params.lang, 'hud.progressAria', { pct })
      );
    }

    if (params.isDaily !== this.cachedIsDaily || langChanged) {
      this.cachedIsDaily = params.isDaily;
      this.dailyTagEl.textContent = t(params.lang, 'hud.dailyBadge');
      this.dailyTagEl.classList.toggle('is-hidden', !params.isDaily);
    }

    if (params.soundEnabled !== this.cachedSound || langChanged) {
      this.cachedSound = params.soundEnabled;
      this.muteBtn.innerHTML = params.soundEnabled ? ICON_SOUND_ON : ICON_SOUND_OFF;
      this.muteBtn.setAttribute(
        'aria-label',
        t(params.lang, params.soundEnabled ? 'hud.mute' : 'hud.unmute')
      );
    }

    if (langChanged) {
      this.cachedLang = params.lang;
      this.pauseBtn.setAttribute('aria-label', t(params.lang, 'hud.pause'));
    }
  }

  public showSectionBanner(sectionName: string, elevationM: number): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
    this.sectionElevEl.textContent = t(this.lastLang, 'hud.sectionEntered', {
      elevation: Math.round(elevationM),
    });
    this.sectionNameEl.textContent = sectionName;
    this.sectionBannerEl.classList.add('is-visible');

    this.bannerTimer = window.setTimeout(() => {
      this.sectionBannerEl.classList.remove('is-visible');
      this.bannerTimer = null;
    }, 2400);
  }

  public showToast(
    text: string,
    tone: 'info' | 'gold' | 'warn' = 'info'
  ): void {
    const item = document.createElement('div');
    item.className = `toast-item tone-${tone}`;
    item.textContent = text;
    this.toastRoot.appendChild(item);

    // Mantener como máximo 3 toasts visibles para no tapar la pared
    while (this.toastRoot.children.length > 3) {
      this.toastRoot.firstElementChild?.remove();
    }

    window.setTimeout(() => {
      item.classList.add('is-leaving');
      window.setTimeout(() => item.remove(), 200);
    }, 2300);
  }

  public showFallOverlay(
    report: FallReport,
    fallCardDataUrl: string,
    canWatchAd: boolean,
    lang: Lang
  ): void {
    this.lastLang = lang;
    const causeLabel = getFallCauseLabel(report.cause, lang);
    const pct = Math.max(0, Math.min(100, Math.round(report.progressPct)));
    const showRescue = report.canRewardedRescue && canWatchAd;

    this.overlaySlot.dataset.overlay = 'fall';
    this.overlaySlot.innerHTML = `
      <div class="hud-overlay" role="dialog" aria-modal="true" aria-label="${escapeHtml(t(lang, 'fall.title'))}">
        <div class="overlay-card">
          <div class="overlay-head">
            <div>
              <div class="overlay-kicker">${escapeHtml(causeLabel)}</div>
              <h2 class="overlay-title">${escapeHtml(report.mountainName)}</h2>
              <p class="overlay-subtitle">${escapeHtml(report.sectionName)}</p>
            </div>
            <span class="chip chip--coral tabular">${pct}%</span>
          </div>

          ${
            fallCardDataUrl
              ? `<div class="fall-preview-wrap">
                   <img class="fall-preview-img" src="${escapeHtml(fallCardDataUrl)}" alt="${escapeHtml(t(lang, 'fall.title'))}" />
                 </div>`
              : ''
          }

          <div class="overlay-stats-grid">
            <div class="stat-chip">
              <span class="stat-chip-label">${escapeHtml(t(lang, 'fall.altitudeReached'))}</span>
              <span class="stat-chip-value tabular">${escapeHtml(formatMeters(report.altitudeM, lang))}</span>
            </div>
            <div class="stat-chip">
              <span class="stat-chip-label">${escapeHtml(t(lang, 'fall.time'))}</span>
              <span class="stat-chip-value tabular">${escapeHtml(formatTime(report.timeSec))}</span>
            </div>
            <div class="stat-chip">
              <span class="stat-chip-label">${escapeHtml(t(lang, 'fall.perfects'))}</span>
              <span class="stat-chip-value tabular">${report.perfectGrabs}</span>
            </div>
          </div>

          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-primary--hero" data-action="retry-start">
              ${ICON_RETRY}
              <span>${escapeHtml(t(lang, 'fall.retry'))}</span>
            </button>

            ${
              report.canCheckpointRespawn
                ? `<button type="button" class="btn btn-accent" data-action="retry-checkpoint">
                     <span>${escapeHtml(t(lang, 'fall.checkpoint'))}</span>
                   </button>`
                : ''
            }

            ${
              showRescue
                ? `<button type="button" class="btn btn-emerald" data-action="rewarded-rescue">
                     <span>
                       ${escapeHtml(t(lang, 'fall.rescueAd'))}
                       <span class="btn-hint">${escapeHtml(t(lang, 'fall.rescueAdHint'))}</span>
                     </span>
                   </button>`
                : ''
            }

            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="share-fall">
                ${ICON_SHARE}
                <span>${escapeHtml(t(lang, 'fall.share'))}</span>
              </button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="open-peaks">
                <span>${escapeHtml(t(lang, 'fall.menu'))}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindOverlayClick('[data-action="retry-start"]', () => {
      this.hideOverlays();
      this.callbacks.onRetryStart();
    });
    this.bindOverlayClick('[data-action="retry-checkpoint"]', () => {
      this.hideOverlays();
      this.callbacks.onRetryCheckpoint();
    });
    this.bindOverlayClick('[data-action="rewarded-rescue"]', () => {
      this.callbacks.onRewardedRescue();
    });
    this.bindOverlayClick('[data-action="share-fall"]', () => {
      this.callbacks.onShareFall();
    });
    this.bindOverlayClick('[data-action="open-peaks"]', () => {
      this.hideOverlays();
      this.callbacks.onOpenMenu('peaks');
    });
  }

  public showSummitOverlay(
    report: SummitReport,
    _postcardDataUrl: string,
    canDoubleCoinsAd: boolean,
    hasNextMountain: boolean,
    lang: Lang,
    vistaSubtitle?: string
  ): void {
    this.lastLang = lang;

    this.overlaySlot.dataset.overlay = 'summit';
    this.overlaySlot.innerHTML = `
      <div class="hud-overlay hud-overlay--summit" role="dialog" aria-modal="true" aria-label="${escapeHtml(t(lang, 'summit.title'))}">
        <header class="summit-glass-header">
          <div class="overlay-head">
            <div>
              <div class="overlay-kicker overlay-kicker--gold">
                ${escapeHtml(report.isDaily ? t(lang, 'summit.dailyComplete') : t(lang, 'summit.title'))}
              </div>
              <h2 class="overlay-title">${escapeHtml(report.mountainName)}</h2>
              <p class="overlay-subtitle tabular">
                ${escapeHtml(formatMeters(report.summitElevationM, lang))}
                ${
                  report.previousBestSec !== null
                    ? ` · ${escapeHtml(t(lang, 'summit.prevBest', { time: formatTime(report.previousBestSec) }))}`
                    : ''
                }
              </p>
            </div>
            ${
              report.isNewRecord
                ? `<span class="record-badge">${escapeHtml(t(lang, 'summit.newRecord'))}</span>`
                : ''
            }
          </div>
          ${
            vistaSubtitle
              ? `<p class="summit-vista-caption">${escapeHtml(vistaSubtitle)}</p>`
              : ''
          }
        </header>

        <div class="summit-vista-spacer" aria-hidden="true"></div>

        <section class="summit-glass-panel">
          <div class="overlay-stats-grid">
            <div class="stat-chip stat-chip--glass">
              <span class="stat-chip-label">${escapeHtml(t(lang, 'summit.time'))}</span>
              <span class="stat-chip-value tabular">${escapeHtml(formatTime(report.timeSec))}</span>
            </div>
            <div class="stat-chip stat-chip--glass">
              <span class="stat-chip-label">${escapeHtml(t(lang, 'summit.falls'))}</span>
              <span class="stat-chip-value tabular">${report.falls}</span>
            </div>
            <div class="stat-chip stat-chip--glass">
              <span class="stat-chip-label">${escapeHtml(t(lang, 'summit.perfects'))}</span>
              <span class="stat-chip-value tabular">${report.perfectGrabs}</span>
            </div>
          </div>

          <div class="reward-strip">
            <span class="reward-pill tabular">${escapeHtml(t(lang, 'summit.coins', { n: report.coinsEarned }))}</span>
            <span class="reward-pill reward-pill--cyan tabular">${escapeHtml(t(lang, 'summit.leaguePts', { n: report.leaguePointsEarned }))}</span>
            <span class="reward-pill reward-pill--emerald tabular">${escapeHtml(t(lang, 'summit.seasonXp', { n: report.seasonXpEarned }))}</span>
            ${
              report.collectiblesFound.length > 0
                ? `<span class="chip chip--gold tabular">${escapeHtml(t(lang, 'summit.collectibles', { n: report.collectiblesFound.length }))}</span>`
                : ''
            }
            ${
              report.faunaSpotted.length > 0
                ? `<span class="chip chip--emerald tabular">${escapeHtml(t(lang, 'summit.fauna', { n: report.faunaSpotted.length }))}</span>`
                : ''
            }
          </div>

          <div class="btn-stack">
            ${
              canDoubleCoinsAd && report.coinsEarned > 0
                ? `<button type="button" class="btn btn-emerald btn-sm" data-action="double-coins">
                     <span>${escapeHtml(t(lang, 'summit.doubleCoinsAd', { n: report.coinsEarned }))}</span>
                   </button>`
                : ''
            }

            <div class="btn-row">
              <button type="button" class="btn btn-accent btn-sm" data-action="share-summit">
                ${ICON_SHARE}
                <span>${escapeHtml(t(lang, 'summit.sharePostcard'))}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="copy-ghost">
                ${ICON_COPY}
                <span>${escapeHtml(t(lang, 'summit.copyGhost'))}</span>
              </button>
            </div>

            ${
              hasNextMountain
                ? `<button type="button" class="btn btn-primary btn-primary--hero" data-action="next-mountain">
                     <span>${escapeHtml(t(lang, 'summit.nextPeak'))}</span>
                     ${ICON_ARROW_RIGHT}
                   </button>`
                : `<button type="button" class="btn btn-primary btn-primary--hero" data-action="open-peaks">
                     <span>${escapeHtml(t(lang, 'summit.allPeaks'))}</span>
                   </button>`
            }

            <div class="btn-row">
              <button type="button" class="btn btn-ghost btn-sm" data-action="retry-start">
                <span>${escapeHtml(t(lang, 'summit.retry'))}</span>
              </button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="open-peaks">
                <span>${escapeHtml(t(lang, 'summit.allPeaks'))}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    `;

    this.bindOverlayClick('[data-action="double-coins"]', () => {
      this.callbacks.onRewardedDoubleCoins();
    });
    this.bindOverlayClick('[data-action="share-summit"]', () => {
      this.callbacks.onShareSummit();
    });
    this.bindOverlayClick('[data-action="copy-ghost"]', () => {
      this.callbacks.onCopyGhost();
    });
    this.bindOverlayClick('[data-action="next-mountain"]', () => {
      this.hideOverlays();
      this.callbacks.onNextMountain();
    });
    this.bindOverlayClick('[data-action="retry-start"]', () => {
      this.hideOverlays();
      this.callbacks.onRetryStart();
    });
    this.bindOverlayClick('[data-action="open-peaks"]', () => {
      this.hideOverlays();
      this.callbacks.onOpenMenu('peaks');
    });
  }

  public markDoubleCoinsClaimed(lang: Lang = this.lastLang): void {
    const btn = this.overlaySlot.querySelector(
      '[data-action="double-coins"]'
    ) as HTMLButtonElement | null;
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = t(lang, 'summit.doubleCoinsClaimed');
  }

  public showPauseOverlay(
    mountainName: string,
    lang: Lang,
    hasCheckpoint = true
  ): void {
    this.lastLang = lang;
    this.overlaySlot.dataset.overlay = 'pause';
    this.overlaySlot.innerHTML = `
      <div class="hud-overlay hud-overlay--center" role="dialog" aria-modal="true" aria-label="${escapeHtml(t(lang, 'pause.title'))}">
        <div class="overlay-card">
          <div class="overlay-head">
            <div>
              <div class="overlay-kicker overlay-kicker--gold">${escapeHtml(t(lang, 'pause.title'))}</div>
              <h2 class="overlay-title">${escapeHtml(mountainName)}</h2>
            </div>
          </div>
          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-primary--hero" data-action="resume">
              <span>${escapeHtml(t(lang, 'pause.resume'))}</span>
            </button>
            ${
              hasCheckpoint
                ? `<button type="button" class="btn btn-secondary" data-action="retry-checkpoint">
                     <span>${escapeHtml(t(lang, 'pause.retryCheckpoint'))}</span>
                   </button>`
                : ''
            }
            <button type="button" class="btn btn-secondary" data-action="retry-start">
              <span>${escapeHtml(t(lang, 'pause.retryStart'))}</span>
            </button>
            <button type="button" class="btn btn-ghost" data-action="toggle-mute">
              <span>${escapeHtml(t(lang, this.lastSoundEnabled ? 'pause.soundOn' : 'pause.soundOff'))}</span>
            </button>
            <button type="button" class="btn btn-ghost" data-action="open-peaks">
              <span>${escapeHtml(t(lang, 'pause.backMenu'))}</span>
            </button>
          </div>
        </div>
      </div>
    `;

    this.bindOverlayClick('[data-action="resume"]', () => {
      this.hideOverlays();
      this.callbacks.onResume();
    });
    this.bindOverlayClick('[data-action="retry-checkpoint"]', () => {
      this.hideOverlays();
      this.callbacks.onRetryCheckpoint();
    });
    this.bindOverlayClick('[data-action="retry-start"]', () => {
      this.hideOverlays();
      this.callbacks.onRetryStart();
    });
    this.bindOverlayClick('[data-action="toggle-mute"]', () => {
      this.callbacks.onToggleMute();
      this.lastSoundEnabled = !this.lastSoundEnabled;
      const btn = this.overlaySlot.querySelector('[data-action="toggle-mute"] span');
      if (btn) {
        btn.textContent = t(
          lang,
          this.lastSoundEnabled ? 'pause.soundOn' : 'pause.soundOff'
        );
      }
    });
    this.bindOverlayClick('[data-action="open-peaks"]', () => {
      this.hideOverlays();
      this.callbacks.onOpenMenu('peaks');
    });
  }

  public hideOverlays(): void {
    this.overlaySlot.dataset.overlay = 'none';
    this.overlaySlot.innerHTML = '';
  }

  public showSimulatedAdOverlay(
    placementLabel: string,
    remainingSec: number,
    lang: Lang
  ): void {
    this.lastLang = lang;
    const clamped = Math.max(0, remainingSec);
    if (this.adSlot.dataset.ad !== 'open') {
      this.adInitialSec = Math.max(clamped, 3);
      this.adSlot.dataset.ad = 'open';
      this.adSlot.innerHTML = `
        <div class="hud-overlay hud-overlay--center" role="dialog" aria-modal="true" aria-label="${escapeHtml(t(lang, 'ad.badge'))}">
          <div class="overlay-card ad-modal-card">
            <span class="ad-badge">${escapeHtml(t(lang, 'ad.badge'))}</span>
            <h2 class="overlay-title" data-ad="label">${escapeHtml(placementLabel)}</h2>
            <div class="ad-progress-track">
              <div class="ad-progress-fill" data-ad="bar" style="width: 0%"></div>
            </div>
            <p class="overlay-subtitle tabular" data-ad="countdown"></p>
            <p class="ad-notice">${escapeHtml(t(lang, 'ad.notice'))}</p>
          </div>
        </div>
      `;
    }

    const total = Math.max(this.adInitialSec, 0.1);
    const pct = Math.max(0, Math.min(100, ((total - clamped) / total) * 100));
    const labelEl = this.adSlot.querySelector('[data-ad="label"]');
    const barEl = this.adSlot.querySelector('[data-ad="bar"]') as HTMLDivElement | null;
    const countdownEl = this.adSlot.querySelector('[data-ad="countdown"]');

    if (labelEl) labelEl.textContent = placementLabel;
    if (barEl) barEl.style.width = `${pct.toFixed(1)}%`;
    if (countdownEl) {
      countdownEl.textContent =
        clamped > 0.05
          ? t(lang, 'ad.remaining', { sec: Math.ceil(clamped) })
          : t(lang, 'ad.completing');
    }
  }

  public hideSimulatedAdOverlay(): void {
    this.adSlot.dataset.ad = 'none';
    this.adSlot.innerHTML = '';
  }

  public destroy(): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    this.hudRoot.innerHTML = '';
  }

  private bindOverlayClick(selector: string, handler: () => void): void {
    const el = this.overlaySlot.querySelector(selector);
    if (el) {
      el.addEventListener('click', handler);
    }
  }
}
