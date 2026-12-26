import { describe, expect, it } from 'vitest';
import { COSMETIC_CATALOG } from '../src/economy/catalog';
import { calculateRunCoins, equipCosmetic, purchaseCosmetic } from '../src/economy/shop';
import {
  MAX_REWARDED_ADS_PER_DAY,
  SimulatedAdProvider,
  SimulatedStoreProvider,
  canShowRewardedAd,
  recordRewardedAdWatched,
} from '../src/economy/monetization';
import { createDefaultSave } from '../src/retention/storage';

describe('Ethical Economy & Monetization (Zero P2W)', () => {
  it('offers purely cosmetic items with zero gameplay stats or loot boxes', () => {
    expect(COSMETIC_CATALOG.length).toBeGreaterThanOrEqual(20);
    for (const item of COSMETIC_CATALOG) {
      // Strictly visual properties only — never stamina, speed, grip, or lootbox fields
      const keys = Object.keys(item);
      expect(keys).not.toContain('staminaBonus');
      expect(keys).not.toContain('gripBonus');
      expect(keys).not.toContain('speedBonus');
      expect(keys).not.toContain('dropRate');
      expect(['outfit', 'chalk', 'gear', 'flag']).toContain(item.category);
    }
  });

  it('allows purchasing and equipping cosmetics cleanly with earned coins', () => {
    const save = createDefaultSave();
    const buyable = COSMETIC_CATALOG.find((i) => i.priceCoins > 0 && !save.ownedItemIds.includes(i.id));
    expect(buyable).toBeDefined();

    save.coins = buyable!.priceCoins - 1;
    expect(purchaseCosmetic(save, buyable!.id).ok).toBe(false);

    save.coins = buyable!.priceCoins + 25;
    expect(purchaseCosmetic(save, buyable!.id).ok).toBe(true);
    expect(save.coins).toBe(25);
    expect(save.ownedItemIds).toContain(buyable!.id);
    expect(equipCosmetic(save, buyable!.id)).toBe(true);
  });

  it('rewards runs fairly without energy timers', () => {
    const summitCoins = calculateRunCoins({
      summited: true,
      progressPct: 100,
      perfectGrabs: 8,
      nearMisses: 2,
      difficulty: 3,
      isFirstSummit: true,
      isDaily: false,
    });
    const fallCoins = calculateRunCoins({
      summited: false,
      progressPct: 50,
      perfectGrabs: 3,
      nearMisses: 1,
      difficulty: 3,
      isFirstSummit: false,
      isDaily: false,
    });
    expect(summitCoins).toBeGreaterThan(fallCoins);
    expect(fallCoins).toBeGreaterThan(10);
  });

  it('caps optional rewarded ads per day and permanently disables them upon one-time ad removal', async () => {
    const save = createDefaultSave();
    const dateKey = '2026-12-25';
    const adProvider = new SimulatedAdProvider(1, 0);
    expect(adProvider.isSimulated).toBe(true);

    for (let i = 0; i < MAX_REWARDED_ADS_PER_DAY; i++) {
      expect(canShowRewardedAd(save, dateKey)).toBe(true);
      const res = await adProvider.showRewardedAd('post_run_coins');
      expect(res.completed).toBe(true);
      recordRewardedAdWatched(save, dateKey);
    }
    expect(canShowRewardedAd(save, dateKey)).toBe(false);

    // Next day resets cap
    expect(canShowRewardedAd(save, '2026-12-26')).toBe(true);

    // One-time ad removal disables ads forever
    const store = new SimulatedStoreProvider();
    const purchase = await store.purchase('remove_ads_once');
    expect(purchase.success).toBe(true);
    save.adFreePurchased = true;
    expect(canShowRewardedAd(save, '2026-12-26')).toBe(false);
  });
});
