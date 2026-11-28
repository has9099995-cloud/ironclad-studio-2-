import {
  SPAWN_TILE_X,
  TILE_SIZE,
  TileType,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type ItemId,
  type WorldProp,
} from './types';

export interface WorldData {
  width: number;
  height: number;
  tiles: Uint8Array;
  surfaceY: Int16Array;
  props: WorldProp[];
  spawnX: number;
  spawnY: number;
}

function hash2d(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function valueNoise1d(x: number, seed: number): number {
  const xi = Math.floor(x);
  const xf = x - xi;
  const u = xf * xf * (3 - 2 * xf);
  const a = hash2d(xi, 0, seed);
  const b = hash2d(xi + 1, 0, seed);
  return a + (b - a) * u;
}

function fbm1d(x: number, seed: number): number {
  return (
    valueNoise1d(x * 0.06, seed) * 0.6 +
    valueNoise1d(x * 0.15, seed + 17) * 0.28 +
    valueNoise1d(x * 0.32, seed + 53) * 0.12
  );
}

export function getBiomeName(tileX: number, tileY: number): string {
  if (tileY < 26) return 'Cloudspire Reach';
  if (tileY > 68) return 'Obsidian Depths';
  if (tileY > 52) return 'Crystal Caverns';
  if (tileX < 74) return 'Sunset Dunes';
  if (tileX > 168) return 'Shroomlight Fen';
  return 'Whispering Woods';
}

export function isSolidTile(tile: TileType): boolean {
  return (
    tile !== TileType.Air &&
    tile !== TileType.Torch &&
    tile !== TileType.Water &&
    tile !== TileType.Campfire &&
    tile !== TileType.Leaves
  );
}

export function isPassableTile(tile: TileType): boolean {
  return !isSolidTile(tile);
}

export function isMineableTile(tile: TileType): boolean {
  return tile !== TileType.Air && tile !== TileType.Water && tile !== TileType.Campfire;
}

export function getTileMaxHp(tile: TileType): number {
  switch (tile) {
    case TileType.Dirt:
    case TileType.Grass:
    case TileType.Sand:
    case TileType.Leaves:
    case TileType.Cloud:
    case TileType.Torch:
    case TileType.TNT:
    case TileType.BouncePad:
      return 1;
    case TileType.Wood:
    case TileType.ShroomCap:
      return 2;
    case TileType.Stone:
    case TileType.Sandstone:
    case TileType.CoalOre:
    case TileType.Brick:
      return 3;
    case TileType.GoldOre:
    case TileType.Crystal:
    case TileType.SecretBrick:
      return 4;
    case TileType.Obsidian:
      return 5;
    default:
      return 99;
  }
}

export function getTileDrop(tile: TileType): { itemId: ItemId; count: number } | null {
  switch (tile) {
    case TileType.Grass:
    case TileType.Dirt:
      return { itemId: 'dirt', count: 1 };
    case TileType.Stone:
    case TileType.Brick:
    case TileType.SecretBrick:
    case TileType.Obsidian:
      return { itemId: 'stone', count: 1 };
    case TileType.Wood:
    case TileType.ShroomCap:
      return { itemId: 'wood', count: 1 };
    case TileType.Leaves:
      return Math.random() < 0.35 ? { itemId: 'wood', count: 1 } : null;
    case TileType.Sand:
    case TileType.Sandstone:
      return { itemId: 'sand', count: 1 };
    case TileType.CoalOre:
      return { itemId: 'coal', count: 1 };
    case TileType.GoldOre:
      return { itemId: 'gold', count: 1 };
    case TileType.Crystal:
      return { itemId: 'crystal', count: 1 };
    case TileType.Torch:
      return { itemId: 'torch', count: 1 };
    case TileType.BouncePad:
      return { itemId: 'bounce_pad', count: 1 };
    case TileType.TNT:
      return { itemId: 'tnt', count: 1 };
    case TileType.Cloud:
      return { itemId: 'wood', count: 1 };
    default:
      return null;
  }
}

export function generateWorld(seed = 4207): WorldData {
  const width = WORLD_WIDTH;
  const height = WORLD_HEIGHT;
  const tiles = new Uint8Array(width * height);
  const surfaceY = new Int16Array(width);

  const setTile = (x: number, y: number, t: TileType) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    tiles[y * width + x] = t;
  };
  const getTile = (x: number, y: number): TileType => {
    if (x < 0 || x >= width || y < 0 || y >= height) return TileType.Obsidian;
    return tiles[y * width + x] as TileType;
  };

  // 1. Compute terrain height profile with guaranteed flat clearing around spawn & key landmarks
  for (let x = 0; x < width; x++) {
    let base = 42 + Math.round((fbm1d(x, seed) - 0.5) * 12);
    // Flatten spawn clearing (x: 112..128)
    if (x >= 112 && x <= 128) {
      base = 42;
    }
    // Flatten sign zone (x: 138..146)
    if (x >= 138 && x <= 146) {
      base = 42;
    }
    // Flatten Moon Shrine clearing (x: 92..100)
    if (x >= 92 && x <= 100) {
      base = 42;
    }
    // Flatten Wishing Well clearing in Sunset Dunes (x: 42..52)
    if (x >= 42 && x <= 52) {
      base = 43;
    }
    // Flatten Shroomlight Lagoon basin in East (x: 186..202)
    if (x >= 186 && x <= 202) {
      base = 43;
    }
    surfaceY[x] = base;
  }

  // 2. Fill strata
  for (let x = 0; x < width; x++) {
    const sy = surfaceY[x];
    const isDesert = x < 74;
    const isFen = x > 168;
    for (let y = sy; y < height; y++) {
      if (y >= height - 2) {
        setTile(x, y, TileType.Obsidian);
      } else if (y === sy) {
        setTile(x, y, isDesert ? TileType.Sand : TileType.Grass);
      } else if (y < sy + 4) {
        setTile(x, y, isDesert ? TileType.Sand : TileType.Dirt);
      } else if (y < sy + 8 && isDesert) {
        setTile(x, y, TileType.Sandstone);
      } else {
        // Underground stone + ore + caves
        const r = hash2d(x, y, seed + 99);
        const caveNoise =
          valueNoise1d(x * 0.25 + y * 0.13, seed + 301) * 0.5 +
          valueNoise1d(y * 0.27 - x * 0.11, seed + 509) * 0.5;
        if (y > sy + 7 && y < height - 6 && caveNoise > 0.69) {
          setTile(x, y, TileType.Air);
        } else if (y > 70 && r < 0.14) {
          setTile(x, y, TileType.Obsidian);
        } else if (y > 54 && r < 0.08) {
          setTile(x, y, TileType.Crystal);
        } else if (y > 50 && r < 0.12) {
          setTile(x, y, TileType.GoldOre);
        } else if (y > sy + 5 && r < 0.18) {
          setTile(x, y, TileType.CoalOre);
        } else {
          setTile(x, y, isFen && y < sy + 8 ? TileType.Dirt : TileType.Stone);
        }
      }
    }
  }

  // 3. Carve Shroomlight Fen lagoon + place Lonely Rubber Duck
  for (let x = 189; x <= 198; x++) {
    setTile(x, 43, TileType.Water);
    setTile(x, 44, TileType.Water);
    setTile(x, 45, TileType.Dirt);
  }

  // 4. Plant trees and giant mushrooms (keep spawn clearing x 114..127 and landmark zones clear)
  for (let x = 8; x < width - 8; x += 5) {
    const sy = surfaceY[x];
    if (x >= 112 && x <= 128) continue;
    if (x >= 138 && x <= 146) continue;
    if (x >= 92 && x <= 101) continue;
    if (x >= 40 && x <= 55) continue;
    if (x >= 184 && x <= 204) continue;
    const r = hash2d(x, sy, seed + 777);
    if (x > 168 && r > 0.35) {
      // Giant Shroomlight
      const h = 4 + (x % 3);
      for (let dy = 1; dy <= h; dy++) {
        setTile(x, sy - dy, TileType.Wood);
      }
      for (let dx = -2; dx <= 2; dx++) {
        setTile(x + dx, sy - h - 1, TileType.ShroomCap);
      }
      setTile(x - 1, sy - h - 2, TileType.ShroomCap);
      setTile(x, sy - h - 2, TileType.ShroomCap);
      setTile(x + 1, sy - h - 2, TileType.ShroomCap);
    } else if (x >= 74 && x <= 168 && r > 0.35) {
      // Forest Oak
      const h = 4 + (x % 2);
      for (let dy = 1; dy <= h; dy++) {
        setTile(x, sy - dy, TileType.Wood);
      }
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = 0; dy <= 1; dy++) {
          setTile(x + dx, sy - h - dy, TileType.Leaves);
        }
      }
      setTile(x, sy - h - 2, TileType.Leaves);
    }
  }

  // 5. Easter Egg Structure: Skyborne Cake Island (high above Whispering Woods at x 112..126, y 20)
  for (let x = 113; x <= 125; x++) {
    setTile(x, 21, TileType.Cloud);
    if (x >= 115 && x <= 123) {
      setTile(x, 22, TileType.Cloud);
    }
  }
  setTile(114, 20, TileType.Torch);
  setTile(124, 20, TileType.Torch);
  // Stepping cloud ledges to aid sky exploration
  for (let x = 104; x <= 108; x++) setTile(x, 30, TileType.Cloud);
  for (let x = 128; x <= 132; x++) setTile(x, 27, TileType.Cloud);

  // 6. Easter Egg Structure: Hidden Gnome Bunker directly under sign at x = 142
  for (let x = 139; x <= 145; x++) {
    for (let y = 47; y <= 50; y++) {
      if (x === 139 || x === 145 || y === 50) {
        setTile(x, y, TileType.Brick);
      } else {
        setTile(x, y, TileType.Air);
      }
    }
  }
  setTile(140, 48, TileType.Torch);
  setTile(144, 48, TileType.Torch);
  // Ensure roof above bunker (y = 43..46) is dirt/stone so player has to dig down!
  setTile(142, 42, TileType.Grass);
  for (let y = 43; y <= 46; y++) {
    setTile(142, y, y < 45 ? TileType.Dirt : TileType.Brick);
  }

  // 7. Easter Egg Structure: Deep Architect's Breakroom / Dev Vault (x 172..180, y 73..77)
  for (let x = 171; x <= 181; x++) {
    for (let y = 72; y <= 78; y++) {
      if (x === 171 || x === 181 || y === 72 || y === 78) {
        setTile(x, y, TileType.SecretBrick);
      } else {
        setTile(x, y, TileType.Air);
      }
    }
  }
  setTile(173, 76, TileType.Torch);
  setTile(179, 76, TileType.Torch);
  setTile(176, 77, TileType.GoldOre);

  // 8. Sunset Dunes Pyramid Ruin near x = 28..38
  for (let step = 0; step < 5; step++) {
    for (let x = 28 + step; x <= 38 - step; x++) {
      setTile(x, surfaceY[33] - 1 - step, TileType.Sandstone);
    }
  }

  // Ensure player spawn area is completely clear above surface
  for (let x = SPAWN_TILE_X - 3; x <= SPAWN_TILE_X + 3; x++) {
    for (let y = 35; y < 42; y++) {
      if (getTile(x, y) !== TileType.Air) {
        setTile(x, y, TileType.Air);
      }
    }
  }
  // Place cozy camp log/torches near spawn
  setTile(SPAWN_TILE_X - 4, 41, TileType.Torch);
  setTile(SPAWN_TILE_X + 4, 41, TileType.Torch);

  const props: WorldProp[] = [
    {
      id: 'prop_campfire',
      kind: 'campfire',
      tileX: SPAWN_TILE_X + 4,
      tileY: 41,
      interactedCount: 0,
      label: 'Warm by Campfire [F]',
    },
    {
      id: 'prop_cat',
      kind: 'cat',
      tileX: SPAWN_TILE_X + 2,
      tileY: 41,
      interactedCount: 0,
      label: 'Pet Bramble [F / Click]',
      eggId: 'camp_cat',
    },
    {
      id: 'prop_signpost',
      kind: 'signpost',
      tileX: 142,
      tileY: 41,
      interactedCount: 0,
      label: 'Read Sign [F / Click]',
    },
    {
      id: 'prop_gnome',
      kind: 'gnome',
      tileX: 142,
      tileY: 49,
      interactedCount: 0,
      label: 'Talk to Barnaby [F / Click]',
      eggId: 'gnome_bunker',
    },
    {
      id: 'prop_duck',
      kind: 'rubber_duck',
      tileX: 194,
      tileY: 42,
      interactedCount: 0,
      label: 'Squeak Duck [F / Click]',
      eggId: 'rubber_duck',
    },
    {
      id: 'prop_cake',
      kind: 'sky_cake',
      tileX: 119,
      tileY: 20,
      interactedCount: 0,
      label: 'Eat Sky Cake [F / Click]',
      eggId: 'sky_cake',
    },
    {
      id: 'prop_well',
      kind: 'wishing_well',
      tileX: 47,
      tileY: 42,
      interactedCount: 0,
      label: 'Make a Wish [F / Click]',
      eggId: 'wishing_well',
    },
    {
      id: 'prop_terminal',
      kind: 'dev_terminal',
      tileX: 176,
      tileY: 76,
      interactedCount: 0,
      label: 'Sip Dev Espresso [F / Click]',
      eggId: 'dev_vault',
    },
    {
      id: 'prop_moon_shrine',
      kind: 'moon_shrine',
      tileX: 96,
      tileY: 41,
      interactedCount: 0,
      label: 'Moonlit Shrine [F / Click]',
      eggId: 'midnight_owl',
    },
  ];

  return {
    width,
    height,
    tiles,
    surfaceY,
    props,
    spawnX: SPAWN_TILE_X * TILE_SIZE,
    spawnY: 42 * TILE_SIZE - 38,
  };
}
