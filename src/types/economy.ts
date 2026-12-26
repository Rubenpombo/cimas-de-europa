export type CosmeticCategory = 'outfit' | 'chalk' | 'gear' | 'flag';

export interface CosmeticItem {
  id: string;
  category: CosmeticCategory;
  name: string;
  nameEn: string;
  description: string;
  priceCoins: number;        // 0 if unlocked via gameplay/season/default
  unlockHint?: string;       // e.g. "Cumbre en Mont Blanc"
  rarity: 'classic' | 'alpine' | 'summit';
  // Purely visual properties — NEVER alters gameplay stats (zero P2W!)
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export type RewardedAdPlacement = 'post_run_coins' | 'checkpoint_rescue';

export interface AdResult {
  completed: boolean;
  simulated: boolean;
  reason?: string;
}

export interface AdProvider {
  readonly isSimulated: boolean;
  readonly providerName: string;
  isAvailable(placement: RewardedAdPlacement): boolean;
  showRewardedAd(
    placement: RewardedAdPlacement,
    onProgress?: (remainingSec: number) => void
  ): Promise<AdResult>;
}

export interface StoreProduct {
  id: 'remove_ads_once';
  title: string;
  description: string;
  priceDisplay: string;      // e.g. "2,99 €"
}

export interface PurchaseResult {
  success: boolean;
  simulated: boolean;
  productId: string;
  reason?: string;
}

export interface StoreProvider {
  readonly isSimulated: boolean;
  readonly providerName: string;
  getProducts(): StoreProduct[];
  purchase(productId: StoreProduct['id']): Promise<PurchaseResult>;
  restorePurchases(): Promise<string[]>;
}
