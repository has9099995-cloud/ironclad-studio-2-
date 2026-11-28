import { TileType, type CraftingRecipe, type InventorySlot, type ItemDefinition, type ItemId } from './types';

export const ITEM_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  pickaxe: {
    id: 'pickaxe',
    name: 'Iron Pickaxe',
    role: 'Mine & Dig Tiles',
    maxStack: 1,
  },
  sword: {
    id: 'sword',
    name: 'Oakwood Blade',
    role: 'Slash Cavern Critters',
    maxStack: 1,
  },
  dirt: {
    id: 'dirt',
    name: 'Loam Dirt',
    role: 'Place Earth Block',
    placeTile: TileType.Dirt,
    maxStack: 99,
  },
  stone: {
    id: 'stone',
    name: 'Fieldstone',
    role: 'Place Solid Stone',
    placeTile: TileType.Stone,
    maxStack: 99,
  },
  wood: {
    id: 'wood',
    name: 'Timber Plank',
    role: 'Build Bridges & Towers',
    placeTile: TileType.Wood,
    maxStack: 99,
  },
  sand: {
    id: 'sand',
    name: 'Dune Sand',
    role: 'Place Soft Sand',
    placeTile: TileType.Sand,
    maxStack: 99,
  },
  torch: {
    id: 'torch',
    name: 'Amber Torch',
    role: 'Light Dark Caverns',
    placeTile: TileType.Torch,
    maxStack: 99,
  },
  bounce_pad: {
    id: 'bounce_pad',
    name: 'Spring Pad',
    role: 'Launch High Skyward',
    placeTile: TileType.BouncePad,
    maxStack: 20,
  },
  tnt: {
    id: 'tnt',
    name: 'Powder Keg',
    role: 'Blast Stone (Careful!)',
    placeTile: TileType.TNT,
    maxStack: 20,
  },
  potion: {
    id: 'potion',
    name: 'Berry Tonic',
    role: 'Restore 40 HP [Click]',
    maxStack: 20,
    consumable: true,
  },
  coal: {
    id: 'coal',
    name: 'Coal Lump',
    role: 'Crafting Fuel',
    maxStack: 99,
  },
  gold: {
    id: 'gold',
    name: 'Gold Nugget',
    role: 'Precious Ore',
    maxStack: 99,
  },
  crystal: {
    id: 'crystal',
    name: 'Cave Crystal',
    role: 'Arcane Prism',
    maxStack: 99,
  },
  ancient_coin: {
    id: 'ancient_coin',
    name: 'Ancient Coin',
    role: 'Wishing Well Offering',
    maxStack: 10,
  },
  sundial_relic: {
    id: 'sundial_relic',
    name: 'Sundial Relic',
    role: 'Use to Complete Expedition',
    maxStack: 1,
    consumable: true,
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_torch',
    outputId: 'torch',
    outputCount: 4,
    ingredients: [
      { id: 'wood', count: 1 },
      { id: 'coal', count: 1 },
    ],
    category: 'gear',
  },
  {
    id: 'craft_bounce',
    outputId: 'bounce_pad',
    outputCount: 2,
    ingredients: [
      { id: 'wood', count: 3 },
      { id: 'crystal', count: 1 },
    ],
    category: 'blocks',
  },
  {
    id: 'craft_tnt',
    outputId: 'tnt',
    outputCount: 2,
    ingredients: [
      { id: 'coal', count: 2 },
      { id: 'sand', count: 2 },
    ],
    category: 'gear',
  },
  {
    id: 'craft_potion',
    outputId: 'potion',
    outputCount: 1,
    ingredients: [
      { id: 'wood', count: 2 },
      { id: 'crystal', count: 1 },
    ],
    category: 'gear',
  },
  {
    id: 'craft_coin',
    outputId: 'ancient_coin',
    outputCount: 1,
    ingredients: [{ id: 'gold', count: 3 }],
    category: 'relic',
  },
  {
    id: 'craft_sundial',
    outputId: 'sundial_relic',
    outputCount: 1,
    ingredients: [
      { id: 'gold', count: 4 },
      { id: 'crystal', count: 4 },
      { id: 'stone', count: 6 },
    ],
    category: 'relic',
  },
];

export function canCraftRecipe(
  recipe: CraftingRecipe,
  counts: Record<ItemId, number>,
): boolean {
  return recipe.ingredients.every((ing) => (counts[ing.id] ?? 0) >= ing.count);
}

export function applyCraftRecipe(
  recipe: CraftingRecipe,
  counts: Record<ItemId, number>,
): Record<ItemId, number> | null {
  if (!canCraftRecipe(recipe, counts)) {
    return null;
  }
  const next = { ...counts };
  for (const ing of recipe.ingredients) {
    next[ing.id] = (next[ing.id] ?? 0) - ing.count;
  }
  next[recipe.outputId] = (next[recipe.outputId] ?? 0) + recipe.outputCount;
  return next;
}

export function createInitialInventory(): Record<ItemId, number> {
  return {
    pickaxe: 1,
    sword: 1,
    dirt: 16,
    stone: 8,
    wood: 12,
    sand: 0,
    torch: 6,
    bounce_pad: 2,
    tnt: 1,
    potion: 2,
    coal: 2,
    gold: 0,
    crystal: 0,
    ancient_coin: 0,
    sundial_relic: 0,
  };
}

export const HOTBAR_ORDER: ItemId[] = [
  'pickaxe',
  'sword',
  'torch',
  'wood',
  'stone',
  'dirt',
  'bounce_pad',
  'tnt',
  'potion',
];

export function buildHotbarSlots(
  counts: Record<ItemId, number>,
  extraSlotItem: ItemId | null = null,
): (InventorySlot | null)[] {
  const slots: (InventorySlot | null)[] = HOTBAR_ORDER.map((id) => {
    const count = counts[id] ?? 0;
    if (id !== 'pickaxe' && id !== 'sword' && count <= 0) {
      return null;
    }
    return { id, count };
  });
  if ((counts.sundial_relic ?? 0) > 0) {
    slots[8] = { id: 'sundial_relic', count: counts.sundial_relic };
  } else if (extraSlotItem && (counts[extraSlotItem] ?? 0) > 0) {
    slots[8] = { id: extraSlotItem, count: counts[extraSlotItem] };
  }
  return slots;
}
