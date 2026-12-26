import type { MountainDefinition } from '../types/mountain';
import type { SaveData } from '../types/retention';
import { getCosmeticsByCategory } from '../economy/catalog';

export interface CollectionBucketSummary {
  unlocked: number;
  total: number;
  pct: number;
}

export interface CollectionSummary {
  postcards: CollectionBucketSummary;
  flags: CollectionBucketSummary;
  fauna: CollectionBucketSummary;
  relics: CollectionBucketSummary;
  gear: CollectionBucketSummary;
  outfits: CollectionBucketSummary;
  chalk: CollectionBucketSummary;
  overall: CollectionBucketSummary;
}

function makeBucket(unlocked: number, total: number): CollectionBucketSummary {
  const safeTotal = Math.max(0, total);
  const safeUnlocked = Math.max(0, Math.min(unlocked, safeTotal));
  const pct = safeTotal === 0 ? 0 : Math.round((safeUnlocked / safeTotal) * 100);
  return { unlocked: safeUnlocked, total: safeTotal, pct };
}

export function getCollectionSummary(
  save: SaveData,
  mountains: MountainDefinition[]
): CollectionSummary {
  const ownedSet = new Set(save.ownedItemIds);
  const unlockedFlagsSet = new Set([...save.unlockedFlags, ...save.ownedItemIds]);

  // Postales (una por cada montaña)
  const allPostcardIds = new Set(mountains.map((m) => m.summitReward.postcardId));
  const unlockedPostcardsCount = save.unlockedPostcards.filter((id) =>
    allPostcardIds.has(id)
  ).length;
  const postcards = makeBucket(unlockedPostcardsCount, allPostcardIds.size);

  // Banderines (banderines de cumbre de montaña + catálogo cosmético, sin duplicados)
  const catalogFlagItems = getCosmeticsByCategory('flag');
  const allFlagIds = new Set<string>([
    ...mountains.map((m) => m.summitReward.flagId),
    ...catalogFlagItems.map((item) => item.id),
  ]);
  let unlockedFlagsCount = 0;
  for (const id of allFlagIds) {
    if (unlockedFlagsSet.has(id)) unlockedFlagsCount++;
  }
  const flags = makeBucket(unlockedFlagsCount, allFlagIds.size);

  // Fauna (todas las especies repartidas por las montañas)
  const allFaunaIds = new Set<string>();
  for (const m of mountains) {
    for (const f of m.fauna) {
      allFaunaIds.add(f.id);
    }
  }
  const spottedSet = new Set(save.spottedFaunaIds);
  let spottedFaunaCount = 0;
  for (const id of allFaunaIds) {
    if (spottedSet.has(id)) spottedFaunaCount++;
  }
  const fauna = makeBucket(spottedFaunaCount, allFaunaIds.size);

  // Reliquias y coleccionables en ruta
  const allRelicIds = new Set<string>();
  for (const m of mountains) {
    for (const c of m.collectibles) {
      allRelicIds.add(c.id);
    }
  }
  const collectedRelicSet = new Set(save.collectedRelicIds);
  let collectedRelicCount = 0;
  for (const id of allRelicIds) {
    if (collectedRelicSet.has(id)) collectedRelicCount++;
  }
  const relics = makeBucket(collectedRelicCount, allRelicIds.size);

  // Aspectos de equipo
  const catalogGear = getCosmeticsByCategory('gear');
  const unlockedGearCount = catalogGear.filter((item) => ownedSet.has(item.id)).length;
  const gear = makeBucket(unlockedGearCount, catalogGear.length);

  // Trajes
  const catalogOutfits = getCosmeticsByCategory('outfit');
  const unlockedOutfitsCount = catalogOutfits.filter((item) => ownedSet.has(item.id)).length;
  const outfits = makeBucket(unlockedOutfitsCount, catalogOutfits.length);

  // Magnesio
  const catalogChalk = getCosmeticsByCategory('chalk');
  const unlockedChalkCount = catalogChalk.filter((item) => ownedSet.has(item.id)).length;
  const chalk = makeBucket(unlockedChalkCount, catalogChalk.length);

  const overallUnlocked =
    postcards.unlocked +
    flags.unlocked +
    fauna.unlocked +
    relics.unlocked +
    gear.unlocked +
    outfits.unlocked +
    chalk.unlocked;
  const overallTotal =
    postcards.total +
    flags.total +
    fauna.total +
    relics.total +
    gear.total +
    outfits.total +
    chalk.total;

  return {
    postcards,
    flags,
    fauna,
    relics,
    gear,
    outfits,
    chalk,
    overall: makeBucket(overallUnlocked, overallTotal),
  };
}
