import type { SaveData } from '../types/retention';
import { getCosmeticById } from './catalog';

export interface PurchaseCosmeticResult {
  ok: boolean;
  reason?: string;
}

export interface RunCoinsParams {
  summited: boolean;
  progressPct: number;
  perfectGrabs: number;
  nearMisses: number;
  difficulty: number;
  isFirstSummit: boolean;
  isDaily: boolean;
}

export function purchaseCosmetic(save: SaveData, itemId: string): PurchaseCosmeticResult {
  const item = getCosmeticById(itemId);
  if (!item) {
    return { ok: false, reason: 'Artículo no encontrado.' };
  }

  const alreadyOwned =
    save.ownedItemIds.includes(itemId) ||
    (item.category === 'flag' && save.unlockedFlags.includes(itemId));
  if (alreadyOwned) {
    return { ok: false, reason: 'Ya tienes este artículo.' };
  }

  if (item.priceCoins <= 0 && item.unlockHint) {
    return { ok: false, reason: `Se desbloquea jugando: ${item.unlockHint}.` };
  }

  if (save.coins < item.priceCoins) {
    return { ok: false, reason: 'No tienes suficientes monedas.' };
  }

  save.coins -= item.priceCoins;
  save.ownedItemIds.push(itemId);
  if (item.category === 'flag' && !save.unlockedFlags.includes(itemId)) {
    save.unlockedFlags.push(itemId);
  }

  return { ok: true };
}

export function equipCosmetic(save: SaveData, itemId: string): boolean {
  const item = getCosmeticById(itemId);

  if (item) {
    const owned =
      save.ownedItemIds.includes(itemId) ||
      (item.category === 'flag' && save.unlockedFlags.includes(itemId));
    if (!owned) {
      return false;
    }

    switch (item.category) {
      case 'outfit':
        save.equippedOutfitId = itemId;
        return true;
      case 'chalk':
        save.equippedChalkId = itemId;
        return true;
      case 'gear':
        save.equippedGearId = itemId;
        return true;
      case 'flag':
        save.equippedFlagId = itemId;
        return true;
      default:
        return false;
    }
  }

  // Permite equipar banderines dinámicos desbloqueados al coronar montañas
  if (save.unlockedFlags.includes(itemId)) {
    save.equippedFlagId = itemId;
    return true;
  }

  return false;
}

export function calculateRunCoins(params: RunCoinsParams): number {
  const clampedPct = Math.max(0, Math.min(100, params.progressPct));
  const difficulty = Math.max(1, Math.min(5, Math.round(params.difficulty)));
  const perfectGrabs = Math.max(0, Math.floor(params.perfectGrabs));
  const nearMisses = Math.max(0, Math.floor(params.nearMisses));

  // Recompensa justa y generosa sin muros de farmeo ni energía limitada
  let baseCoins = Math.round((clampedPct / 100) * (18 + difficulty * 6));
  if (clampedPct >= 10 && baseCoins < 6) {
    baseCoins = 6;
  }

  const summitBonus = params.summited ? 25 + difficulty * 12 : 0;
  const firstSummitBonus = params.summited && params.isFirstSummit ? 40 + difficulty * 10 : 0;
  const dailyBonus = params.isDaily ? (params.summited ? 45 : 15) : 0;
  const skillBonus = Math.min(perfectGrabs, 25) * 3 + Math.min(nearMisses, 15) * 4;

  return Math.max(0, Math.round(baseCoins + summitBonus + firstSummitBonus + dailyBonus + skillBonus));
}
