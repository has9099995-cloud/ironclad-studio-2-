import {
  TileType,
  type CraftingRecipe,
  type InventorySlot,
  type ItemDefinition,
  type ItemId,
  type WeaponItemId,
  type WeaponStats,
} from './types';

export const WEAPON_STATS: Record<WeaponItemId, WeaponStats> = {
  sword: {
    id: 'sword',
    damage: 18,
    range: 2.6,
    cooldown: 0.28,
    mode: 'melee',
    sparkColor: 0xffdf7a,
  },
  iron_sword: {
    id: 'iron_sword',
    damage: 26,
    range: 2.9,
    cooldown: 0.3,
    mode: 'melee',
    sparkColor: 0xdce8f2,
  },
  crystal_blade: {
    id: 'crystal_blade',
    damage: 36,
    range: 3.3,
    cooldown: 0.27,
    mode: 'melee',
    sparkColor: 0x6ef7e8,
  },
  hunters_bow: {
    id: 'hunters_bow',
    damage: 22,
    range: 26,
    cooldown: 0.38,
    mode: 'ranged',
    projectileKind: 'arrow',
    projectileSpeed: 28,
    sparkColor: 0xf2d08a,
  },
  crossbow: {
    id: 'crossbow',
    damage: 34,
    range: 32,
    cooldown: 0.48,
    mode: 'ranged',
    projectileKind: 'bolt',
    projectileSpeed: 38,
    sparkColor: 0xaed4ff,
  },
  fire_staff: {
    id: 'fire_staff',
    damage: 30,
    range: 24,
    cooldown: 0.46,
    mode: 'ranged',
    projectileKind: 'fireball',
    projectileSpeed: 20,
    splashRadius: 2.6,
    sparkColor: 0xff7b29,
  },
  frost_wand: {
    id: 'frost_wand',
    damage: 24,
    range: 24,
    cooldown: 0.34,
    mode: 'ranged',
    projectileKind: 'ice',
    projectileSpeed: 24,
    slowDuration: 3.5,
    sparkColor: 0x73ebff,
  },
  storm_spear: {
    id: 'storm_spear',
    damage: 32,
    range: 4.3,
    cooldown: 0.32,
    mode: 'melee',
    sparkColor: 0x99d1ff,
  },
  warhammer: {
    id: 'warhammer',
    damage: 42,
    range: 3.6,
    cooldown: 0.54,
    mode: 'slam',
    sparkColor: 0xffb347,
  },
  shadow_katana: {
    id: 'shadow_katana',
    damage: 38,
    range: 3.1,
    cooldown: 0.19,
    mode: 'melee',
    sparkColor: 0xd86bff,
  },
};

export const ITEM_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  pickaxe: { id: 'pickaxe', name: 'Iron Pickaxe', role: 'Mine 3D Blocks', maxStack: 1 },
  sword: { id: 'sword', name: 'Oakwood Blade', role: '18 DMG · Fast Melee Slash', maxStack: 1, isWeapon: true },
  iron_sword: { id: 'iron_sword', name: 'Iron Broadsword', role: '26 DMG · Wide Steel Cleave', maxStack: 1, isWeapon: true },
  crystal_blade: { id: 'crystal_blade', name: 'Crystal Greatsword', role: '36 DMG · Arcane Slash', maxStack: 1, isWeapon: true },
  hunters_bow: { id: 'hunters_bow', name: 'Hunter’s Shortbow', role: '22 DMG · Fires Arrows', maxStack: 1, isWeapon: true },
  crossbow: { id: 'crossbow', name: 'Runic Crossbow', role: '34 DMG · High-Speed Bolt', maxStack: 1, isWeapon: true },
  fire_staff: { id: 'fire_staff', name: 'Pyre Firestaff', role: '30 DMG · Explosive Fireballs', maxStack: 1, isWeapon: true },
  frost_wand: { id: 'frost_wand', name: 'Frostbite Wand', role: '24 DMG · Chilling Ice Shard', maxStack: 1, isWeapon: true },
  storm_spear: { id: 'storm_spear', name: 'Stormcaller Spear', role: '32 DMG · 4.3m Long Thrust', maxStack: 1, isWeapon: true },
  warhammer: { id: 'warhammer', name: 'Titan Warhammer', role: '42 DMG · AoE Ground Slam', maxStack: 1, isWeapon: true },
  shadow_katana: { id: 'shadow_katana', name: 'Shadow Katana', role: '38 DMG · Rapid Crimson Dash', maxStack: 1, isWeapon: true },
  dirt: { id: 'dirt', name: 'Loam Dirt', role: 'Place Earth Block', placeTile: TileType.Dirt, maxStack: 999 },
  stone: { id: 'stone', name: 'Fieldstone', role: 'Place Solid Stone', placeTile: TileType.Stone, maxStack: 999 },
  cobble: { id: 'cobble', name: 'Village Cobble', role: 'Place Paving Stone', placeTile: TileType.Cobble, maxStack: 999 },
  wood: { id: 'wood', name: 'Timber Plank', role: 'Build Bridges & Cottages', placeTile: TileType.Wood, maxStack: 999 },
  sand: { id: 'sand', name: 'Dune Sand', role: 'Place Desert Sand', placeTile: TileType.Sand, maxStack: 999 },
  sandstone: { id: 'sandstone', name: 'Carved Sandstone', role: 'Build Oasis Walls', placeTile: TileType.Sandstone, maxStack: 999 },
  brick: { id: 'brick', name: 'Kiln Brick', role: 'Masonry Block', placeTile: TileType.Brick, maxStack: 999 },
  roof_tile: { id: 'roof_tile', name: 'Terracotta Roof', role: 'Build Village Roofs', placeTile: TileType.RoofTile, maxStack: 999 },
  glass_glow: { id: 'glass_glow', name: 'Lantern Glass', role: 'Warm Glowing Window', placeTile: TileType.GlassGlow, maxStack: 999 },
  snow: { id: 'snow', name: 'Powder Snow', role: 'Tundra Snow Block', placeTile: TileType.Snow, maxStack: 999 },
  ice: { id: 'ice', name: 'Glacier Ice', role: 'Frostpeak Ice Block', placeTile: TileType.Ice, maxStack: 999 },
  basalt: { id: 'basalt', name: 'Volcanic Basalt', role: 'Dark Badlands Stone', placeTile: TileType.Basalt, maxStack: 999 },
  ember_stone: { id: 'ember_stone', name: 'Ember Stone', role: 'Glowing Magma Rock', placeTile: TileType.EmberStone, maxStack: 999 },
  sakura_wood: { id: 'sakura_wood', name: 'Sakura Timber', role: 'Cherry Wood Plank', placeTile: TileType.SakuraWood, maxStack: 999 },
  sakura_leaves: { id: 'sakura_leaves', name: 'Blossom Canopy', role: 'Pink Sakura Leaves', placeTile: TileType.SakuraLeaves, maxStack: 999 },
  bamboo: { id: 'bamboo', name: 'Jade Bamboo', role: 'Tall Bamboo Stalk', placeTile: TileType.Bamboo, maxStack: 999 },
  amethyst: { id: 'amethyst', name: 'Amethyst Block', role: 'Violet Crystal Stone', placeTile: TileType.Amethyst, maxStack: 999 },
  mossy_stone: { id: 'mossy_stone', name: 'Mossy Ruin Stone', role: 'Ancient Bog Masonry', placeTile: TileType.MossyStone, maxStack: 999 },
  terracotta: { id: 'terracotta', name: 'Red Terracotta', role: 'Baked Canyon Clay', placeTile: TileType.Terracotta, maxStack: 999 },
  torch: { id: 'torch', name: 'Amber Torch', role: 'Light Dark Caverns', placeTile: TileType.Torch, maxStack: 999 },
  bounce_pad: { id: 'bounce_pad', name: 'Spring Pad', role: 'Launch High Skyward', placeTile: TileType.BouncePad, maxStack: 99 },
  tnt: { id: 'tnt', name: 'Powder Keg', role: 'Blast Stone Radius', placeTile: TileType.TNT, maxStack: 99 },
  potion: { id: 'potion', name: 'Berry Tonic', role: 'Restore 40 HP [Click]', maxStack: 99, consumable: true },
  honey_bread: { id: 'honey_bread', name: 'Honey Bread', role: 'Heal 30 HP + Swift Step', maxStack: 99, consumable: true },
  coal: { id: 'coal', name: 'Coal Lump', role: 'Smelting & Torch Fuel', maxStack: 999 },
  iron: { id: 'iron', name: 'Iron Ingot', role: 'Forged Weapon Metal', maxStack: 999 },
  gold: { id: 'gold', name: 'Gold Nugget', role: 'Village Currency & Ore', maxStack: 999 },
  crystal: { id: 'crystal', name: 'Cave Crystal', role: 'Arcane Prism', maxStack: 999 },
  ruby: { id: 'ruby', name: 'Cavern Ruby', role: 'Rare Gem', maxStack: 999 },
  mythril: { id: 'mythril', name: 'Mythril Shard', role: 'Deep Abyssal Alloy', maxStack: 999 },
  ancient_coin: { id: 'ancient_coin', name: 'Ancient Coin', role: 'Wishing Well Offering', maxStack: 20 },
  sundial_relic: { id: 'sundial_relic', name: 'Sundial Relic', role: 'Use to Complete Expedition', maxStack: 1, consumable: true },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Weapons
  {
    id: 'craft_iron_sword',
    outputId: 'iron_sword',
    outputCount: 1,
    ingredients: [
      { id: 'iron', count: 3 },
      { id: 'wood', count: 2 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_hunters_bow',
    outputId: 'hunters_bow',
    outputCount: 1,
    ingredients: [
      { id: 'wood', count: 4 },
      { id: 'coal', count: 1 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_crossbow',
    outputId: 'crossbow',
    outputCount: 1,
    ingredients: [
      { id: 'wood', count: 4 },
      { id: 'iron', count: 3 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_fire_staff',
    outputId: 'fire_staff',
    outputCount: 1,
    ingredients: [
      { id: 'wood', count: 3 },
      { id: 'coal', count: 3 },
      { id: 'ruby', count: 1 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_frost_wand',
    outputId: 'frost_wand',
    outputCount: 1,
    ingredients: [
      { id: 'wood', count: 2 },
      { id: 'crystal', count: 2 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_storm_spear',
    outputId: 'storm_spear',
    outputCount: 1,
    ingredients: [
      { id: 'iron', count: 3 },
      { id: 'gold', count: 2 },
      { id: 'crystal', count: 2 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_warhammer',
    outputId: 'warhammer',
    outputCount: 1,
    ingredients: [
      { id: 'stone', count: 6 },
      { id: 'iron', count: 4 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_crystal_blade',
    outputId: 'crystal_blade',
    outputCount: 1,
    ingredients: [
      { id: 'gold', count: 2 },
      { id: 'crystal', count: 3 },
      { id: 'ruby', count: 1 },
    ],
    category: 'weapons',
  },
  {
    id: 'craft_shadow_katana',
    outputId: 'shadow_katana',
    outputCount: 1,
    ingredients: [
      { id: 'mythril', count: 2 },
      { id: 'ruby', count: 1 },
      { id: 'coal', count: 4 },
    ],
    category: 'weapons',
  },
  // Gear & Consumables
  {
    id: 'craft_torch',
    outputId: 'torch',
    outputCount: 6,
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
    id: 'craft_honey_bread',
    outputId: 'honey_bread',
    outputCount: 2,
    ingredients: [
      { id: 'wood', count: 2 },
      { id: 'gold', count: 1 },
    ],
    category: 'village',
  },
  // Biome & Village Blocks
  {
    id: 'craft_cobble',
    outputId: 'cobble',
    outputCount: 12,
    ingredients: [{ id: 'stone', count: 4 }],
    category: 'village',
  },
  {
    id: 'craft_roof',
    outputId: 'roof_tile',
    outputCount: 12,
    ingredients: [
      { id: 'dirt', count: 4 },
      { id: 'coal', count: 1 },
    ],
    category: 'village',
  },
  {
    id: 'craft_glass_glow',
    outputId: 'glass_glow',
    outputCount: 8,
    ingredients: [
      { id: 'sand', count: 3 },
      { id: 'torch', count: 1 },
    ],
    category: 'village',
  },
  {
    id: 'craft_amethyst_block',
    outputId: 'amethyst',
    outputCount: 8,
    ingredients: [
      { id: 'stone', count: 4 },
      { id: 'crystal', count: 1 },
    ],
    category: 'blocks',
  },
  {
    id: 'craft_ember_block',
    outputId: 'ember_stone',
    outputCount: 8,
    ingredients: [
      { id: 'stone', count: 4 },
      { id: 'coal', count: 2 },
    ],
    category: 'blocks',
  },
  // Relics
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
      { id: 'ruby', count: 1 },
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
    iron_sword: 0,
    crystal_blade: 0,
    hunters_bow: 1,
    crossbow: 0,
    fire_staff: 0,
    frost_wand: 0,
    storm_spear: 0,
    warhammer: 1,
    shadow_katana: 0,
    // 600+ builder blocks ready across biome & village masonry
    dirt: 100,
    stone: 100,
    cobble: 100,
    wood: 100,
    sand: 50,
    sandstone: 40,
    brick: 50,
    roof_tile: 40,
    glass_glow: 20,
    snow: 0,
    ice: 0,
    basalt: 0,
    ember_stone: 0,
    sakura_wood: 0,
    sakura_leaves: 0,
    bamboo: 0,
    amethyst: 0,
    mossy_stone: 0,
    terracotta: 0,
    torch: 12,
    bounce_pad: 3,
    tnt: 2,
    potion: 2,
    honey_bread: 2,
    coal: 4,
    iron: 4,
    gold: 2,
    crystal: 1,
    ruby: 0,
    mythril: 0,
    ancient_coin: 0,
    sundial_relic: 0,
  };
}

export const DEFAULT_HOTBAR_ORDER: ItemId[] = [
  'pickaxe',
  'sword',
  'hunters_bow',
  'warhammer',
  'torch',
  'wood',
  'cobble',
  'bounce_pad',
  'potion',
];

export function buildHotbarSlots(
  counts: Record<ItemId, number>,
  hotbarOrder: ItemId[] = DEFAULT_HOTBAR_ORDER,
): (InventorySlot | null)[] {
  const slots: (InventorySlot | null)[] = hotbarOrder.map((id) => {
    const count = counts[id] ?? 0;
    if (count <= 0 && id !== 'pickaxe' && id !== 'sword') {
      return null;
    }
    return { id, count };
  });
  if ((counts.sundial_relic ?? 0) > 0 && !hotbarOrder.includes('sundial_relic')) {
    slots[8] = { id: 'sundial_relic', count: counts.sundial_relic };
  }
  return slots;
}
