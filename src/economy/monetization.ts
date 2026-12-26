import type {
  AdProvider,
  AdResult,
  PurchaseResult,
  RewardedAdPlacement,
  StoreProduct,
  StoreProvider,
} from '../types/economy';
import type { SaveData } from '../types/retention';
import { getUtcDateKey } from '../retention/storage';

// Límite diario ético para evitar saturación de anuncios opcionales
export const MAX_REWARDED_ADS_PER_DAY = 6;

const REMOVE_ADS_PRODUCT: StoreProduct = {
  id: 'remove_ads_once',
  title: 'Sin Anuncios — Compra única',
  description:
    'Elimina para siempre las ofertas de anuncios opcionales en CIMAS y apoya al estudio. Sin suscripciones, sin cajas de botín ni ventajas jugables.',
  priceDisplay: '2,99 €',
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export class SimulatedAdProvider implements AdProvider {
  readonly isSimulated = true;
  readonly providerName = 'SimulatedAdSDK (ready for AdMob / Unity Ads)';

  private readonly durationSec: number;
  private readonly stepMs: number;

  constructor(durationSec = 3, stepMs = 1000) {
    this.durationSec = Math.max(1, Math.floor(durationSec));
    this.stepMs = Math.max(0, Math.floor(stepMs));
  }

  isAvailable(_placement: RewardedAdPlacement): boolean {
    return true;
  }

  async showRewardedAd(
    _placement: RewardedAdPlacement,
    onProgress?: (remainingSec: number) => void
  ): Promise<AdResult> {
    for (let remaining = this.durationSec; remaining > 0; remaining--) {
      onProgress?.(remaining);
      if (this.stepMs > 0) {
        await sleep(this.stepMs);
      }
    }
    onProgress?.(0);

    return {
      completed: true,
      simulated: true,
    };
  }
}

export class SimulatedStoreProvider implements StoreProvider {
  readonly isSimulated = true;
  readonly providerName = 'SimulatedStoreSDK (ready for Google Play Billing / StoreKit)';

  private readonly purchasedIds = new Set<string>();

  getProducts(): StoreProduct[] {
    return [{ ...REMOVE_ADS_PRODUCT }];
  }

  async purchase(productId: StoreProduct['id']): Promise<PurchaseResult> {
    if (productId !== REMOVE_ADS_PRODUCT.id) {
      return {
        success: false,
        simulated: true,
        productId,
        reason: 'Producto no disponible.',
      };
    }

    this.purchasedIds.add(productId);
    return {
      success: true,
      simulated: true,
      productId,
    };
  }

  async restorePurchases(): Promise<string[]> {
    return Array.from(this.purchasedIds);
  }
}

export function canShowRewardedAd(
  save: SaveData,
  dateKey: string = getUtcDateKey()
): boolean {
  if (save.adFreePurchased) {
    return false;
  }
  if (save.rewardedAdsDateKey !== dateKey) {
    return true;
  }
  return save.rewardedAdsWatchedToday < MAX_REWARDED_ADS_PER_DAY;
}

export function recordRewardedAdWatched(save: SaveData, dateKey: string): void {
  if (save.rewardedAdsDateKey !== dateKey) {
    save.rewardedAdsDateKey = dateKey;
    save.rewardedAdsWatchedToday = 1;
    return;
  }
  save.rewardedAdsWatchedToday += 1;
}
