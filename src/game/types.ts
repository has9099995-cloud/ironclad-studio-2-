export type GameScreenState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

// 600 x 600 3D World Dimensions (1 block = 1m x 1m x 1m)
export const WORLD_MIN = -300;
export const WORLD_MAX = 299;
export const WORLD_SPAN = 600;
export const CHUNK_SIZE = 16;
export const GRID_Y = 36;
export const SURFACE_Y = 10;

// Player spawns in the Sunmeadow clearing overlooking Oakhaven Village
export const SPAWN_WORLD_X = 0.5;
export const SPAWN_WORLD_Y = SURFACE_Y + 1.05;
export const SPAWN_WORLD_Z = 14.5;

export enum TileType {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Wood = 4,
  Leaves = 5,
  Sand = 6,
  Sandstone = 7,
  CoalOre = 8,
  GoldOre = 9,
  Crystal = 10,
  Obsidian = 11,
  Cloud = 12,
  Brick = 13,
  Torch = 14,
  BouncePad = 15,
  Water = 16,
  ShroomCap = 17,
  TNT = 18,
  Campfire = 19,
  SecretBrick = 20,
  RubyOre = 21,
  Cobble = 22,
  RoofTile = 23,
  GlassGlow = 24,
  Fence = 25,
  Snow = 26,
  Ice = 27,
  Basalt = 28,
  EmberStone = 29,
  SakuraWood = 30,
  SakuraLeaves = 31,
  Bamboo = 32,
  Amethyst = 33,
  MossyStone = 34,
  Terracotta = 35,
  IronOre = 36,
  MythrilOre = 37,
}

export type WeaponItemId =
  | 'sword'
  | 'iron_sword'
  | 'crystal_blade'
  | 'hunters_bow'
  | 'crossbow'
  | 'fire_staff'
  | 'frost_wand'
  | 'storm_spear'
  | 'warhammer'
  | 'shadow_katana';

export type ItemId =
  | 'pickaxe'
  | WeaponItemId
  | 'dirt'
  | 'stone'
  | 'cobble'
  | 'wood'
  | 'sand'
  | 'sandstone'
  | 'brick'
  | 'roof_tile'
  | 'glass_glow'
  | 'snow'
  | 'ice'
  | 'basalt'
  | 'ember_stone'
  | 'sakura_wood'
  | 'sakura_leaves'
  | 'bamboo'
  | 'amethyst'
  | 'mossy_stone'
  | 'terracotta'
  | 'torch'
  | 'bounce_pad'
  | 'tnt'
  | 'potion'
  | 'honey_bread'
  | 'coal'
  | 'iron'
  | 'gold'
  | 'crystal'
  | 'ruby'
  | 'mythril'
  | 'ancient_coin'
  | 'sundial_relic';

export interface WeaponStats {
  id: WeaponItemId;
  damage: number;
  range: number;
  cooldown: number;
  mode: 'melee' | 'ranged' | 'slam';
  projectileKind?: 'arrow' | 'bolt' | 'fireball' | 'ice';
  projectileSpeed?: number;
  splashRadius?: number;
  slowDuration?: number;
  sparkColor: number;
}

export interface ItemDefinition {
  id: ItemId;
  name: string;
  role: string;
  placeTile?: TileType;
  maxStack: number;
  consumable?: boolean;
  isWeapon?: boolean;
}

export interface InventorySlot {
  id: ItemId;
  count: number;
}

export interface CraftingRecipe {
  id: string;
  outputId: ItemId;
  outputCount: number;
  ingredients: { id: ItemId; count: number }[];
  category: 'weapons' | 'gear' | 'blocks' | 'village' | 'relic';
}

export type TerrainStyle = 'valley' | 'highlands' | 'archipelago' | 'mesas';

export type BiomeId =
  | 'oakhaven'
  | 'whispering_woods'
  | 'sunset_dunes'
  | 'shroomlight_fen'
  | 'frostpeak_tundra'
  | 'emberfall_badlands'
  | 'sakura_grove'
  | 'bamboo_highland'
  | 'amethyst_mesa'
  | 'sunken_mangroves'
  | 'glacier_spires'
  | 'obsidian_caldera'
  | 'golden_savanna'
  | 'emerald_jungle'
  | 'autumn_maples'
  | 'coral_atoll'
  | 'lavender_moor'
  | 'ashwood_bog'
  | 'cloudspire'
  | 'crystal_caverns';

export interface BiomeMeta {
  id: BiomeId;
  name: string;
  climate: string;
  description: string;
  waystone: { x: number; y: number; z: number };
  skyColor: number;
  fogDensity: number;
}

export type EasterEggId =
  | 'konami_aurora'
  | 'camp_cat'
  | 'gnome_bunker'
  | 'rubber_duck'
  | 'sky_cake'
  | 'wishing_well'
  | 'dev_vault'
  | 'midnight_owl'
  | 'village_bell'
  | 'baker_secret';

export interface EasterEggMeta {
  id: EasterEggId;
  title: string;
  hint: string;
  lore: string;
  rewardLabel: string;
}

export type EnemyKind = 'slime' | 'wisp' | 'beetle' | 'golem';

export type EnemyState = 'patrol' | 'windup' | 'attack' | 'recover' | 'ko';

export interface Enemy3D {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  height: number;
  hp: number;
  maxHp: number;
  yaw: number;
  state: EnemyState;
  stateTimer: number;
  hitFlash: number;
  slowTimer: number;
  koTimer: number;
  onGround: boolean;
  homeX: number;
  homeZ: number;
}

export interface Projectile3D {
  active: boolean;
  fromPlayer: boolean;
  kind: 'spore' | 'arrow' | 'bolt' | 'fireball' | 'ice';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  splashRadius: number;
  slowDuration: number;
  life: number;
  color: number;
}

export interface Pickup3D {
  id: number;
  itemId: ItemId;
  count: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bobPhase: number;
  life: number;
}

export type PropKind =
  | 'campfire'
  | 'cat'
  | 'signpost'
  | 'gnome'
  | 'rubber_duck'
  | 'sky_cake'
  | 'wishing_well'
  | 'dev_terminal'
  | 'moon_shrine'
  | 'village_bell'
  | 'windmill'
  | 'anvil'
  | 'baker_oven';

export interface WorldProp3D {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  yaw?: number;
  interactedCount: number;
  label: string;
  eggId?: EasterEggId;
}

export type VillagerRole = 'elder' | 'baker' | 'blacksmith' | 'collector' | 'merchant';

export interface VillagerNPC {
  id: string;
  name: string;
  title: string;
  role: VillagerRole;
  village: string;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  walkPhase: number;
  wanderTimer: number;
  talkCount: number;
  lines: string[];
  giftDone: boolean;
}

export interface VillageZone {
  name: string;
  centerX: number;
  centerZ: number;
  radius: number;
  buildingsCount: number;
}

export interface DialogueBanner {
  speaker: string;
  role: string;
  text: string;
  hint?: string;
}

export interface PlayerCosmetics {
  rainbowTrail: boolean;
  duckHat: boolean;
  gnomeCap: boolean;
  devEspresso: boolean;
  moonBoots: boolean;
  windmillCharm: boolean;
}

export interface SandboxModifiers {
  moonGravity: boolean;
  superSpeed: boolean;
  turboMining: boolean;
  timeFreeze: boolean;
  godShield: boolean;
  infiniteBuild: boolean;
}

export interface RunSummarySnapshot {
  outcome: 'victory' | 'gameover';
  secretsFound: number;
  totalSecrets: number;
  biomesVisited: number;
  totalBiomes: number;
  blocksMined: number;
  enemiesDefeated: number;
  deepestDepth: number;
  villagersMet: number;
  elapsedSeconds: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  seed: number;
  seedLabel: string;
  terrainStyle: TerrainStyle;
  biome: string;
  biomeId: BiomeId;
  biomesVisited: BiomeId[];
  totalBiomes: number;
  playerPos: { x: number; y: number; z: number };
  timeLabel: string;
  isNight: boolean;
  secretsFound: number;
  totalSecrets: number;
  villagersMet: number;
  totalVillagers: number;
  selectedSlot: number;
  hotbar: (InventorySlot | null)[];
  inventoryCounts: Record<ItemId, number>;
  discoveredEggs: EasterEggId[];
  cosmetics: PlayerCosmetics;
  sandboxModifiers: SandboxModifiers;
  executedFunctionsCount: number;
  lastFunctionId: string | null;
  lastFunctionName: string | null;
  blocksMined: number;
  enemiesDefeated: number;
  deepestDepth: number;
  elapsedSeconds: number;
  nearbyPrompt: string | null;
  toastBanner: { title: string; subtitle: string } | null;
  dialogue: DialogueBanner | null;
}
