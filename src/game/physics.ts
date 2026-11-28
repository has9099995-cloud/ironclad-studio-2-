import { TILE_SIZE, TileType } from './types';
import { isSolidTile } from './world';

export interface BodyBox {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

export interface TileGridView {
  width: number;
  height: number;
  tiles: Uint8Array;
}

export function getTileAt(world: TileGridView, tx: number, ty: number): TileType {
  if (tx < 0 || tx >= world.width || ty < 0 || ty >= world.height) {
    return TileType.Obsidian;
  }
  return world.tiles[ty * world.width + tx] as TileType;
}

export function overlapsSolidTile(
  world: TileGridView,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const left = Math.floor(x / TILE_SIZE);
  const right = Math.floor((x + w - 0.001) / TILE_SIZE);
  const top = Math.floor(y / TILE_SIZE);
  const bottom = Math.floor((y + h - 0.001) / TILE_SIZE);

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (isSolidTile(getTileAt(world, tx, ty))) {
        return true;
      }
    }
  }
  return false;
}

export function stepBodyPhysics(
  body: BodyBox,
  world: TileGridView,
  dt: number,
  gravity: number,
): { landedSpeed: number; hitBouncePad: boolean } {
  const prevOnGround = body.onGround;
  const prevVy = body.vy;

  body.vy = Math.min(body.vy + gravity * dt, 900);

  // Horizontal pass
  body.x += body.vx * dt;
  if (overlapsSolidTile(world, body.x, body.y, body.w, body.h)) {
    const dir = body.vx > 0 ? 1 : -1;
    if (dir > 0) {
      const rightTile = Math.floor((body.x + body.w - 0.001) / TILE_SIZE);
      body.x = rightTile * TILE_SIZE - body.w;
    } else {
      const leftTile = Math.floor(body.x / TILE_SIZE);
      body.x = (leftTile + 1) * TILE_SIZE;
    }
    body.vx = 0;
  }

  // Vertical pass
  body.y += body.vy * dt;
  body.onGround = false;
  let landedSpeed = 0;
  let hitBouncePad = false;

  if (overlapsSolidTile(world, body.x, body.y, body.w, body.h)) {
    if (body.vy > 0) {
      const bottomTile = Math.floor((body.y + body.h - 0.001) / TILE_SIZE);
      body.y = bottomTile * TILE_SIZE - body.h;
      if (!prevOnGround) {
        landedSpeed = prevVy;
      }
      // Check if standing on a bounce pad
      const left = Math.floor(body.x / TILE_SIZE);
      const right = Math.floor((body.x + body.w - 0.001) / TILE_SIZE);
      for (let tx = left; tx <= right; tx++) {
        if (getTileAt(world, tx, bottomTile) === TileType.BouncePad) {
          hitBouncePad = true;
          break;
        }
      }
      body.vy = hitBouncePad ? -640 : 0;
      body.onGround = !hitBouncePad;
    } else if (body.vy < 0) {
      const topTile = Math.floor(body.y / TILE_SIZE);
      body.y = (topTile + 1) * TILE_SIZE;
      body.vy = 0;
    }
  }

  return { landedSpeed, hitBouncePad };
}

export function isWithinReach(
  px: number,
  py: number,
  tx: number,
  ty: number,
  maxDistTiles = 4.6,
): boolean {
  const cx = (tx + 0.5) * TILE_SIZE;
  const cy = (ty + 0.5) * TILE_SIZE;
  const dx = cx - px;
  const dy = cy - py;
  return Math.hypot(dx, dy) <= maxDistTiles * TILE_SIZE;
}

export function canPlaceTileAt(
  world: TileGridView,
  tx: number,
  ty: number,
  playerBox: { x: number; y: number; w: number; h: number },
  tileToPlace: TileType,
): boolean {
  if (tx < 1 || tx >= world.width - 1 || ty < 1 || ty >= world.height - 2) {
    return false;
  }
  const current = getTileAt(world, tx, ty);
  if (current !== TileType.Air && current !== TileType.Water) {
    return false;
  }
  if (isSolidTile(tileToPlace)) {
    const tileX = tx * TILE_SIZE;
    const tileY = ty * TILE_SIZE;
    const intersectsPlayer =
      playerBox.x < tileX + TILE_SIZE &&
      playerBox.x + playerBox.w > tileX &&
      playerBox.y < tileY + TILE_SIZE &&
      playerBox.y + playerBox.h > tileY;
    if (intersectsPlayer) return false;
  }
  return true;
}

export function computeFallDamage(landedSpeed: number): number {
  if (landedSpeed <= 540) return 0;
  return Math.min(55, Math.round((landedSpeed - 540) * 0.14));
}
