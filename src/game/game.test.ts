import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, getBiomeName, isSolidTile } from './world';
import {
  advanceKeyBuffer,
  matchesKonamiSequence,
  matchesSecretWord,
  EASTER_EGGS,
} from './secrets';
import {
  CRAFTING_RECIPES,
  applyCraftRecipe,
  canCraftRecipe,
  createInitialInventory,
} from './recipes';
import {
  canPlaceTileAt,
  computeFallDamage,
  isWithinReach,
  stepBodyPhysics,
} from './physics';
import { SPAWN_TILE_X, TILE_SIZE, TileType } from './types';

test('world generation creates safe flat spawn clearing and all secret structures', () => {
  const world = generateWorld(4207);
  // Spawn clearing must have solid grass at y=42 and air above it
  for (let x = SPAWN_TILE_X - 3; x <= SPAWN_TILE_X + 3; x++) {
    assert.equal(world.tiles[42 * world.width + x], TileType.Grass);
    assert.equal(world.tiles[41 * world.width + x], TileType.Air);
    assert.equal(world.tiles[40 * world.width + x], TileType.Air);
  }
  // Sky island at y=21 must have Cloud tiles
  assert.equal(world.tiles[21 * world.width + 119], TileType.Cloud);
  // Gnome bunker under x=142 must have air pocket at y=48..49 and brick floor at y=50
  assert.equal(world.tiles[49 * world.width + 142], TileType.Air);
  assert.equal(world.tiles[50 * world.width + 142], TileType.Brick);
  // Dev vault deep chamber at x=176, y=72..78
  assert.equal(world.tiles[72 * world.width + 176], TileType.SecretBrick);
  assert.equal(world.tiles[76 * world.width + 176], TileType.Air);
  // All 8 easter eggs represented in metadata
  assert.equal(EASTER_EGGS.length, 8);
});

test('biome lookup resolves all five biomes accurately', () => {
  assert.equal(getBiomeName(120, 40), 'Whispering Woods');
  assert.equal(getBiomeName(40, 40), 'Sunset Dunes');
  assert.equal(getBiomeName(195, 40), 'Shroomlight Fen');
  assert.equal(getBiomeName(120, 18), 'Cloudspire Reach');
  assert.equal(getBiomeName(120, 60), 'Crystal Caverns');
  assert.equal(getBiomeName(120, 78), 'Obsidian Depths');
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
  for (const ch of ['i', 'd', 'd', 'q', 'd']) {
    wordBuf = advanceKeyBuffer(wordBuf, ch);
  }
  assert.equal(matchesSecretWord(wordBuf, 'iddqd'), true);
  assert.equal(matchesSecretWord(wordBuf, 'xyzzy'), false);
});

test('crafting recipes validate ingredients and deduct/add counts cleanly', () => {
  const inv = createInitialInventory();
  const torchRecipe = CRAFTING_RECIPES.find((r) => r.id === 'craft_torch')!;
  assert.equal(canCraftRecipe(torchRecipe, inv), true);

  const after = applyCraftRecipe(torchRecipe, inv)!;
  assert.equal(after.wood, inv.wood - 1);
  assert.equal(after.coal, inv.coal - 1);
  assert.equal(after.torch, inv.torch + 4);

  const sundialRecipe = CRAFTING_RECIPES.find((r) => r.id === 'craft_sundial')!;
  assert.equal(canCraftRecipe(sundialRecipe, inv), false);
  assert.equal(applyCraftRecipe(sundialRecipe, inv), null);
});

test('physics stops body on solid ground, launches on bounce pad, and computes fall damage', () => {
  const world = generateWorld(4207);
  const body = {
    x: SPAWN_TILE_X * TILE_SIZE,
    y: 40 * TILE_SIZE,
    w: 20,
    h: 38,
    vx: 0,
    vy: 200,
    onGround: false,
  };
  for (let i = 0; i < 15; i++) {
    stepBodyPhysics(body, world, 0.016, 1200);
  }
  assert.equal(body.onGround, true);
  assert.equal(body.vy, 0);

  // Place bounce pad below a test body
  world.tiles[42 * world.width + (SPAWN_TILE_X - 1)] = TileType.BouncePad;
  const bounceBody = {
    x: (SPAWN_TILE_X - 1) * TILE_SIZE + 2,
    y: 40.5 * TILE_SIZE,
    w: 20,
    h: 38,
    vx: 0,
    vy: 300,
    onGround: false,
  };
  let bounced = false;
  for (let i = 0; i < 10; i++) {
    const res = stepBodyPhysics(bounceBody, world, 0.016, 1200);
    if (res.hitBouncePad) bounced = true;
  }
  assert.equal(bounced, true);
  assert.ok(bounceBody.vy < 0);

  assert.equal(computeFallDamage(400), 0);
  assert.ok(computeFallDamage(700) > 0);
});

test('placement checks forbid overlapping player box and enforce reach', () => {
  const world = generateWorld(4207);
  const playerBox = {
    x: SPAWN_TILE_X * TILE_SIZE,
    y: 40 * TILE_SIZE,
    w: 20,
    h: 38,
  };
  assert.equal(isSolidTile(TileType.Stone), true);
  assert.equal(isSolidTile(TileType.Torch), false);
  // Cannot place solid stone inside player's own tile
  assert.equal(
    canPlaceTileAt(world, SPAWN_TILE_X, 41, playerBox, TileType.Stone),
    false,
  );
  // Can place torch in adjacent empty tile
  assert.equal(
    canPlaceTileAt(world, SPAWN_TILE_X + 1, 41, playerBox, TileType.Torch),
    true,
  );
  // Reach check
  assert.equal(
    isWithinReach(playerBox.x + 10, playerBox.y + 19, SPAWN_TILE_X + 2, 41),
    true,
  );
  assert.equal(
    isWithinReach(playerBox.x + 10, playerBox.y + 19, SPAWN_TILE_X + 12, 41),
    false,
  );
});
