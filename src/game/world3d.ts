import {
  CHUNK_SIZE,
  GRID_Y,
  SPAWN_WORLD_X,
  SPAWN_WORLD_Z,
  SURFACE_Y,
  TileType,
  WORLD_MAX,
  WORLD_MIN,
  type BiomeId,
  type BiomeMeta,
  type Enemy3D,
  type ItemId,
  type TerrainStyle,
  type VillageZone,
  type VillagerNPC,
  type WorldProp3D,
} from './types';

export const TERRAIN_STYLE_INFO: { id: TerrainStyle; label: string; summary: string }[] = [
  { id: 'valley', label: 'Valley', summary: 'Balanced rolling hills & sheltered river basins' },
  { id: 'highlands', label: 'Highlands', summary: 'Dramatic mountain peaks & deep ridges' },
  { id: 'archipelago', label: 'Archipelago', summary: 'Coastal lagoons & island plateaus' },
  { id: 'mesas', label: 'Mesas', summary: 'Stepped canyon terraces & flat-top cliffs' },
];

export function normalizeSeed(input: string | number): number {
  if (typeof input === 'number' && Number.isFinite(input)) {
    const n = Math.abs(Math.floor(input)) % 2147483647;
    return n === 0 ? 4207 : n;
  }
  const str = String(input).trim();
  if (!str) return 4207;
  if (/^\d+$/.test(str)) {
    const parsed = Number.parseInt(str, 10) % 2147483647;
    return parsed === 0 ? 4207 : parsed;
  }
  // FNV-1a 32-bit string hash
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const res = (h >>> 0) % 2147483647;
  return res === 0 ? 4207 : res;
}

export const BIOME_CATALOG: BiomeMeta[] = [
  {
    id: 'oakhaven',
    name: 'Oakhaven Village',
    climate: 'Temperate Plaza',
    description: 'Bustling timber village with windmill, bakery, forge, and town bell.',
    waystone: { x: SPAWN_WORLD_X, y: SURFACE_Y + 1.05, z: SPAWN_WORLD_Z },
    skyColor: 0x9bcce6,
    fogDensity: 0.011,
  },
  {
    id: 'whispering_woods',
    name: 'Whispering Woods',
    climate: 'Lush Forest',
    description: 'Tall oaks, mossy clearings, Barnaby’s den, and the Moonlit Owl Shrine.',
    waystone: { x: 16.5, y: SURFACE_Y + 1.1, z: -32.5 },
    skyColor: 0x8fc5d9,
    fogDensity: 0.012,
  },
  {
    id: 'sunset_dunes',
    name: 'Sunset Dunes & Oasis',
    climate: 'Arid Desert',
    description: 'Golden sand dunes, sandstone oasis village, Wishing Well, and Sand Golems.',
    waystone: { x: -32.5, y: SURFACE_Y + 1.1, z: 0.5 },
    skyColor: 0xf2c58d,
    fogDensity: 0.0115,
  },
  {
    id: 'shroomlight_fen',
    name: 'Shroomlight Fen',
    climate: 'Bioluminescent Marsh',
    description: 'Giant glowing mushrooms, emerald lagoon, and the Lonely Bath Duck.',
    waystone: { x: 36.5, y: SURFACE_Y + 1.1, z: 4.5 },
    skyColor: 0x73b0b8,
    fogDensity: 0.0135,
  },
  {
    id: 'frostpeak_tundra',
    name: 'Frostpeak Tundra',
    climate: 'Alpine Snow',
    description: 'Snowdrifts, pine groves, Frosthaven Outpost, and Ranger Kael.',
    waystone: { x: 0.5, y: SURFACE_Y + 3.1, z: -108.5 },
    skyColor: 0xc8e4f5,
    fogDensity: 0.013,
  },
  {
    id: 'emberfall_badlands',
    name: 'Emberfall Badlands',
    climate: 'Volcanic Ridge',
    description: 'Basalt crags, glowing ember stone veins, and fierce obsidian critters.',
    waystone: { x: 0.5, y: SURFACE_Y + 3.1, z: 108.5 },
    skyColor: 0xd98766,
    fogDensity: 0.0135,
  },
  {
    id: 'sakura_grove',
    name: 'Sakura Blossom Grove',
    climate: 'Cherry Sanctuary',
    description: 'Pink cherry blossom canopies, mossy stone paths, and Hana the Herbalist.',
    waystone: { x: 85.5, y: SURFACE_Y + 2.1, z: -95.5 },
    skyColor: 0xf2cad9,
    fogDensity: 0.0115,
  },
  {
    id: 'bamboo_highland',
    name: 'Jade Bamboo Highland',
    climate: 'Misty Terrace',
    description: 'Towering jade bamboo stalks and terraced mountain stone shrines.',
    waystone: { x: 85.5, y: SURFACE_Y + 3.1, z: 95.5 },
    skyColor: 0x99d9c8,
    fogDensity: 0.013,
  },
  {
    id: 'amethyst_mesa',
    name: 'Amethyst Crystal Mesa',
    climate: 'Geode Plateau',
    description: 'Terracotta canyons crowned with towering violet amethyst formations.',
    waystone: { x: -85.5, y: SURFACE_Y + 3.1, z: -95.5 },
    skyColor: 0xc2a8e6,
    fogDensity: 0.0125,
  },
  {
    id: 'sunken_mangroves',
    name: 'Sunken Mangroves',
    climate: 'Tidal Cypress Bog',
    description: 'Mossy stone ruins rising over dark shallow canals and timber piers.',
    waystone: { x: -85.5, y: SURFACE_Y + 1.1, z: 95.5 },
    skyColor: 0x769e94,
    fogDensity: 0.014,
  },
  {
    id: 'glacier_spires',
    name: 'Glacier Ice Spires',
    climate: 'Polar Ice Sheet',
    description: 'Translucent glacier spires and frozen crystal peaks in the far north.',
    waystone: { x: 0.5, y: SURFACE_Y + 4.1, z: -180.5 },
    skyColor: 0xd9f0ff,
    fogDensity: 0.0125,
  },
  {
    id: 'obsidian_caldera',
    name: 'Obsidian Caldera',
    climate: 'Deep Magma Rim',
    description: 'Jagged obsidian craters glowing with ember veins along the southern rim.',
    waystone: { x: 0.5, y: SURFACE_Y + 4.1, z: 180.5 },
    skyColor: 0xb85e4b,
    fogDensity: 0.0145,
  },
  {
    id: 'golden_savanna',
    name: 'Golden Sun Savanna',
    climate: 'Warm Acacia Steppe',
    description: 'Sun-baked terracotta plains dotted with flat-topped acacia trees.',
    waystone: { x: -175.5, y: SURFACE_Y + 2.1, z: 0.5 },
    skyColor: 0xf5d493,
    fogDensity: 0.011,
  },
  {
    id: 'emerald_jungle',
    name: 'Emerald Canopy Jungle',
    climate: 'Tropical Rainforest',
    description: 'Towering emerald mahogany trees and overgrown mossy temple stones.',
    waystone: { x: 175.5, y: SURFACE_Y + 2.1, z: 0.5 },
    skyColor: 0x7fcfb0,
    fogDensity: 0.0135,
  },
  {
    id: 'autumn_maples',
    name: 'Autumn Maple Ridge',
    climate: 'Crimson Highlands',
    description: 'Fiery amber canopies blanketing terraced stone hills in the far northeast.',
    waystone: { x: 175.5, y: SURFACE_Y + 3.1, z: -175.5 },
    skyColor: 0xebba8f,
    fogDensity: 0.0115,
  },
  {
    id: 'coral_atoll',
    name: 'Azure Coral Atoll',
    climate: 'Tropical Reef',
    description: 'Bright sandbars, turquoise lagoons, and glowing coral spires.',
    waystone: { x: 175.5, y: SURFACE_Y + 1.1, z: 175.5 },
    skyColor: 0x8be3f5,
    fogDensity: 0.0105,
  },
  {
    id: 'lavender_moor',
    name: 'Lavender Star Moor',
    climate: 'Highland Heath',
    description: 'Breezy moorland studded with violet amethyst cairns and star-lit stone.',
    waystone: { x: -175.5, y: SURFACE_Y + 2.1, z: -175.5 },
    skyColor: 0xd0bce8,
    fogDensity: 0.012,
  },
  {
    id: 'ashwood_bog',
    name: 'Ashwood Shadow Bog',
    climate: 'Misty Mire',
    description: 'Dark basalt marshes illuminated by bioluminescent shroomlight caps.',
    waystone: { x: -175.5, y: SURFACE_Y + 1.1, z: 175.5 },
    skyColor: 0x6b8287,
    fogDensity: 0.015,
  },
  {
    id: 'cloudspire',
    name: 'Cloudspire Reach',
    climate: 'Sky Archipelago',
    description: 'Floating cloud islands drifting high above Oakhaven with the Sky Cake.',
    waystone: { x: 0.5, y: 23.1, z: -3.5 },
    skyColor: 0xbfe6ff,
    fogDensity: 0.0085,
  },
  {
    id: 'crystal_caverns',
    name: 'Crystal Caverns',
    climate: 'Deep Subterranean',
    description: 'Glittering ore tunnels, Ruby & Mythril veins, and the Architect’s Vault.',
    waystone: { x: 26.5, y: 4.1, z: 14.5 },
    skyColor: 0x26293d,
    fogDensity: 0.018,
  },
];

const BIOME_BY_ID = new Map<BiomeId, BiomeMeta>(BIOME_CATALOG.map((b) => [b.id, b]));

export function getBiomeMeta(id: BiomeId): BiomeMeta {
  return BIOME_BY_ID.get(id) ?? BIOME_CATALOG[0];
}

export function getBiomeId3D(wx: number, wy: number, wz: number): BiomeId {
  if (wy >= 20.5) return 'cloudspire';
  if (wy <= 6.5) return 'crystal_caverns';
  if (Math.hypot(wx, wz + 4) <= 24) return 'oakhaven';

  // Far outer corners (4)
  if (wx >= 110 && wz <= -110) return 'autumn_maples';
  if (wx >= 110 && wz >= 110) return 'coral_atoll';
  if (wx <= -110 && wz <= -110) return 'lavender_moor';
  if (wx <= -110 && wz >= 110) return 'ashwood_bog';

  // Far outer cardinal bands (4)
  if (wz <= -145) return 'glacier_spires';
  if (wz >= 145) return 'obsidian_caldera';
  if (wx <= -110) return 'golden_savanna';
  if (wx >= 110) return 'emerald_jungle';

  // Mid diagonal quadrants (4)
  if (wx >= 55 && wz <= -55) return 'sakura_grove';
  if (wx >= 55 && wz >= 55) return 'bamboo_highland';
  if (wx <= -55 && wz <= -55) return 'amethyst_mesa';
  if (wx <= -55 && wz >= 55) return 'sunken_mangroves';

  // Inner cardinal quadrants (4)
  if (wz <= -55) return 'frostpeak_tundra';
  if (wz >= 55) return 'emberfall_badlands';
  if (wx < -28) return 'sunset_dunes';
  if (wx > 28) return 'shroomlight_fen';

  return 'whispering_woods';
}

export function getBiomeName3D(wx: number, wy: number, wz: number): string {
  return getBiomeMeta(getBiomeId3D(wx, wy, wz)).name;
}

function hash2D(x: number, z: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function hash3D(x: number, y: number, z: number, seed: number): number {
  let h =
    Math.imul(x, 374761393) +
    Math.imul(y, 2654435761) +
    Math.imul(z, 668265263) +
    Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

export function fbm2D(
  wx: number,
  wz: number,
  seed: number,
  octaves = 3,
  baseFreq = 0.045,
): number {
  let sum = 0;
  let amp = 1;
  let freq = baseFreq;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(wx * freq, wz * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return sum / norm;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export interface ColumnTerrainInfo {
  biome: BiomeId;
  surfaceY: number;
  topTile: TileType;
  subTile: TileType;
  isWater: boolean;
}

export function computeColumnInfo(
  wx: number,
  wz: number,
  seed: number,
  terrainStyle: TerrainStyle = 'valley',
): ColumnTerrainInfo {
  const biome = getBiomeId3D(wx, SURFACE_Y + 1, wz);
  const distVillage = Math.hypot(wx, wz + 4);
  const distOasis = Math.hypot(wx + 30, wz);
  const distSpawn = Math.hypot(wx - SPAWN_WORLD_X, wz - SPAWN_WORLD_Z);
  const distFrostCamp = Math.hypot(wx, wz + 108);
  const distSakura = Math.hypot(wx - 85, wz + 95);

  const nMacro = fbm2D(wx, wz, seed, 3, 0.032);
  const nDetail = fbm2D(wx + 193, wz - 137, seed + 503, 2, 0.09);

  let rawY = SURFACE_Y;
  if (terrainStyle === 'highlands') {
    rawY = SURFACE_Y + 2 + nMacro * 5.6 + nDetail * 1.8;
  } else if (terrainStyle === 'archipelago') {
    rawY = SURFACE_Y - 1 + nMacro * 4.4 + nDetail * 1.4;
  } else if (terrainStyle === 'mesas') {
    const terraced = Math.round((nMacro * 5.2 + 1.5) / 2) * 2;
    rawY = SURFACE_Y + terraced + nDetail * 0.5;
  } else {
    rawY = SURFACE_Y + nMacro * 3.6 + nDetail * 1.2;
  }

  // Biome-specific elevation bias
  if (
    biome === 'frostpeak_tundra' ||
    biome === 'emberfall_badlands' ||
    biome === 'bamboo_highland' ||
    biome === 'autumn_maples'
  ) {
    rawY += 2.2;
  } else if (biome === 'glacier_spires' || biome === 'obsidian_caldera') {
    rawY += 3.0 + Math.abs(nDetail) * 1.5;
  } else if (biome === 'amethyst_mesa') {
    rawY += 2.0 + Math.round(Math.abs(nMacro) * 3.5);
  } else if (
    biome === 'shroomlight_fen' ||
    biome === 'sunken_mangroves' ||
    biome === 'coral_atoll' ||
    biome === 'ashwood_bog'
  ) {
    rawY -= 1.0;
  }

  // Smoothly blend flat settlement pads so villages sit naturally without sheer cliff cuts
  const padBlend = Math.min(
    smoothstep(20, 27, distVillage),
    smoothstep(6.5, 11.5, distSpawn),
    smoothstep(12.5, 18.5, distOasis),
  );
  let surfaceY = Math.round(SURFACE_Y + (rawY - SURFACE_Y) * padBlend);

  if (distFrostCamp < 14) {
    const t = smoothstep(9, 14, distFrostCamp);
    surfaceY = Math.round(SURFACE_Y + 2 + (surfaceY - (SURFACE_Y + 2)) * t);
  } else if (distSakura < 14) {
    const t = smoothstep(9, 14, distSakura);
    surfaceY = Math.round(SURFACE_Y + 1 + (surfaceY - (SURFACE_Y + 1)) * t);
  }

  surfaceY = Math.max(7, Math.min(18, surfaceY));

  let topTile = TileType.Grass;
  let subTile = TileType.Dirt;
  switch (biome) {
    case 'sunset_dunes':
      topTile = TileType.Sand;
      subTile = TileType.Sandstone;
      break;
    case 'frostpeak_tundra':
      topTile = TileType.Snow;
      subTile = hash2D(wx, wz, seed + 5) > 0.72 ? TileType.Ice : TileType.Dirt;
      break;
    case 'glacier_spires':
      topTile = hash2D(wx, wz, seed + 23) > 0.52 ? TileType.Ice : TileType.Snow;
      subTile = TileType.Ice;
      break;
    case 'emberfall_badlands':
      topTile = hash2D(wx, wz, seed + 9) > 0.78 ? TileType.EmberStone : TileType.Basalt;
      subTile = TileType.Basalt;
      break;
    case 'obsidian_caldera':
      topTile = hash2D(wx, wz, seed + 31) > 0.8 ? TileType.EmberStone : TileType.Obsidian;
      subTile = TileType.Basalt;
      break;
    case 'amethyst_mesa':
      topTile = hash2D(wx, wz, seed + 13) > 0.76 ? TileType.Amethyst : TileType.Terracotta;
      subTile = TileType.Terracotta;
      break;
    case 'golden_savanna':
      topTile = hash2D(wx, wz, seed + 37) > 0.68 ? TileType.Sandstone : TileType.Terracotta;
      subTile = TileType.Sandstone;
      break;
    case 'sunken_mangroves':
      topTile = hash2D(wx, wz, seed + 19) > 0.7 ? TileType.MossyStone : TileType.Grass;
      break;
    case 'emerald_jungle':
      topTile = hash2D(wx, wz, seed + 41) > 0.8 ? TileType.MossyStone : TileType.Grass;
      break;
    case 'autumn_maples':
      topTile = hash2D(wx, wz, seed + 43) > 0.72 ? TileType.Terracotta : TileType.MossyStone;
      subTile = TileType.Stone;
      break;
    case 'coral_atoll':
      topTile = TileType.Sand;
      subTile = TileType.Sandstone;
      break;
    case 'lavender_moor':
      topTile = hash2D(wx, wz, seed + 47) > 0.75 ? TileType.Amethyst : TileType.MossyStone;
      subTile = TileType.Stone;
      break;
    case 'ashwood_bog':
      topTile = hash2D(wx, wz, seed + 53) > 0.65 ? TileType.Basalt : TileType.MossyStone;
      subTile = TileType.Basalt;
      break;
    default:
      break;
  }

  const isFenPool = biome === 'shroomlight_fen' && Math.hypot(wx - 31, wz - 4) <= 4.3;
  const isOasisPool = biome === 'sunset_dunes' && Math.hypot(wx + 34, wz + 5) <= 3.5;
  const isBogCanal =
    (biome === 'sunken_mangroves' || biome === 'ashwood_bog') &&
    Math.sin(wx * 0.19 + seed * 0.01) + Math.cos(wz * 0.19) > 0.88;
  const isCoralLagoon =
    biome === 'coral_atoll' && nMacro < -0.15 && Math.hypot(wx - 175, wz - 175) > 6;
  const isArchipelagoSea =
    terrainStyle === 'archipelago' &&
    padBlend > 0.85 &&
    surfaceY <= SURFACE_Y - 2 &&
    biome !== 'sunset_dunes' &&
    biome !== 'emberfall_badlands' &&
    biome !== 'obsidian_caldera';

  const isWater = isFenPool || isOasisPool || isBogCanal || isCoralLagoon || isArchipelagoSea;

  return { biome, surfaceY, topTile, subTile, isWater };
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function worldToChunk(wx: number, wz: number): [number, number] {
  return [Math.floor(Math.floor(wx) / CHUNK_SIZE), Math.floor(Math.floor(wz) / CHUNK_SIZE)];
}

export function isInWorldBounds(wx: number, wy: number, wz: number): boolean {
  const fx = Math.floor(wx);
  const fy = Math.floor(wy);
  const fz = Math.floor(wz);
  return fx >= WORLD_MIN && fx <= WORLD_MAX && fy >= 0 && fy < GRID_Y && fz >= WORLD_MIN && fz <= WORLD_MAX;
}

export function isSolidTile(tile: TileType): boolean {
  return (
    tile !== TileType.Air &&
    tile !== TileType.Torch &&
    tile !== TileType.Water &&
    tile !== TileType.Campfire
  );
}

export function isOpaqueTile(tile: TileType): boolean {
  return (
    tile !== TileType.Air &&
    tile !== TileType.Torch &&
    tile !== TileType.Water &&
    tile !== TileType.BouncePad &&
    tile !== TileType.Campfire &&
    tile !== TileType.GlassGlow &&
    tile !== TileType.Fence &&
    tile !== TileType.Ice
  );
}

export function isIndestructibleTile(tile: TileType): boolean {
  return tile === TileType.SecretBrick || tile === TileType.Campfire;
}

export function getTileHardness(tile: TileType): number {
  switch (tile) {
    case TileType.Grass:
    case TileType.Dirt:
    case TileType.Sand:
    case TileType.Leaves:
    case TileType.SakuraLeaves:
    case TileType.Snow:
    case TileType.Cloud:
    case TileType.Torch:
    case TileType.TNT:
    case TileType.GlassGlow:
      return 0.25;
    case TileType.Wood:
    case TileType.SakuraWood:
    case TileType.Bamboo:
    case TileType.Fence:
    case TileType.ShroomCap:
    case TileType.BouncePad:
    case TileType.Sandstone:
    case TileType.Ice:
    case TileType.Terracotta:
    case TileType.MossyStone:
      return 0.36;
    case TileType.Stone:
    case TileType.Cobble:
    case TileType.Brick:
    case TileType.RoofTile:
    case TileType.Basalt:
    case TileType.EmberStone:
    case TileType.Amethyst:
    case TileType.CoalOre:
    case TileType.IronOre:
      return 0.45;
    case TileType.GoldOre:
    case TileType.Crystal:
    case TileType.RubyOre:
      return 0.65;
    case TileType.Obsidian:
    case TileType.MythrilOre:
      return 0.95;
    default:
      return 999;
  }
}

export function getTileDrop(tile: TileType): { itemId: ItemId; count: number } | null {
  switch (tile) {
    case TileType.Grass:
    case TileType.Dirt:
      return { itemId: 'dirt', count: 1 };
    case TileType.Stone:
      return { itemId: 'stone', count: 1 };
    case TileType.Cobble:
      return { itemId: 'cobble', count: 1 };
    case TileType.Wood:
      return { itemId: 'wood', count: 1 };
    case TileType.SakuraWood:
      return { itemId: 'sakura_wood', count: 1 };
    case TileType.SakuraLeaves:
      return { itemId: 'sakura_leaves', count: 1 };
    case TileType.Bamboo:
      return { itemId: 'bamboo', count: 1 };
    case TileType.Leaves:
      return { itemId: 'wood', count: 1 };
    case TileType.Sand:
      return { itemId: 'sand', count: 1 };
    case TileType.Sandstone:
      return { itemId: 'sandstone', count: 1 };
    case TileType.Snow:
      return { itemId: 'snow', count: 1 };
    case TileType.Ice:
      return { itemId: 'ice', count: 1 };
    case TileType.Basalt:
      return { itemId: 'basalt', count: 1 };
    case TileType.EmberStone:
      return { itemId: 'ember_stone', count: 1 };
    case TileType.Amethyst:
      return { itemId: 'amethyst', count: 1 };
    case TileType.MossyStone:
      return { itemId: 'mossy_stone', count: 1 };
    case TileType.Terracotta:
      return { itemId: 'terracotta', count: 1 };
    case TileType.Brick:
      return { itemId: 'brick', count: 1 };
    case TileType.RoofTile:
      return { itemId: 'roof_tile', count: 1 };
    case TileType.GlassGlow:
      return { itemId: 'glass_glow', count: 1 };
    case TileType.CoalOre:
      return { itemId: 'coal', count: 2 };
    case TileType.IronOre:
      return { itemId: 'iron', count: 2 };
    case TileType.GoldOre:
      return { itemId: 'gold', count: 1 };
    case TileType.Crystal:
      return { itemId: 'crystal', count: 1 };
    case TileType.RubyOre:
      return { itemId: 'ruby', count: 1 };
    case TileType.MythrilOre:
      return { itemId: 'mythril', count: 1 };
    case TileType.Obsidian:
      return { itemId: 'stone', count: 2 };
    case TileType.Torch:
      return { itemId: 'torch', count: 1 };
    case TileType.BouncePad:
      return { itemId: 'bounce_pad', count: 1 };
    case TileType.TNT:
      return { itemId: 'tnt', count: 1 };
    case TileType.ShroomCap:
      return { itemId: 'potion', count: 1 };
    default:
      return null;
  }
}

export interface WorldData3D {
  seed: number;
  terrainStyle: TerrainStyle;
  chunks: Map<string, Uint8Array>;
  props: WorldProp3D[];
  villagers: VillagerNPC[];
  villages: VillageZone[];
  initialEnemies: Enemy3D[];
}

function localIdx(lx: number, gy: number, lz: number): number {
  return (gy * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
}

function setInChunk(
  chunk: Uint8Array,
  cx: number,
  cz: number,
  wx: number,
  gy: number,
  wz: number,
  tile: TileType,
): void {
  if (gy < 0 || gy >= GRID_Y) return;
  const lx = wx - cx * CHUNK_SIZE;
  const lz = wz - cz * CHUNK_SIZE;
  if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
  chunk[localIdx(lx, gy, lz)] = tile;
}

function stampHouseIntoChunk(
  chunk: Uint8Array,
  cx: number,
  cz: number,
  hx: number,
  baseY: number,
  hz: number,
  halfW: number,
  halfD: number,
  wallH: number,
  wallTile: TileType,
  floorTile: TileType,
  roofTile: TileType,
  doorSide: 'south' | 'north' | 'east' | 'west',
  addChimney = false,
): void {
  const minX = cx * CHUNK_SIZE;
  const maxX = minX + CHUNK_SIZE - 1;
  const minZ = cz * CHUNK_SIZE;
  const maxZ = minZ + CHUNK_SIZE - 1;
  if (hx + halfW + 1 < minX || hx - halfW - 1 > maxX || hz + halfD + 1 < minZ || hz - halfD - 1 > maxZ) {
    return;
  }

  for (let dx = -halfW; dx <= halfW; dx++) {
    for (let dz = -halfD; dz <= halfD; dz++) {
      const wx = hx + dx;
      const wz = hz + dz;
      setInChunk(chunk, cx, cz, wx, baseY, wz, floorTile);
      for (let dy = 1; dy <= wallH + 3; dy++) {
        setInChunk(chunk, cx, cz, wx, baseY + dy, wz, TileType.Air);
      }
      const isEdgeX = Math.abs(dx) === halfW;
      const isEdgeZ = Math.abs(dz) === halfD;
      if (isEdgeX || isEdgeZ) {
        for (let dy = 1; dy <= wallH; dy++) {
          let t = wallTile;
          const isDoor =
            (doorSide === 'south' && dz === halfD && dx === 0 && dy <= 2) ||
            (doorSide === 'north' && dz === -halfD && dx === 0 && dy <= 2) ||
            (doorSide === 'east' && dx === halfW && dz === 0 && dy <= 2) ||
            (doorSide === 'west' && dx === -halfW && dz === 0 && dy <= 2);
          if (isDoor) {
            t = TileType.Air;
          } else if (dy === 2 && ((isEdgeX && dz === 0) || (isEdgeZ && dx === 0))) {
            t = TileType.GlassGlow;
          } else if (isEdgeX && isEdgeZ) {
            t = wallTile === TileType.Sandstone ? TileType.Sandstone : TileType.Wood;
          }
          setInChunk(chunk, cx, cz, wx, baseY + dy, wz, t);
        }
      }
    }
  }
  setInChunk(chunk, cx, cz, hx, baseY + 1, hz, TileType.Torch);

  if (roofTile === TileType.Sandstone) {
    for (let dx = -halfW; dx <= halfW; dx++) {
      for (let dz = -halfD; dz <= halfD; dz++) {
        setInChunk(chunk, cx, cz, hx + dx, baseY + wallH + 1, hz + dz, TileType.Sandstone);
        if (Math.abs(dx) === halfW || Math.abs(dz) === halfD) {
          setInChunk(chunk, cx, cz, hx + dx, baseY + wallH + 2, hz + dz, TileType.Sandstone);
        }
      }
    }
  } else {
    const overhang = 1;
    const layers = Math.min(halfW + 1, 3);
    for (let layer = 0; layer <= layers; layer++) {
      const spanX = halfW + overhang - layer;
      const spanZ = halfD + overhang;
      for (let dx = -spanX; dx <= spanX; dx++) {
        for (let dz = -spanZ; dz <= spanZ; dz++) {
          setInChunk(chunk, cx, cz, hx + dx, baseY + wallH + 1 + layer, hz + dz, roofTile);
        }
      }
    }
  }

  if (addChimney) {
    for (let dy = 1; dy <= wallH + 4; dy++) {
      setInChunk(chunk, cx, cz, hx + halfW, baseY + dy, hz - halfD + 1, TileType.Brick);
    }
  }
}

function generateChunk(
  cx: number,
  cz: number,
  seed: number,
  terrainStyle: TerrainStyle,
): Uint8Array {
  const chunk = new Uint8Array(CHUNK_SIZE * GRID_Y * CHUNK_SIZE);
  const startX = cx * CHUNK_SIZE;
  const startZ = cz * CHUNK_SIZE;

  // 1. Base deterministic column & underground generation
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    const wx = startX + lx;
    if (wx < WORLD_MIN || wx > WORLD_MAX) continue;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = startZ + lz;
      if (wz < WORLD_MIN || wz > WORLD_MAX) continue;

      const col = computeColumnInfo(wx, wz, seed, terrainStyle);

      for (let gy = 0; gy <= col.surfaceY; gy++) {
        let t = TileType.Stone;
        if (gy === 0) {
          t = TileType.Obsidian;
        } else if (gy <= 3) {
          const rDeep = hash3D(wx, gy, wz, seed + 101);
          if (rDeep > 0.965) t = TileType.MythrilOre;
          else if (rDeep > 0.28) t = TileType.Obsidian;
        } else if (gy === col.surfaceY) {
          t = col.isWater ? TileType.Water : col.topTile;
        } else if (gy >= col.surfaceY - 2) {
          t = col.subTile;
        } else {
          const r = hash3D(wx, gy, wz, seed + 77);
          if (gy <= 5 && r > 0.962) t = TileType.RubyOre;
          else if (gy <= 7 && r > 0.925) t = TileType.Crystal;
          else if (gy <= 8 && r > 0.892) t = TileType.GoldOre;
          else if (r > 0.845) t = TileType.IronOre;
          else if (r > 0.8) t = TileType.CoalOre;
        }

        // Carve Crystal Caverns pockets underground (gy 3..6)
        if (gy >= 3 && gy <= 6) {
          const caveWave = fbm2D(wx + gy * 11, wz - gy * 7, seed + 909, 2, 0.085);
          if (caveWave > 0.34) {
            t = TileType.Air;
          }
        }
        chunk[localIdx(lx, gy, lz)] = t;
      }

      // Floating Cloudspire Sky Islands across the 600x600 sky!
      if (Math.hypot(wx, wz + 3) <= 4.3) {
        chunk[localIdx(lx, 21, lz)] = TileType.Cloud;
        chunk[localIdx(lx, 22, lz)] = TileType.Grass;
        if (Math.hypot(wx, wz + 3) <= 2.4) chunk[localIdx(lx, 20, lz)] = TileType.Cloud;
      } else if (Math.abs(wx) > 35 || Math.abs(wz) > 35) {
        const skyCellX = Math.round(wx / 64) * 64;
        const skyCellZ = Math.round(wz / 64) * 64;
        const dr = Math.hypot(wx - skyCellX, wz - skyCellZ);
        if (dr <= 3.6 && hash2D(skyCellX, skyCellZ, seed + 55) > 0.45) {
          chunk[localIdx(lx, 21, lz)] = TileType.Cloud;
          chunk[localIdx(lx, 22, lz)] =
            dr < 1.5 && hash2D(wx, wz, seed + 88) > 0.7 ? TileType.GoldOre : TileType.Grass;
        }
      }
    }
  }

  // 2. Grounded Trees, Giant Mushrooms, Sakura Blossoms, Bamboo, Spires (exact terrain surfaceY!)
  const cellMinX = Math.floor((startX - 2) / 8);
  const cellMaxX = Math.floor((startX + CHUNK_SIZE + 2) / 8);
  const cellMinZ = Math.floor((startZ - 2) / 8);
  const cellMaxZ = Math.floor((startZ + CHUNK_SIZE + 2) / 8);

  for (let mx = cellMinX; mx <= cellMaxX; mx++) {
    for (let mz = cellMinZ; mz <= cellMaxZ; mz++) {
      const r = hash2D(mx, mz, seed + 303);
      if (r < 0.44) continue;
      const ax = mx * 8 + 2 + Math.floor(hash2D(mx, mz, seed + 307) * 4);
      const az = mz * 8 + 2 + Math.floor(hash2D(mx, mz, seed + 311) * 4);
      if (ax < WORLD_MIN + 3 || ax > WORLD_MAX - 3 || az < WORLD_MIN + 3 || az > WORLD_MAX - 3) continue;
      if (Math.hypot(ax, az + 4) < 24) continue; // Keep Oakhaven clear
      if (Math.hypot(ax + 30, az) < 15) continue; // Keep Duneside clear
      if (Math.hypot(ax - SPAWN_WORLD_X, az - SPAWN_WORLD_Z) < 9) continue;
      if (Math.hypot(ax - 31, az - 4) < 6) continue;
      if (Math.hypot(ax, az + 108) < 10) continue; // Frosthaven Outpost clear
      if (Math.hypot(ax - 85, az + 95) < 9) continue; // Sakura Tea Pavilion clear

      const col = computeColumnInfo(ax, az, seed, terrainStyle);
      if (col.isWater) continue; // Never spawn trees floating over water!

      const biome = col.biome;
      const baseH = col.surfaceY;
      // Ensure solid footing directly beneath tree trunk/pillar
      setInChunk(chunk, cx, cz, ax, baseH, az, col.topTile);

      if (biome === 'shroomlight_fen' || biome === 'ashwood_bog') {
        const h = 3 + Math.floor(r * 3);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.Wood);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            setInChunk(chunk, cx, cz, ax + dx, baseH + h + 1, az + dz, TileType.ShroomCap);
          }
        }
      } else if (biome === 'sakura_grove') {
        const h = 4 + Math.floor(r * 2);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.SakuraWood);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            for (let dy = h; dy <= h + 2; dy++) {
              if (dy === h + 2 && Math.abs(dx) + Math.abs(dz) > 1) continue;
              if (dx === 0 && dz === 0 && dy === h) continue;
              setInChunk(chunk, cx, cz, ax + dx, baseH + dy, az + dz, TileType.SakuraLeaves);
            }
          }
        }
      } else if (biome === 'bamboo_highland') {
        const h = 5 + Math.floor(r * 4);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.Bamboo);
      } else if (biome === 'amethyst_mesa' || biome === 'lavender_moor') {
        const h = 3 + Math.floor(r * 4);
        for (let dy = 1; dy <= h; dy++) {
          setInChunk(
            chunk,
            cx,
            cz,
            ax,
            baseH + dy,
            az,
            biome === 'lavender_moor' && dy <= 2 ? TileType.MossyStone : TileType.Amethyst,
          );
        }
      } else if (biome === 'glacier_spires') {
        const h = 4 + Math.floor(r * 4);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.Ice);
        setInChunk(chunk, cx, cz, ax, baseH + h + 1, az, TileType.Crystal);
      } else if (biome === 'emberfall_badlands' || biome === 'obsidian_caldera') {
        const h = 2 + Math.floor(r * 4);
        const bodyTile = biome === 'obsidian_caldera' ? TileType.Obsidian : TileType.Basalt;
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, bodyTile);
        setInChunk(chunk, cx, cz, ax, baseH + h + 1, az, TileType.EmberStone);
      } else if (biome === 'coral_atoll') {
        const h = 2 + Math.floor(r * 3);
        const coralTile = r > 0.72 ? TileType.Amethyst : TileType.GlassGlow;
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, coralTile);
      } else if (biome === 'sunset_dunes') {
        for (let dy = 1; dy <= 3; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.Leaves);
      } else if (biome === 'golden_savanna') {
        // Flat-top acacia tree
        const h = 4 + Math.floor(r * 2);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.Wood);
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            setInChunk(chunk, cx, cz, ax + dx, baseH + h + 1, az + dz, TileType.Leaves);
          }
        }
      } else if (biome === 'autumn_maples') {
        const h = 4 + Math.floor(r * 2);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.SakuraWood);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            for (let dy = h; dy <= h + 2; dy++) {
              if (dy === h + 2 && Math.abs(dx) + Math.abs(dz) > 1) continue;
              if (dx === 0 && dz === 0 && dy === h) continue;
              setInChunk(
                chunk,
                cx,
                cz,
                ax + dx,
                baseH + dy,
                az + dz,
                (dx + dz + dy) % 2 === 0 ? TileType.Terracotta : TileType.EmberStone,
              );
            }
          }
        }
      } else {
        // Oak / Jungle Mahogany / Snow Pine
        const h = biome === 'emerald_jungle' ? 5 + Math.floor(r * 3) : 3 + Math.floor(r * 3);
        for (let dy = 1; dy <= h; dy++) setInChunk(chunk, cx, cz, ax, baseH + dy, az, TileType.Wood);
        const rad = biome === 'emerald_jungle' ? 2 : 1;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            for (let dy = h; dy <= h + 2; dy++) {
              if (Math.abs(dx) === rad && Math.abs(dz) === rad && (dy === h + 2 || rad === 2)) continue;
              if (dy === h + 2 && Math.abs(dx) + Math.abs(dz) > 1) continue;
              if (dx === 0 && dz === 0 && dy === h) continue;
              setInChunk(
                chunk,
                cx,
                cz,
                ax + dx,
                baseH + dy,
                az + dz,
                biome === 'frostpeak_tundra' && dy === h + 2 ? TileType.Snow : TileType.Leaves,
              );
            }
          }
        }
      }
    }
  }

  // 3. Handcrafted Village Structures, Mineshaft & Secret Vaults
  // Oakhaven Roads & Plaza
  for (let wz = -17; wz <= 12; wz++) {
    for (let wx = -1; wx <= 1; wx++) setInChunk(chunk, cx, cz, wx, SURFACE_Y, wz, TileType.Cobble);
  }
  for (let wx = -13; wx <= 13; wx++) {
    for (let wz = -4; wz <= -2; wz++) setInChunk(chunk, cx, cz, wx, SURFACE_Y, wz, TileType.Cobble);
  }
  for (let wx = -4; wx <= 4; wx++) {
    for (let wz = -7; wz <= 1; wz++) {
      if (Math.hypot(wx, wz + 3) <= 4.4) setInChunk(chunk, cx, cz, wx, SURFACE_Y, wz, TileType.Cobble);
    }
  }
  const lanterns: [number, number][] = [
    [-2, 10],
    [2, 10],
    [-3, 2],
    [3, 2],
    [-6, -5],
    [6, -5],
    [-3, -12],
    [3, -12],
  ];
  for (const [lx, lz] of lanterns) {
    setInChunk(chunk, cx, cz, lx, SURFACE_Y + 1, lz, TileType.Fence);
    setInChunk(chunk, cx, cz, lx, SURFACE_Y + 2, lz, TileType.Torch);
  }

  // Oakhaven Buildings
  stampHouseIntoChunk(chunk, cx, cz, 0, SURFACE_Y, -16, 3, 2, 3, TileType.Brick, TileType.Cobble, TileType.RoofTile, 'south', true);
  stampHouseIntoChunk(chunk, cx, cz, -10, SURFACE_Y, -7, 3, 3, 3, TileType.Wood, TileType.Cobble, TileType.RoofTile, 'east', true);
  stampHouseIntoChunk(chunk, cx, cz, 10, SURFACE_Y, -4, 3, 3, 3, TileType.Cobble, TileType.Stone, TileType.Brick, 'west', true);
  stampHouseIntoChunk(chunk, cx, cz, -11, SURFACE_Y, 5, 2, 2, 3, TileType.Wood, TileType.Wood, TileType.RoofTile, 'east');
  stampHouseIntoChunk(chunk, cx, cz, 11, SURFACE_Y, 5, 2, 2, 3, TileType.Wood, TileType.Wood, TileType.RoofTile, 'west');

  // Oakhaven Windmill Tower at (9, SURFACE_Y, -13)
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      setInChunk(chunk, cx, cz, 9 + dx, SURFACE_Y, -13 + dz, TileType.Cobble);
      for (let dy = 1; dy <= 8; dy++) {
        const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        if (!edge || (dz === 2 && dx === 0 && dy <= 2)) {
          setInChunk(chunk, cx, cz, 9 + dx, SURFACE_Y + dy, -13 + dz, TileType.Air);
        } else {
          setInChunk(chunk, cx, cz, 9 + dx, SURFACE_Y + dy, -13 + dz, dy <= 3 ? TileType.Cobble : TileType.Wood);
        }
      }
      setInChunk(chunk, cx, cz, 9 + dx, SURFACE_Y + 9, -13 + dz, TileType.RoofTile);
    }
  }
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      setInChunk(chunk, cx, cz, 9 + dx, SURFACE_Y + 10, -13 + dz, TileType.RoofTile);
    }
  }

  // Oakhaven Town Bell Arch
  setInChunk(chunk, cx, cz, -1, SURFACE_Y + 1, -11, TileType.Wood);
  setInChunk(chunk, cx, cz, -1, SURFACE_Y + 2, -11, TileType.Wood);
  setInChunk(chunk, cx, cz, 1, SURFACE_Y + 1, -11, TileType.Wood);
  setInChunk(chunk, cx, cz, 1, SURFACE_Y + 2, -11, TileType.Wood);
  setInChunk(chunk, cx, cz, -1, SURFACE_Y + 3, -11, TileType.RoofTile);
  setInChunk(chunk, cx, cz, 0, SURFACE_Y + 3, -11, TileType.RoofTile);
  setInChunk(chunk, cx, cz, 1, SURFACE_Y + 3, -11, TileType.RoofTile);

  // Spring Pad hint near spawn
  setInChunk(chunk, cx, cz, 5, SURFACE_Y + 1, 10, TileType.BouncePad);

  // Duneside Oasis Village
  for (let wx = -37; wx <= -22; wx++) {
    for (let wz = -1; wz <= 1; wz++) setInChunk(chunk, cx, cz, wx, SURFACE_Y, wz, TileType.Sandstone);
  }
  stampHouseIntoChunk(chunk, cx, cz, -26, SURFACE_Y, -6, 2, 2, 3, TileType.Sandstone, TileType.Sandstone, TileType.Sandstone, 'south');
  stampHouseIntoChunk(chunk, cx, cz, -34, SURFACE_Y, 6, 2, 2, 3, TileType.Sandstone, TileType.Sandstone, TileType.Sandstone, 'north');
  stampHouseIntoChunk(chunk, cx, cz, -24, SURFACE_Y, 6, 2, 2, 3, TileType.Sandstone, TileType.Sandstone, TileType.Sandstone, 'west');

  // Frosthaven Outpost Lodge at (0, SURFACE_Y+2, -114)
  stampHouseIntoChunk(chunk, cx, cz, 0, SURFACE_Y + 2, -114, 3, 2, 3, TileType.Wood, TileType.Cobble, TileType.Snow, 'south', true);

  // Sakura Blossom Tea Pavilion at (85, SURFACE_Y+1, -100)
  stampHouseIntoChunk(chunk, cx, cz, 85, SURFACE_Y + 1, -100, 2, 2, 3, TileType.SakuraWood, TileType.Cobble, TileType.SakuraLeaves, 'south');

  // Stepped Mineshaft into Crystal Caverns at (19..24, 14)
  for (let step = 0; step < 6; step++) {
    const sx = 19 + step;
    const sy = SURFACE_Y - step;
    for (let dz = 13; dz <= 15; dz++) {
      for (let clearY = sy + 1; clearY <= SURFACE_Y + 3; clearY++) {
        setInChunk(chunk, cx, cz, sx, clearY, dz, TileType.Air);
      }
      setInChunk(chunk, cx, cz, sx, sy, dz, TileType.Cobble);
    }
    if (step % 2 === 0) setInChunk(chunk, cx, cz, sx, sy + 1, 13, TileType.Torch);
  }
  for (let wx = 24; wx <= 31; wx++) {
    for (let wz = 11; wz <= 17; wz++) {
      for (let gy = 4; gy <= 7; gy++) setInChunk(chunk, cx, cz, wx, gy, wz, TileType.Air);
      setInChunk(chunk, cx, cz, wx, 3, wz, TileType.Stone);
    }
  }
  setInChunk(chunk, cx, cz, 27, 4, 14, TileType.Crystal);
  setInChunk(chunk, cx, cz, 29, 4, 12, TileType.RubyOre);
  setInChunk(chunk, cx, cz, 25, 4, 16, TileType.Torch);

  // Barnaby's Gnome Bunker under (18, -16)
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      setInChunk(chunk, cx, cz, 18 + dx, 5, -16 + dz, TileType.Brick);
      setInChunk(chunk, cx, cz, 18 + dx, 6, -16 + dz, TileType.Air);
      setInChunk(chunk, cx, cz, 18 + dx, 7, -16 + dz, TileType.Air);
    }
  }
  setInChunk(chunk, cx, cz, 17, 6, -16, TileType.Torch);

  // Moonlit Owl Shrine cobble pad at (-18, -18)
  setInChunk(chunk, cx, cz, -18, SURFACE_Y, -18, TileType.Cobble);
  setInChunk(chunk, cx, cz, -19, SURFACE_Y, -18, TileType.Cobble);
  setInChunk(chunk, cx, cz, -17, SURFACE_Y, -18, TileType.Cobble);

  // Architect's Dev Vault at (25..31, 1..5, -17..-11)
  for (let wx = 25; wx <= 31; wx++) {
    for (let wz = -17; wz <= -11; wz++) {
      for (let gy = 1; gy <= 5; gy++) {
        const edge = wx === 25 || wx === 31 || wz === -17 || wz === -11 || gy === 1 || gy === 5;
        setInChunk(chunk, cx, cz, wx, gy, wz, edge ? TileType.SecretBrick : TileType.Air);
      }
    }
  }
  setInChunk(chunk, cx, cz, 26, 2, -14, TileType.Torch);
  setInChunk(chunk, cx, cz, 30, 2, -14, TileType.Torch);

  return chunk;
}

export function getOrGenerateChunk(world: WorldData3D, cx: number, cz: number): Uint8Array {
  const key = chunkKey(cx, cz);
  let chunk = world.chunks.get(key);
  if (!chunk) {
    chunk = generateChunk(cx, cz, world.seed, world.terrainStyle);
    world.chunks.set(key, chunk);
  }
  return chunk;
}

export function getTileWorld(world: WorldData3D, wx: number, wy: number, wz: number): TileType {
  const fx = Math.floor(wx);
  const fy = Math.floor(wy);
  const fz = Math.floor(wz);
  if (fx < WORLD_MIN || fx > WORLD_MAX || fy < 0 || fy >= GRID_Y || fz < WORLD_MIN || fz > WORLD_MAX) {
    return TileType.Air;
  }
  const [cx, cz] = worldToChunk(fx, fz);
  const chunk = getOrGenerateChunk(world, cx, cz);
  const lx = fx - cx * CHUNK_SIZE;
  const lz = fz - cz * CHUNK_SIZE;
  return chunk[localIdx(lx, fy, lz)] as TileType;
}

export function setTileWorld(
  world: WorldData3D,
  wx: number,
  wy: number,
  wz: number,
  tile: TileType,
): boolean {
  const fx = Math.floor(wx);
  const fy = Math.floor(wy);
  const fz = Math.floor(wz);
  if (fx < WORLD_MIN || fx > WORLD_MAX || fy < 0 || fy >= GRID_Y || fz < WORLD_MIN || fz > WORLD_MAX) {
    return false;
  }
  const [cx, cz] = worldToChunk(fx, fz);
  const chunk = getOrGenerateChunk(world, cx, cz);
  const lx = fx - cx * CHUNK_SIZE;
  const lz = fz - cz * CHUNK_SIZE;
  chunk[localIdx(lx, fy, lz)] = tile;
  return true;
}

export function generateWorld3D(
  seedInput: number | string = 4207,
  terrainStyle: TerrainStyle = 'valley',
): WorldData3D {
  const seed = normalizeSeed(seedInput);
  const chunks = new Map<string, Uint8Array>();
  const props: WorldProp3D[] = [
    {
      id: 'oakhaven_windmill_rotor',
      kind: 'windmill',
      x: 9.5,
      y: SURFACE_Y + 6.4,
      z: -10.1,
      interactedCount: 0,
      label: 'Oakhaven Windmill',
    },
    {
      id: 'oakhaven_bell',
      kind: 'village_bell',
      x: 0.5,
      y: SURFACE_Y + 1,
      z: -10.5,
      interactedCount: 0,
      label: 'Ring Oakhaven Bell [F]',
      eggId: 'village_bell',
    },
    {
      id: 'blacksmith_anvil',
      kind: 'anvil',
      x: 6.5,
      y: SURFACE_Y + 1,
      z: -3.5,
      interactedCount: 0,
      label: 'Blacksmith Anvil [F]',
    },
    {
      id: 'baker_oven',
      kind: 'baker_oven',
      x: -6.5,
      y: SURFACE_Y + 1,
      z: -6.5,
      interactedCount: 0,
      label: 'Clara’s Stone Oven [F]',
      eggId: 'baker_secret',
    },
    {
      id: 'wishing_well',
      kind: 'wishing_well',
      x: -29.5,
      y: SURFACE_Y + 1,
      z: 2.5,
      interactedCount: 0,
      label: 'Sandstone Wishing Well [F]',
      eggId: 'wishing_well',
    },
    {
      id: 'camp_fire',
      kind: 'campfire',
      x: -2.5,
      y: SURFACE_Y + 1,
      z: 13.5,
      interactedCount: 0,
      label: 'Warm Campfire (Craft [C])',
    },
    {
      id: 'camp_cat',
      kind: 'cat',
      x: -4.2,
      y: SURFACE_Y + 1,
      z: 13.8,
      interactedCount: 0,
      label: 'Pet Bramble the Cat [F]',
      eggId: 'camp_cat',
    },
    {
      id: 'forbidden_sign',
      kind: 'signpost',
      x: 18.5,
      y: SURFACE_Y + 1,
      z: -16.5,
      interactedCount: 0,
      label: 'Read Warning Sign [F]',
    },
    {
      id: 'barnaby_gnome',
      kind: 'gnome',
      x: 18.5,
      y: 6,
      z: -16.5,
      interactedCount: 0,
      label: 'Greet Barnaby the Gnome [F]',
      eggId: 'gnome_bunker',
    },
    {
      id: 'moon_shrine',
      kind: 'moon_shrine',
      x: -17.5,
      y: SURFACE_Y + 1,
      z: -17.5,
      interactedCount: 0,
      label: 'Inspect Owl Shrine [F]',
      eggId: 'midnight_owl',
    },
    {
      id: 'rubber_duck',
      kind: 'rubber_duck',
      x: 31.5,
      y: SURFACE_Y + 0.15,
      z: 4.5,
      interactedCount: 0,
      label: 'Squeak Rubber Duck [F]',
      eggId: 'rubber_duck',
    },
    {
      id: 'sky_cake',
      kind: 'sky_cake',
      x: 0.5,
      y: 23,
      z: -2.5,
      interactedCount: 0,
      label: 'Taste the Sky Cake [F]',
      eggId: 'sky_cake',
    },
    {
      id: 'dev_terminal',
      kind: 'dev_terminal',
      x: 28.5,
      y: 2,
      z: -14.5,
      interactedCount: 0,
      label: 'Boot Architect Terminal [F]',
      eggId: 'dev_vault',
    },
  ];

  const villages: VillageZone[] = [
    { name: 'Oakhaven Village', centerX: 0, centerZ: -6, radius: 20, buildingsCount: 6 },
    { name: 'Duneside Oasis', centerX: -30, centerZ: 0, radius: 14, buildingsCount: 3 },
    { name: 'Frosthaven Outpost', centerX: 0, centerZ: -112, radius: 12, buildingsCount: 1 },
  ];

  const villagers: VillagerNPC[] = [
    {
      id: 'villager_rowan',
      name: 'Elder Rowan',
      title: 'Village Mayor',
      role: 'elder',
      village: 'Oakhaven',
      x: 0.5,
      y: SURFACE_Y + 1,
      z: -12.5,
      homeX: 0.5,
      homeZ: -12.5,
      yaw: 0,
      walkPhase: 0,
      wanderTimer: 2,
      talkCount: 0,
      giftDone: false,
      lines: [
        'Welcome to Oakhaven! Twenty vast biomes span 600 blocks around our valley—open your World Atlas [G] to chart them.',
        'Ring our brass Town Bell five times to honor the old valley charter!',
        'Craft the Sundial Relic at your bench [C] or discover all 10 secrets to master Hollowvale.',
      ],
    },
    {
      id: 'villager_clara',
      name: 'Clara',
      title: 'Master Baker',
      role: 'baker',
      village: 'Oakhaven',
      x: -5.5,
      y: SURFACE_Y + 1,
      z: -5.5,
      homeX: -5.5,
      homeZ: -5.5,
      yaw: Math.PI * 0.5,
      walkPhase: 1.2,
      wanderTimer: 1.5,
      talkCount: 0,
      giftDone: false,
      lines: [
        'Fresh honey bread straight from the brick hearth! Take two warm loaves for your journey.',
        'Peek at my stone oven outside—or whisper "cookie" when nobody is watching.',
        'You can bake extra Honey Bread anytime at the Crafting Bench [C]!',
      ],
    },
    {
      id: 'villager_torin',
      name: 'Torin',
      title: 'Master Weaponsmith',
      role: 'blacksmith',
      village: 'Oakhaven',
      x: 5.5,
      y: SURFACE_Y + 1,
      z: -3.2,
      homeX: 5.5,
      homeZ: -3.2,
      yaw: -Math.PI * 0.5,
      walkPhase: 2.3,
      wanderTimer: 2.5,
      talkCount: 0,
      giftDone: false,
      lines: [
        'My forge crafts 10 distinct weapons—from Runic Crossbows and Firestaffs to Stormcaller Spears and Shadow Katanas!',
        'Take these Spring Pads, Powder Kegs, and Iron Ingots to get started.',
        'Mine Mythril deep below layer 3 to temper the fastest blade in Hollowvale.',
      ],
    },
    {
      id: 'villager_pip',
      name: 'Pip',
      title: 'Egg Collector',
      role: 'collector',
      village: 'Oakhaven',
      x: -2.8,
      y: SURFACE_Y + 1,
      z: 2.8,
      homeX: -2.8,
      homeZ: 2.8,
      yaw: 0.4,
      walkPhase: 0.8,
      wanderTimer: 1.8,
      talkCount: 0,
      giftDone: false,
      lines: [
        'Have you pet Bramble by the campfire three times? And try typing the classic Konami code!',
        'Press [G] anytime to open the 20-Biome World Atlas and fast-travel across the 600×600 valley.',
        'Press [J] to check your Secrets Journal clues!',
      ],
    },
    {
      id: 'villager_zayn',
      name: 'Merchant Zayn',
      title: 'Oasis Caravaner',
      role: 'merchant',
      village: 'Duneside',
      x: -27.5,
      y: SURFACE_Y + 1,
      z: 0.5,
      homeX: -27.5,
      homeZ: 0.5,
      yaw: Math.PI * 0.4,
      walkPhase: 1.9,
      wanderTimer: 2.2,
      talkCount: 0,
      giftDone: false,
      lines: [
        'Welcome to Duneside Oasis! Take this Ancient Coin for our carved Sandstone Wishing Well.',
        'Amethyst Crystal Mesa lies north, and Golden Sun Savanna stretches far to the west.',
        'Keep your Frostbite Wand or Shortbow handy against Sand Golems!',
      ],
    },
    {
      id: 'villager_hana',
      name: 'Hana',
      title: 'Sakura Herbalist',
      role: 'collector',
      village: 'Sakura Grove',
      x: 85.5,
      y: SURFACE_Y + 2,
      z: -92.5,
      homeX: 85.5,
      homeZ: -92.5,
      yaw: 0,
      walkPhase: 0.5,
      wanderTimer: 2.0,
      talkCount: 0,
      giftDone: false,
      lines: [
        'The cherry blossoms fall softly all year in Sakura Grove. Take these Berry Tonics!',
        'Keep heading northeast to reach Autumn Maple Ridge, or east for Emerald Canopy Jungle.',
        'South past Shroomlight Fen lies the misty Jade Bamboo Highland.',
      ],
    },
    {
      id: 'villager_kael',
      name: 'Ranger Kael',
      title: 'Frostpeak Scout',
      role: 'elder',
      village: 'Frosthaven',
      x: 3.5,
      y: SURFACE_Y + 3,
      z: -109.5,
      homeX: 3.5,
      homeZ: -109.5,
      yaw: -0.4,
      walkPhase: 1.1,
      wanderTimer: 2.4,
      talkCount: 0,
      giftDone: false,
      lines: [
        'Stay warm out here in Frostpeak Tundra! Further north tower the Glacier Ice Spires.',
        'Take these Cave Crystals and Iron—perfect for crafting Frostbite Wands or Runic Crossbows.',
        'To the far west shimmer Lavender Star Moor and the Amethyst Mesas.',
      ],
    },
  ];

  const enemySeeds: { kind: Enemy3D['kind']; x: number; y: number; z: number }[] = [
    { kind: 'slime', x: 16, y: SURFACE_Y + 2, z: 22 },
    { kind: 'slime', x: -16, y: SURFACE_Y + 2, z: 22 },
    { kind: 'slime', x: 10, y: SURFACE_Y + 2, z: -26 },
    { kind: 'wisp', x: 34, y: SURFACE_Y + 3, z: -6 },
    { kind: 'wisp', x: 40, y: SURFACE_Y + 3, z: 12 },
    { kind: 'wisp', x: -12, y: SURFACE_Y + 3, z: -26 },
    { kind: 'golem', x: -38, y: SURFACE_Y + 3, z: -15 },
    { kind: 'golem', x: -38, y: SURFACE_Y + 3, z: 18 },
    { kind: 'beetle', x: 26, y: 5, z: 14 },
    { kind: 'beetle', x: 10, y: 5, z: 6 },
    { kind: 'beetle', x: -12, y: 5, z: -8 },
    // Outer biome guardians across all 20 biomes
    { kind: 'golem', x: -8, y: SURFACE_Y + 6, z: -116 },
    { kind: 'slime', x: 12, y: SURFACE_Y + 6, z: -115 },
    { kind: 'beetle', x: 4, y: SURFACE_Y + 6, z: 114 },
    { kind: 'golem', x: -12, y: SURFACE_Y + 6, z: 112 },
    { kind: 'wisp', x: 92, y: SURFACE_Y + 5, z: -90 },
    { kind: 'slime', x: 92, y: SURFACE_Y + 5, z: 98 },
    { kind: 'beetle', x: -90, y: SURFACE_Y + 6, z: -92 },
    { kind: 'slime', x: -90, y: SURFACE_Y + 4, z: 98 },
    { kind: 'golem', x: 6, y: SURFACE_Y + 7, z: -182 },
    { kind: 'beetle', x: -6, y: SURFACE_Y + 7, z: 182 },
    { kind: 'slime', x: -176, y: SURFACE_Y + 5, z: 6 },
    { kind: 'wisp', x: 176, y: SURFACE_Y + 5, z: 6 },
    { kind: 'wisp', x: 176, y: SURFACE_Y + 6, z: -176 },
    { kind: 'slime', x: 176, y: SURFACE_Y + 4, z: 176 },
    { kind: 'beetle', x: -176, y: SURFACE_Y + 5, z: -176 },
    { kind: 'slime', x: -176, y: SURFACE_Y + 4, z: 176 },
  ];

  const initialEnemies: Enemy3D[] = enemySeeds.map((s, idx) => {
    const maxHp = s.kind === 'golem' ? 70 : s.kind === 'beetle' ? 50 : s.kind === 'wisp' ? 35 : 28;
    return {
      id: idx + 1,
      kind: s.kind,
      x: s.x + 0.5,
      y: s.y,
      z: s.z + 0.5,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: s.kind === 'golem' ? 0.62 : 0.42,
      height: s.kind === 'golem' ? 1.55 : s.kind === 'wisp' ? 1.0 : 0.85,
      hp: maxHp,
      maxHp,
      yaw: 0,
      state: 'patrol',
      stateTimer: 0.8 + (idx % 3) * 0.4,
      hitFlash: 0,
      slowTimer: 0,
      koTimer: 0,
      onGround: false,
      homeX: s.x + 0.5,
      homeZ: s.z + 0.5,
    };
  });

  const world: WorldData3D = {
    seed,
    terrainStyle,
    chunks,
    props,
    villagers,
    villages,
    initialEnemies,
  };

  // Pre-warm starting 5x5 chunk area around Oakhaven Village
  for (let cx = -2; cx <= 2; cx++) {
    for (let cz = -2; cz <= 2; cz++) {
      getOrGenerateChunk(world, cx, cz);
    }
  }

  return world;
}
