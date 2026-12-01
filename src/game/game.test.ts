import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIOME_CATALOG,
  computeColumnInfo,
  generateWorld3D,
  getBiomeId3D,
  getBiomeName3D,
  getTileWorld,
  isSolidTile,
  normalizeSeed,
} from './world3d';
import {
  filterSandboxFunctions,
  getFunctionCategoryCounts,
  SANDBOX_FUNCTION_MAP,
  SANDBOX_FUNCTIONS,
} from './functions900';
import {
  executeFloraPlanting,
  executeStructureBlueprint,
  executeTerraformOp,
} from './functionBuilders';
import {
  advanceKeyBuffer,
  EASTER_EGGS,
  matchesKonamiSequence,
  matchesSecretWord,
} from './secrets';
import {
  CRAFTING_RECIPES,
  ITEM_DEFINITIONS,
  WEAPON_STATS,
  applyCraftRecipe,
  canCraftRecipe,
  createInitialInventory,
} from './recipes';
import {
  canPlaceBlockAt3D,
  computeFallDamage3D,
  isWithinReach3D,
  raycastVoxel,
  stepBodyPhysics3D,
} from './physics3d';
import {
  SPAWN_WORLD_X,
  SPAWN_WORLD_Y,
  SPAWN_WORLD_Z,
  SURFACE_Y,
  TileType,
  WORLD_MAX,
  WORLD_MIN,
  WORLD_SPAN,
  type BiomeId,
  type ItemId,
  type WeaponItemId,
} from './types';

test('3D world generation creates 3 villages, 7 NPCs, open spawn, and all 10 secret landmarks', () => {
  const world = generateWorld3D(4207);

  // Open spawn clearing in Sunmeadow
  assert.equal(getTileWorld(world, SPAWN_WORLD_X, SURFACE_Y + 0.5, SPAWN_WORLD_Z), TileType.Grass);
  assert.equal(getTileWorld(world, SPAWN_WORLD_X, SURFACE_Y + 1.5, SPAWN_WORLD_Z), TileType.Air);
  assert.equal(getTileWorld(world, SPAWN_WORLD_X, SURFACE_Y + 2.5, SPAWN_WORLD_Z), TileType.Air);

  // Villages & NPCs
  assert.equal(world.villages.length, 3);
  assert.equal(world.villagers.length, 7);
  assert.ok(world.villagers.some((v) => v.name === 'Elder Rowan' && v.village === 'Oakhaven'));
  assert.ok(world.villagers.some((v) => v.name === 'Merchant Zayn' && v.village === 'Duneside'));
  assert.ok(world.villagers.some((v) => v.name === 'Hana' && v.village === 'Sakura Grove'));
  assert.ok(world.villagers.some((v) => v.name === 'Ranger Kael' && v.village === 'Frosthaven'));

  // Oakhaven cobblestone avenue & Windmill tower
  assert.equal(getTileWorld(world, 0.5, SURFACE_Y + 0.5, -5.5), TileType.Cobble);
  assert.ok(world.props.some((p) => p.kind === 'windmill'));
  assert.ok(world.props.some((p) => p.kind === 'village_bell' && p.eggId === 'village_bell'));
  assert.ok(world.props.some((p) => p.kind === 'baker_oven' && p.eggId === 'baker_secret'));

  // Cloudspire floating island + Dev Vault
  assert.equal(getTileWorld(world, 0.5, 22.5, -2.5), TileType.Grass);
  assert.equal(getTileWorld(world, 25.5, 3.5, -14.5), TileType.SecretBrick);
  assert.equal(getTileWorld(world, 28.5, 3.5, -14.5), TileType.Air);

  // All 10 easter eggs in metadata
  assert.equal(EASTER_EGGS.length, 10);
});

test('all 20 biomes and 600x600 world bounds resolve and generate blocks cleanly', () => {
  assert.equal(WORLD_MIN, -300);
  assert.equal(WORLD_MAX, 299);
  assert.equal(WORLD_SPAN, 600);
  assert.equal(BIOME_CATALOG.length, 20);

  const expectedBiomes: BiomeId[] = [
    'oakhaven',
    'whispering_woods',
    'sunset_dunes',
    'shroomlight_fen',
    'frostpeak_tundra',
    'emberfall_badlands',
    'sakura_grove',
    'bamboo_highland',
    'amethyst_mesa',
    'sunken_mangroves',
    'glacier_spires',
    'obsidian_caldera',
    'golden_savanna',
    'emerald_jungle',
    'autumn_maples',
    'coral_atoll',
    'lavender_moor',
    'ashwood_bog',
    'cloudspire',
    'crystal_caverns',
  ];
  const catalogIds = new Set(BIOME_CATALOG.map((b) => b.id));
  for (const id of expectedBiomes) {
    assert.ok(catalogIds.has(id), `Missing biome ${id} in BIOME_CATALOG`);
  }

  // Verify every biome waystone resolves back to its biome ID
  for (const b of BIOME_CATALOG) {
    assert.equal(
      getBiomeId3D(b.waystone.x, b.waystone.y, b.waystone.z),
      b.id,
      `Waystone for ${b.id} did not resolve to itself`,
    );
  }

  assert.equal(getBiomeName3D(0.5, SURFACE_Y + 1, -4.5), 'Oakhaven Village');
  assert.equal(getBiomeName3D(-29, SURFACE_Y + 1, 0), 'Sunset Dunes & Oasis');
  assert.equal(getBiomeName3D(85.5, SURFACE_Y + 2, -95.5), 'Sakura Blossom Grove');
  assert.equal(getBiomeName3D(0.5, SURFACE_Y + 3, -108.5), 'Frostpeak Tundra');
  assert.equal(getBiomeName3D(0.5, SURFACE_Y + 4, -180.5), 'Glacier Ice Spires');
  assert.equal(getBiomeName3D(175.5, SURFACE_Y + 2, 0.5), 'Emerald Canopy Jungle');
  assert.equal(getBiomeName3D(-175.5, SURFACE_Y + 2, 0.5), 'Golden Sun Savanna');
  assert.equal(getBiomeName3D(0, 23, -3), 'Cloudspire Reach');
  assert.equal(getBiomeName3D(10, 6, 10), 'Crystal Caverns');

  // Lazy chunk generation across the full 600x600 bounds
  const world = generateWorld3D(4207);
  assert.equal(getTileWorld(world, -290.5, 0.5, -290.5), TileType.Obsidian);
  assert.equal(getTileWorld(world, 290.5, 0.5, 290.5), TileType.Obsidian);
  assert.notEqual(getTileWorld(world, -290.5, 1, -290.5), TileType.Air);
  assert.notEqual(getTileWorld(world, 290.5, 1, 290.5), TileType.Air);
  assert.equal(getTileWorld(world, 310, SURFACE_Y, 0), TileType.Air);
});

test('trees and flora anchor directly to terrain surface with zero floating trunks', () => {
  const world = generateWorld3D('forest-check', 'highlands');
  const sampleRegions = [
    { x0: 8, z0: -48 }, // whispering_woods
    { x0: 58, z0: -86 }, // sakura_grove (wild forest outside tea pavilion)
    { x0: 72, z0: 84 }, // bamboo_highland
    { x0: -8, z0: -102 }, // frostpeak_tundra (wild snow pines outside lodge)
    { x0: 164, z0: -12 }, // emerald_jungle
    { x0: 164, z0: -188 }, // autumn_maples
    { x0: -188, z0: -12 }, // golden_savanna
  ];

  let trunksChecked = 0;
  for (const reg of sampleRegions) {
    for (let x = reg.x0; x < reg.x0 + 24; x++) {
      for (let z = reg.z0; z < reg.z0 + 24; z++) {
        const col = computeColumnInfo(x, z, world.seed, world.terrainStyle);
        // Check lowest trunk/bamboo block above ground (exclude underground caves & cloudspire >= 20)
        for (let y = col.surfaceY; y < 20; y++) {
          const tile = getTileWorld(world, x + 0.5, y + 0.5, z + 0.5);
          if (tile === TileType.Wood || tile === TileType.SakuraWood || tile === TileType.Bamboo) {
            const below = getTileWorld(world, x + 0.5, y - 0.5, z + 0.5);
            const supported =
              below === tile ||
              (y === col.surfaceY + 1 && isSolidTile(below) && below !== TileType.Water);
            assert.ok(
              supported,
              `Floating trunk detected at (${x}, ${y}, ${z}): tile=${tile}, below=${below}, surfaceY=${col.surfaceY}`,
            );
            trunksChecked++;
            break;
          }
        }
      }
    }
  }
  assert.ok(trunksChecked >= 15, `Expected at least 15 tree trunks checked, got ${trunksChecked}`);
});

test('world seed and terrain styles produce deterministic, distinct landscapes', () => {
  assert.equal(normalizeSeed('4207'), 4207);
  assert.equal(normalizeSeed('Hollowvale'), normalizeSeed('Hollowvale'));
  assert.notEqual(normalizeSeed('Hollowvale'), normalizeSeed('CrimsonPeak'));

  const worldA1 = generateWorld3D('Hollowvale', 'valley');
  const worldA2 = generateWorld3D('Hollowvale', 'valley');
  const worldB = generateWorld3D('CrimsonPeak', 'valley');

  // Same seed is identical, different seed varies outer terrain
  let diffSeeds = 0;
  for (let x = -180; x <= 180; x += 20) {
    for (let z = -180; z <= 180; z += 20) {
      const cA1 = computeColumnInfo(x, z, worldA1.seed, 'valley');
      const cA2 = computeColumnInfo(x, z, worldA2.seed, 'valley');
      const cB = computeColumnInfo(x, z, worldB.seed, 'valley');
      assert.equal(cA1.surfaceY, cA2.surfaceY);
      if (cA1.surfaceY !== cB.surfaceY) diffSeeds++;
    }
  }
  assert.ok(diffSeeds > 20, `Expected differing surface elevations between seeds, got ${diffSeeds}`);

  // Different terrain styles produce distinct elevation profiles
  const styles = ['valley', 'highlands', 'archipelago', 'mesas'] as const;
  const profiles = styles.map((style) => {
    let sum = 0;
    let waterCount = 0;
    for (let x = -160; x <= 160; x += 16) {
      for (let z = -160; z <= 160; z += 16) {
        const col = computeColumnInfo(x, z, 7777, style);
        sum += col.surfaceY;
        if (col.isWater) waterCount++;
      }
    }
    return { style, sum, waterCount };
  });

  const highlands = profiles.find((p) => p.style === 'highlands')!;
  const archipelago = profiles.find((p) => p.style === 'archipelago')!;
  assert.ok(
    highlands.sum > archipelago.sum,
    `Expected highlands total height (${highlands.sum}) > archipelago (${archipelago.sum})`,
  );
  assert.ok(
    archipelago.waterCount > highlands.waterCount,
    `Expected archipelago water (${archipelago.waterCount}) > highlands (${highlands.waterCount})`,
  );
});

test('10 distinct weapons and 600+ starter building blocks are configured', () => {
  const weaponIds = Object.keys(WEAPON_STATS) as WeaponItemId[];
  assert.equal(weaponIds.length, 10);

  for (const wid of weaponIds) {
    assert.ok(ITEM_DEFINITIONS[wid].isWeapon, `${wid} should be flagged as weapon`);
    assert.ok(WEAPON_STATS[wid].damage > 0);
  }

  // Every non-starter weapon (plus bow/warhammer) has a crafting recipe
  const craftedOutputs = new Set(CRAFTING_RECIPES.map((r) => r.outputId));
  for (const wid of weaponIds) {
    if (wid !== 'sword') {
      assert.ok(craftedOutputs.has(wid), `Weapon ${wid} should have a crafting recipe`);
    }
  }

  const inv = createInitialInventory();
  const builderIds: ItemId[] = [
    'dirt',
    'stone',
    'cobble',
    'wood',
    'sand',
    'sandstone',
    'brick',
    'roof_tile',
    'glass_glow',
  ];
  const totalStarterBlocks = builderIds.reduce((sum, id) => sum + inv[id], 0);
  assert.ok(totalStarterBlocks >= 600, `Expected >= 600 starter blocks, got ${totalStarterBlocks}`);
});

test('konami code and secret phrase detectors match reliably', () => {
  let buf: string[] = [];
  const keys = [
    'x',
    'ArrowUp',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowLeft',
    'ArrowRight',
    'b',
    'a',
  ];
  for (const k of keys) {
    buf = advanceKeyBuffer(buf, k);
  }
  assert.equal(matchesKonamiSequence(buf), true);

  let wordBuf: string[] = [];
  for (const ch of ['c', 'o', 'o', 'k', 'i', 'e']) {
    wordBuf = advanceKeyBuffer(wordBuf, ch);
  }
  assert.equal(matchesSecretWord(wordBuf, 'cookie'), true);
  assert.equal(matchesSecretWord(wordBuf, 'xyzzy'), false);
});

test('expanded crafting recipes validate ingredients and deduct/add counts cleanly', () => {
  const inv = createInitialInventory();
  const cobbleRecipe = CRAFTING_RECIPES.find((r) => r.id === 'craft_cobble')!;
  assert.equal(canCraftRecipe(cobbleRecipe, inv), true);

  const after = applyCraftRecipe(cobbleRecipe, inv)!;
  assert.equal(after.stone, inv.stone - 4);
  assert.equal(after.cobble, inv.cobble + 12);

  const katanaRecipe = CRAFTING_RECIPES.find((r) => r.id === 'craft_shadow_katana')!;
  assert.equal(canCraftRecipe(katanaRecipe, inv), false);
  assert.equal(applyCraftRecipe(katanaRecipe, inv), null);
});

test('3D physics settles on ground, bounces on Spring Pad, and raycasts blocks accurately', () => {
  const world = generateWorld3D(4207);
  const body = {
    x: SPAWN_WORLD_X,
    y: SURFACE_Y + 2.2,
    z: SPAWN_WORLD_Z,
    vx: 0,
    vy: -2,
    vz: 0,
    radius: 0.32,
    height: 1.72,
    onGround: false,
  };
  for (let i = 0; i < 20; i++) {
    stepBodyPhysics3D(body, world, 0.016, 24);
  }
  assert.equal(body.onGround, true);
  assert.equal(body.y, SURFACE_Y + 1);

  // Bounce pad test at (5, SURFACE_Y+1, 10)
  const padBody = {
    x: 5.5,
    y: SURFACE_Y + 2.1,
    z: 10.5,
    vx: 0,
    vy: -5,
    vz: 0,
    radius: 0.32,
    height: 1.72,
    onGround: false,
  };
  let bounced = false;
  for (let i = 0; i < 12; i++) {
    const res = stepBodyPhysics3D(padBody, world, 0.016, 24, 15.8);
    if (res.hitBouncePad) bounced = true;
  }
  assert.equal(bounced, true);
  assert.ok(padBody.vy > 10);

  // DDA Raycast downward hits Grass at SURFACE_Y
  const hit = raycastVoxel(world, SPAWN_WORLD_X, SURFACE_Y + 2.5, SPAWN_WORLD_Z, 0, -1, 0, 6);
  assert.ok(hit !== null);
  assert.equal(hit.by, SURFACE_Y);
  assert.equal(hit.tile, TileType.Grass);

  assert.equal(computeFallDamage3D(10, false), 0);
  assert.ok(computeFallDamage3D(22, false) > 0);
  assert.equal(computeFallDamage3D(22, true), 0);
});

test('3D placement checks prevent overlapping player and enforce reach', () => {
  const world = generateWorld3D(4207);
  const player = {
    x: SPAWN_WORLD_X,
    y: SPAWN_WORLD_Y,
    z: SPAWN_WORLD_Z,
    radius: 0.32,
    height: 1.72,
  };
  assert.equal(isSolidTile(TileType.Cobble), true);
  assert.equal(isSolidTile(TileType.Torch), false);
  assert.equal(
    canPlaceBlockAt3D(world, Math.floor(SPAWN_WORLD_X), SURFACE_Y + 1, Math.floor(SPAWN_WORLD_Z), player, TileType.Stone),
    false,
  );
  assert.equal(
    canPlaceBlockAt3D(world, Math.floor(SPAWN_WORLD_X) + 2, SURFACE_Y + 1, Math.floor(SPAWN_WORLD_Z), player, TileType.Cobble),
    true,
  );
  assert.equal(isWithinReach3D(SPAWN_WORLD_X, SPAWN_WORLD_Y, SPAWN_WORLD_Z, 2, SURFACE_Y + 1, 14), true);
  assert.equal(isWithinReach3D(SPAWN_WORLD_X, SPAWN_WORLD_Y, SPAWN_WORLD_Z, 20, SURFACE_Y + 1, 14), false);
});

test('catalog defines exactly 900 unique executable sandbox functions with valid references', () => {
  assert.equal(SANDBOX_FUNCTIONS.length, 900);
  assert.equal(SANDBOX_FUNCTION_MAP.size, 900);

  const ids = new Set(SANDBOX_FUNCTIONS.map((f) => f.id));
  const names = new Set(SANDBOX_FUNCTIONS.map((f) => f.name));
  assert.equal(ids.size, 900, 'All 900 function IDs must be unique');
  assert.equal(names.size, 900, 'All 900 function names must be unique');

  const counts = getFunctionCategoryCounts();
  assert.equal(counts.all, 900);
  assert.equal(counts.builders, 256);
  assert.equal(counts.terraform, 128);
  assert.equal(counts.combat, 120);
  assert.equal(counts.navigation, 120);
  assert.equal(counts.inventory, 156);
  assert.equal(counts.sandbox, 120);
  assert.equal(
    counts.builders + counts.terraform + counts.combat + counts.navigation + counts.inventory + counts.sandbox,
    900,
  );

  const biomeIds = new Set(BIOME_CATALOG.map((b) => b.id));
  const recipeIds = new Set(CRAFTING_RECIPES.map((r) => r.id));

  for (const fn of SANDBOX_FUNCTIONS) {
    assert.ok(fn.index >= 1 && fn.index <= 900);
    const a = fn.action;
    if (a.kind === 'grant_item' || a.kind === 'equip_item') {
      assert.ok(ITEM_DEFINITIONS[a.itemId], `Invalid itemId ${a.itemId} in ${fn.id}`);
    } else if (a.kind === 'apply_kit') {
      for (const it of a.items) {
        assert.ok(ITEM_DEFINITIONS[it.id], `Invalid kit item ${it.id} in ${fn.id}`);
      }
    } else if (a.kind === 'warp_biome') {
      assert.ok(biomeIds.has(a.biomeId), `Invalid biomeId ${a.biomeId} in ${fn.id}`);
    } else if (a.kind === 'craft_recipe') {
      assert.ok(recipeIds.has(a.recipeId), `Invalid recipeId ${a.recipeId} in ${fn.id}`);
    }
  }

  assert.ok(filterSandboxFunctions('builders', 'Watchtower').length === 16);
  assert.ok(filterSandboxFunctions('all', '#900').length === 1);
});

test('functionBuilders execute real 3D structures, terraforming, and flora in world', () => {
  const world = generateWorld3D(4207);

  const buildRes = executeStructureBlueprint(
    world,
    SPAWN_WORLD_X,
    SPAWN_WORLD_Y,
    SPAWN_WORLD_Z,
    0,
    TileType.Brick,
    'watchtower_9m',
  );
  assert.ok(buildRes.blocksChanged > 30);

  const terraRes = executeTerraformOp(
    world,
    SPAWN_WORLD_X,
    SPAWN_WORLD_Y,
    SPAWN_WORLD_Z,
    0,
    'torch_ring',
    3,
  );
  assert.equal(terraRes.blocksChanged, 6);

  const floraRes = executeFloraPlanting(
    world,
    SPAWN_WORLD_X + 10,
    SPAWN_WORLD_Y,
    SPAWN_WORLD_Z + 10,
    0,
    'sakura_tree',
    'twin',
  );
  assert.ok(floraRes.blocksChanged >= 12);
});

