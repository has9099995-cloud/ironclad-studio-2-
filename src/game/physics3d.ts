import { TileType, WORLD_MAX, WORLD_MIN } from './types';
import { getTileWorld, isSolidTile, type WorldData3D } from './world3d';

export interface Body3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  height: number;
  onGround: boolean;
}

export interface Physics3DStepResult {
  landedSpeed: number;
  hitBouncePad: boolean;
}

function overlapsSolid(
  world: WorldData3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
): boolean {
  const minX = Math.floor(x - radius);
  const maxX = Math.floor(x + radius);
  const minY = Math.floor(y);
  const maxY = Math.floor(y + height - 0.01);
  const minZ = Math.floor(z - radius);
  const maxZ = Math.floor(z + radius);

  for (let gx = minX; gx <= maxX; gx++) {
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gz = minZ; gz <= maxZ; gz++) {
        const t = getTileWorld(world, gx + 0.5, gy + 0.5, gz + 0.5);
        if (isSolidTile(t)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function stepBodyPhysics3D(
  body: Body3D,
  world: WorldData3D,
  dt: number,
  gravity = 24,
  bounceVel = 15.5,
): Physics3DStepResult {
  const clampedDt = Math.min(dt, 0.05);
  const preVy = body.vy;

  body.vy -= gravity * clampedDt;
  if (body.vy < -28) body.vy = -28;

  // Move X across 500x500 bounds
  const nextX = body.x + body.vx * clampedDt;
  if (
    nextX - body.radius >= WORLD_MIN &&
    nextX + body.radius <= WORLD_MAX + 1 &&
    !overlapsSolid(world, nextX, body.y + 0.02, body.z, body.radius, body.height)
  ) {
    body.x = nextX;
  } else {
    body.vx = 0;
  }

  // Move Z across 500x500 bounds
  const nextZ = body.z + body.vz * clampedDt;
  if (
    nextZ - body.radius >= WORLD_MIN &&
    nextZ + body.radius <= WORLD_MAX + 1 &&
    !overlapsSolid(world, body.x, body.y + 0.02, nextZ, body.radius, body.height)
  ) {
    body.z = nextZ;
  } else {
    body.vz = 0;
  }

  // Move Y
  let landedSpeed = 0;
  let hitBouncePad = false;
  const nextY = body.y + body.vy * clampedDt;

  if (nextY < 1) {
    body.y = 1;
    body.vy = 0;
    body.onGround = true;
    return { landedSpeed, hitBouncePad };
  }

  if (overlapsSolid(world, body.x, nextY, body.z, body.radius, body.height)) {
    if (body.vy < 0) {
      const footBlockY = Math.floor(nextY);
      body.y = footBlockY + 1;
      landedSpeed = -preVy;
      body.vy = 0;
      body.onGround = true;

      const under = getTileWorld(world, body.x, footBlockY + 0.5, body.z);
      if (under === TileType.BouncePad) {
        body.vy = bounceVel;
        body.onGround = false;
        hitBouncePad = true;
      }
    } else if (body.vy > 0) {
      const headBlockY = Math.floor(nextY + body.height - 0.01);
      body.y = headBlockY - body.height;
      body.vy = 0;
    }
  } else {
    body.y = nextY;
    body.onGround = false;
  }

  if (!hitBouncePad) {
    const feetTile = getTileWorld(world, body.x, body.y + 0.15, body.z);
    if (feetTile === TileType.BouncePad) {
      body.vy = bounceVel;
      body.onGround = false;
      hitBouncePad = true;
    }
  }

  return { landedSpeed, hitBouncePad };
}

export function computeFallDamage3D(landedSpeed: number, moonBoots = false): number {
  if (moonBoots) return 0;
  if (landedSpeed < 14.5) return 0;
  return Math.min(45, Math.floor((landedSpeed - 14.5) * 4.2));
}

export function isWithinReach3D(
  px: number,
  py: number,
  pz: number,
  bx: number,
  by: number,
  bz: number,
  maxReach = 6.2,
): boolean {
  const dx = px - (bx + 0.5);
  const dy = py + 1.0 - (by + 0.5);
  const dz = pz - (bz + 0.5);
  return dx * dx + dy * dy + dz * dz <= maxReach * maxReach;
}

export function canPlaceBlockAt3D(
  world: WorldData3D,
  bx: number,
  by: number,
  bz: number,
  body: { x: number; y: number; z: number; radius: number; height: number },
  tileToPlace: TileType,
): boolean {
  if (
    bx < WORLD_MIN ||
    bx > WORLD_MAX ||
    bz < WORLD_MIN ||
    bz > WORLD_MAX ||
    by < 1 ||
    by >= 35
  ) {
    return false;
  }
  const existing = getTileWorld(world, bx + 0.5, by + 0.5, bz + 0.5);
  if (existing !== TileType.Air && existing !== TileType.Water) {
    return false;
  }
  if (!isSolidTile(tileToPlace)) {
    return true;
  }
  const overlapX = body.x + body.radius > bx && body.x - body.radius < bx + 1;
  const overlapY = body.y + body.height > by && body.y < by + 1;
  const overlapZ = body.z + body.radius > bz && body.z - body.radius < bz + 1;
  return !(overlapX && overlapY && overlapZ);
}

export interface VoxelHit {
  bx: number;
  by: number;
  bz: number;
  nx: number;
  ny: number;
  nz: number;
  tile: TileType;
  dist: number;
}

export function raycastVoxel(
  world: WorldData3D,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist = 8.0,
): VoxelHit | null {
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return null;
  const rx = dx / len;
  const ry = dy / len;
  const rz = dz / len;

  let bx = Math.floor(ox);
  let by = Math.floor(oy);
  let bz = Math.floor(oz);

  const stepX = rx >= 0 ? 1 : -1;
  const stepY = ry >= 0 ? 1 : -1;
  const stepZ = rz >= 0 ? 1 : -1;

  const tDeltaX = rx !== 0 ? Math.abs(1 / rx) : 1e9;
  const tDeltaY = ry !== 0 ? Math.abs(1 / ry) : 1e9;
  const tDeltaZ = rz !== 0 ? Math.abs(1 / rz) : 1e9;

  let tMaxX = rx !== 0 ? (rx > 0 ? bx + 1 - ox : ox - bx) * tDeltaX : 1e9;
  let tMaxY = ry !== 0 ? (ry > 0 ? by + 1 - oy : oy - by) * tDeltaY : 1e9;
  let tMaxZ = rz !== 0 ? (rz > 0 ? bz + 1 - oz : oz - bz) * tDeltaZ : 1e9;

  let nx = 0;
  let ny = 0;
  let nz = 0;
  let dist = 0;

  for (let i = 0; i < 48; i++) {
    const t = getTileWorld(world, bx + 0.5, by + 0.5, bz + 0.5);
    if (t !== TileType.Air && t !== TileType.Water) {
      return { bx, by, bz, nx, ny, nz, tile: t, dist };
    }
    if (tMaxX < tMaxY) {
      if (tMaxX < tMaxZ) {
        dist = tMaxX;
        bx += stepX;
        tMaxX += tDeltaX;
        nx = -stepX;
        ny = 0;
        nz = 0;
      } else {
        dist = tMaxZ;
        bz += stepZ;
        tMaxZ += tDeltaZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
    } else {
      if (tMaxY < tMaxZ) {
        dist = tMaxY;
        by += stepY;
        tMaxY += tDeltaY;
        nx = 0;
        ny = -stepY;
        nz = 0;
      } else {
        dist = tMaxZ;
        bz += stepZ;
        tMaxZ += tDeltaZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
    }
    if (dist > maxDist) break;
  }
  return null;
}
