import { describe, expect, it, vi } from 'vitest';
import { CinematicController, getCuratedParkMotif } from '../src/core/cinematics';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import { createDefaultSave } from '../src/retention/storage';
import { COSMETIC_CATALOG } from '../src/economy/catalog';
import {
  renderClimberLoadoutStageSvg,
  renderCosmeticPreviewSvg,
} from '../src/ui/equipmentPreview';

describe('First-Time Curated Park Animations', () => {
  it('assigns a unique curated natural park animation motif to each of the 14 mountains', () => {
    const motifs = ALL_MOUNTAINS.map((m) => getCuratedParkMotif(m.id));
    expect(motifs.length).toBe(14);
    expect(new Set(motifs).size).toBe(14);
  });

  it('plays mountain intro ONLY the first time a mountain is explored and sweeps camera smoothly', () => {
    const save = createDefaultSave();
    const ctrl = new CinematicController();
    const teide = ALL_MOUNTAINS.find((m) => m.id === 'teide')!;
    const onDone = vi.fn();

    // First exploration triggers intro
    expect(ctrl.triggerMountainIntroIfFirst(teide, save, 'es', onDone)).toBe(true);
    expect(ctrl.isActive()).toBe(true);
    expect(save.seenMountainIntros).toContain('teide');

    const startOffset = ctrl.getCameraOffsetY();
    expect(startOffset).toBeGreaterThan(200);
    const rs = ctrl.getRenderState()!;
    expect(rs.motif).toBe('teide_cloudsea');
    expect(rs.parkName).toContain('Parque Nacional del Teide');
    expect(rs.parkName).toContain('UNESCO');

    // Stepping to completion lands camera cleanly at 0 and calls onDone
    ctrl.update(3.0);
    expect(ctrl.isActive()).toBe(false);
    expect(ctrl.getCameraOffsetY()).toBe(0);
    expect(onDone).toHaveBeenCalledTimes(1);

    // Second exploration of Teide MUST NOT repeat the intro
    expect(ctrl.triggerMountainIntroIfFirst(teide, save, 'es', onDone)).toBe(false);
    expect(ctrl.isActive()).toBe(false);
  });

  it('plays first-summit celebration ONLY on first summit per mountain and supports tap-to-skip', () => {
    const save = createDefaultSave();
    const ctrl = new CinematicController();
    const treCime = ALL_MOUNTAINS.find((m) => m.id === 'tre-cime')!;
    const onDone = vi.fn();

    expect(
      ctrl.triggerFirstSummitIfFirst(
        treCime,
        save,
        'es',
        treCime.summitReward.flagColors,
        onDone
      )
    ).toBe(true);
    expect(ctrl.getActiveKind()).toBe('first_summit');
    expect(ctrl.getRenderState()?.motif).toBe('dolomite_enrosadira');
    expect(save.seenMountainSummits).toContain('tre-cime');

    // Tap to skip completes immediately and invokes callback
    expect(ctrl.skip()).toBe(true);
    expect(ctrl.isActive()).toBe(false);
    expect(onDone).toHaveBeenCalledTimes(1);

    // Subsequent summits skip directly to postcard (returns false)
    expect(
      ctrl.triggerFirstSummitIfFirst(
        treCime,
        save,
        'es',
        treCime.summitReward.flagColors,
        onDone
      )
    ).toBe(false);
  });
});

describe('Store Equipment SVG Previews', () => {
  it('renders a distinct valid SVG equipment illustration for every item in the catalog', () => {
    for (const item of COSMETIC_CATALOG) {
      const svg = renderCosmeticPreviewSvg(item);
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
      expect(svg).toContain(item.primaryColor);
    }
  });

  it('renders the interactive full-climber fitting room stage using all 4 equipped/previewed items', () => {
    const outfit = COSMETIC_CATALOG.find((c) => c.id === 'outfit_dolomitas')!;
    const chalk = COSMETIC_CATALOG.find((c) => c.id === 'chalk_glacier')!;
    const gear = COSMETIC_CATALOG.find((c) => c.id === 'gear_ice')!;
    const flag = COSMETIC_CATALOG.find((c) => c.id === 'flag_iberia')!;

    const stageSvg = renderClimberLoadoutStageSvg(outfit, chalk, gear, flag);
    expect(stageSvg).toContain('<svg');
    expect(stageSvg).toContain(outfit.primaryColor);
    expect(stageSvg).toContain(chalk.primaryColor);
    expect(stageSvg).toContain(gear.primaryColor);
    expect(stageSvg).toContain(flag.primaryColor);
  });
});
