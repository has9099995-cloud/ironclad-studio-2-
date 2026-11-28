export type GameScreenState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export const WORLD_WIDTH = 240;
export const WORLD_HEIGHT = 96;
export const TILE_SIZE = 28;
export const SPAWN_TILE_X = 120;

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
}

export type ItemId =
  | 'pickaxe'
  | 'sword'
  | 'dirt'
  | 'stone'
  | 'wood'
  | 'sand'
  | 'torch'
  | 'bounce_pad'
  | 'tnt'
  | 'potion'
  | 'coal'
  | 'gold'
  | 'crystal'
  | 'ancient_coin'
  | 'sundial_relic';

export interface ItemDefinition {
  id: ItemId;
  name: string;
  role: string;
  placeTile?: TileType;
  maxStack: number;
  consumable?: boolean;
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
  category: 'gear' | 'blocks' | 'relic';
}

export type EasterEggId =
  | 'konami_aurora'
  | 'camp_cat'
  | 'gnome_bunker'
  | 'rubber_duck'
  | 'sky_cake'
  | 'wishing_well'
  | 'dev_vault'
  | 'midnight_owl';

export interface EasterEggMeta {
  id: EasterEggId;
  title: string;
  hint: string;
  lore: string;
  rewardLabel: string;
}

export type EnemyKind = 'slime' | 'wisp' | 'beetle';

export type EnemyState = 'patrol' | 'windup' | 'attack' | 'recover' | 'ko';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  state: EnemyState;
  stateTimer: number;
  hitFlash: number;
  koTimer: number;
  onGround: boolean;
}

export interface Projectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  fromPlayer: boolean;
}

export interface Pickup {
  id: number;
  itemId: ItemId;
  count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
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
  | 'moon_shrine';

export interface WorldProp {
  id: string;
  kind: PropKind;
  tileX: number;
  tileY: number;
  interactedCount: number;
  label: string;
  eggId?: EasterEggId;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

export interface FloatingToast {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlayerCosmetics {
  rainbowTrail: boolean;
  duckHat: boolean;
  gnomeCap: boolean;
  devEspresso: boolean;
  moonBoots: boolean;
}

export interface RunSummarySnapshot {
  outcome: 'victory' | 'gameover';
  secretsFound: number;
  totalSecrets: number;
  blocksMined: number;
  enemiesDefeated: number;
  deepestRow: number;
  elapsedSeconds: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  biome: string;
  timeLabel: string;
  isNight: boolean;
  secretsFound: number;
  totalSecrets: number;
  selectedSlot: number;
  hotbar: (InventorySlot | null)[];
  inventoryCounts: Record<ItemId, number>;
  discoveredEggs: EasterEggId[];
  cosmetics: PlayerCosmetics;
  blocksMined: number;
  enemiesDefeated: number;
  deepestRow: number;
  elapsedSeconds: number;
  nearbyPrompt: string | null;
  toastBanner: { title: string; subtitle: string } | null;
}
