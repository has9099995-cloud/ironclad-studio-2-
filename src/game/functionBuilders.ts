import {
  GRID_Y,
  TileType,
  WORLD_MAX,
  WORLD_MIN,
} from './types';
import {
  getTileDrop,
  getTileWorld,
  isIndestructibleTile,
  isSolidTile,
  setTileWorld,
  type WorldData3D,
} from './world3d';
import type {
  FloraPatternId,
  FloraSpeciesId,
  StructureBlueprintId,
  TerraformOpId,
} from './functions900';

export interface BuilderResult {
  blocksChanged: number;
  droppedItems: { itemId: ReturnType<typeof getTileDrop> extends infer R ? (R extends { itemId: infer I } ? I : never) : never; count: number; x: number; y: number; z: number }[];
  centerX: number;
  centerZ: number;
}

export function getCardinalForward(yaw: number): { fx: number; fz: number; rx: number; rz: number } {
  const vx = -Math.sin(yaw);
  const vz = -Math.cos(yaw);
  if (Math.abs(vx) >= Math.abs(vz)) {
    const fx = vx >= 0 ? 1 : -1;
    return { fx, fz: 0, rx: 0, rz: fx };
  }
  const fz = vz >= 0 ? 1 : -1;
  return { fx: 0, fz, rx: -fz, rz: 0 };
}

function clampGridY(y: number): number {
  return Math.max(1, Math.min(GRID_Y - 2, Math.floor(y)));
}

function inWorldXZ(bx: number, bz: number): boolean {
  return bx >= WORLD_MIN && bx <= WORLD_MAX && bz >= WORLD_MIN && bz <= WORLD_MAX;
}

function safePlace(world: WorldData3D, bx: number, by: number, bz: number, tile: TileType): number {
  const iy = Math.floor(by);
  if (iy <= 0 || iy >= GRID_Y - 1 || !inWorldXZ(bx, bz)) return 0;
  const existing = getTileWorld(world, bx + 0.5, iy + 0.5, bz + 0.5);
  if (isIndestructibleTile(existing)) return 0;
  setTileWorld(world, bx + 0.5, iy + 0.5, bz + 0.5, tile);
  return 1;
}

function safeCarve(
  world: WorldData3D,
  bx: number,
  by: number,
  bz: number,
  collectDrop?: (bx: number, by: number, bz: number, t: TileType) => void,
): number {
  const iy = Math.floor(by);
  if (iy <= 0 || iy >= GRID_Y - 1 || !inWorldXZ(bx, bz)) return 0;
  const existing = getTileWorld(world, bx + 0.5, iy + 0.5, bz + 0.5);
  if (existing === TileType.Air || isIndestructibleTile(existing)) return 0;
  if (collectDrop) collectDrop(bx, iy, bz, existing);
  setTileWorld(world, bx + 0.5, iy + 0.5, bz + 0.5, TileType.Air);
  return 1;
}

export function executeStructureBlueprint(
  world: WorldData3D,
  px: number,
  py: number,
  pz: number,
  yaw: number,
  tile: TileType,
  blueprint: StructureBlueprintId,
): { blocksChanged: number; centerX: number; centerZ: number } {
  const { fx, fz, rx, rz } = getCardinalForward(yaw);
  const bx0 = Math.floor(px);
  const by0 = clampGridY(Math.floor(py));
  const bz0 = Math.floor(pz);

  const ox = bx0 + fx * 4;
  const oz = bz0 + fz * 4;
  let changed = 0;

  const setLocal = (cx: number, cy: number, cz: number, f: number, r: number, dy: number, t: TileType) => {
    const wx = cx + fx * f + rx * r;
    const wz = cz + fz * f + rz * r;
    changed += safePlace(world, wx, cy + dy, wz, t);
  };

  switch (blueprint) {
    case 'platform_3x3': {
      for (let f = -1; f <= 1; f++) {
        for (let r = -1; r <= 1; r++) {
          setLocal(ox, by0, oz, f, r, -1, tile);
        }
      }
      break;
    }
    case 'plaza_5x5': {
      for (let f = -2; f <= 2; f++) {
        for (let r = -2; r <= 2; r++) {
          setLocal(ox, by0, oz, f, r, -1, tile);
          if ((Math.abs(f) === 2 && Math.abs(r) === 2)) {
            setLocal(ox, by0, oz, f, r, 0, TileType.Torch);
          }
        }
      }
      break;
    }
    case 'bunker_5x4': {
      for (let f = -2; f <= 2; f++) {
        for (let r = -2; r <= 2; r++) {
          setLocal(ox, by0, oz, f, r, -1, tile);
          setLocal(ox, by0, oz, f, r, 3, tile);
          const edge = Math.abs(f) === 2 || Math.abs(r) === 2;
          for (let dy = 0; dy <= 2; dy++) {
            if (edge) {
              const isDoor = f === -2 && r === 0 && dy <= 1;
              const isWindow = f === 2 && r === 0 && dy === 1;
              if (isDoor) {
                safeCarve(world, ox + fx * f + rx * r, by0 + dy, oz + fz * f + rz * r);
              } else if (isWindow) {
                setLocal(ox, by0, oz, f, r, dy, TileType.GlassGlow);
              } else {
                setLocal(ox, by0, oz, f, r, dy, tile);
              }
            } else {
              safeCarve(world, ox + fx * f + rx * r, by0 + dy, oz + fz * f + rz * r);
            }
          }
        }
      }
      setLocal(ox, by0, oz, 0, 1, 0, TileType.Torch);
      break;
    }
    case 'watchtower_9m': {
      for (let dy = 0; dy <= 7; dy++) {
        for (let f = -1; f <= 1; f++) {
          for (let r = -1; r <= 1; r++) {
            if (dy === 7 || dy === 0 || Math.abs(f) === 1 || Math.abs(r) === 1) {
              const isEntry = f === -1 && r === 0 && dy <= 1;
              if (!isEntry) setLocal(ox, by0, oz, f, r, dy, tile);
            }
          }
        }
      }
      for (let f = -1; f <= 1; f += 2) {
        for (let r = -1; r <= 1; r += 2) {
          setLocal(ox, by0, oz, f, r, 8, TileType.Torch);
        }
      }
      break;
    }
    case 'staircase_6': {
      for (let s = 0; s < 6; s++) {
        for (let r = -1; r <= 1; r++) {
          setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, s, r, s, tile);
        }
      }
      break;
    }
    case 'arch_bridge': {
      for (let s = 0; s < 7; s++) {
        const arcY = s === 0 || s === 6 ? 0 : s === 1 || s === 5 ? 1 : 2;
        for (let r = -1; r <= 1; r++) {
          setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, s, r, arcY - 1, tile);
        }
        setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, s, -1, arcY, TileType.Fence);
        setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, s, 1, arcY, TileType.Fence);
      }
      break;
    }
    case 'gazebo': {
      for (let f = -2; f <= 2; f++) {
        for (let r = -2; r <= 2; r++) {
          setLocal(ox, by0, oz, f, r, -1, tile);
          setLocal(ox, by0, oz, f, r, 3, tile);
          if (Math.abs(f) === 2 && Math.abs(r) === 2) {
            for (let dy = 0; dy <= 2; dy++) {
              setLocal(ox, by0, oz, f, r, dy, tile);
            }
          }
        }
      }
      setLocal(ox, by0, oz, 0, 0, 2, TileType.GlassGlow);
      break;
    }
    case 'wall_7x3': {
      for (let r = -3; r <= 3; r++) {
        for (let dy = 0; dy <= 2; dy++) {
          setLocal(ox, by0, oz, 0, r, dy, tile);
        }
      }
      setLocal(ox, by0, oz, 0, -3, 3, TileType.Torch);
      setLocal(ox, by0, oz, 0, 3, 3, TileType.Torch);
      break;
    }
    case 'pyramid_5x5': {
      for (let layer = 0; layer < 3; layer++) {
        const span = 2 - layer;
        for (let f = -span; f <= span; f++) {
          for (let r = -span; r <= span; r++) {
            setLocal(ox, by0, oz, f, r, layer, tile);
          }
        }
      }
      setLocal(ox, by0, oz, 0, 0, 3, TileType.Torch);
      break;
    }
    case 'beacon_spire': {
      for (let dy = 0; dy <= 6; dy++) {
        setLocal(ox, by0, oz, 0, 0, dy, tile);
      }
      setLocal(ox, by0, oz, 0, 0, 7, TileType.GlassGlow);
      setLocal(ox, by0, oz, 0, 0, 8, TileType.Torch);
      break;
    }
    case 'dome_shelter': {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          safePlace(world, bx0 + dx, by0 - 1, bz0 + dz, tile);
          for (let dy = 0; dy <= 3; dy++) {
            const dist = Math.hypot(dx, dy * 0.85, dz);
            const isDoor = dx === fx * 2 && dz === fz * 2 && dy <= 1;
            if (dist >= 1.85 && dist <= 2.95 && !isDoor) {
              safePlace(world, bx0 + dx, by0 + dy, bz0 + dz, dy === 3 ? TileType.GlassGlow : tile);
            }
          }
        }
      }
      break;
    }
    case 'balcony': {
      for (let f = 0; f <= 3; f++) {
        for (let r = -2; r <= 2; r++) {
          setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, f, r, -1, tile);
          if (f === 3 || Math.abs(r) === 2) {
            setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, f, r, 0, TileType.Fence);
          }
        }
      }
      break;
    }
    case 'battlement': {
      for (let r = -3; r <= 3; r++) {
        for (let dy = 0; dy <= 1; dy++) {
          setLocal(ox, by0, oz, 0, r, dy, tile);
        }
        if (Math.abs(r) % 2 === 0) {
          setLocal(ox, by0, oz, 0, r, 2, tile);
        }
      }
      break;
    }
    case 'shrine': {
      for (let f = -1; f <= 1; f++) {
        for (let r = -1; r <= 1; r++) {
          setLocal(ox, by0, oz, f, r, 0, tile);
        }
      }
      setLocal(ox, by0, oz, 0, 0, 1, tile);
      setLocal(ox, by0, oz, 0, 0, 2, TileType.GlassGlow);
      setLocal(ox, by0, oz, -1, -1, 1, TileType.Torch);
      setLocal(ox, by0, oz, 1, 1, 1, TileType.Torch);
      break;
    }
    case 'mine_brace': {
      for (let f = 0; f <= 4; f += 2) {
        for (let dy = 0; dy <= 2; dy++) {
          setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, f, -1, dy, tile);
          setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, f, 1, dy, tile);
        }
        setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, f, 0, 2, tile);
      }
      setLocal(bx0 + fx * 2, by0, bz0 + fz * 2, 2, 0, 0, TileType.Torch);
      break;
    }
    case 'sky_pad': {
      const sy = clampGridY(by0 + 5);
      for (let f = -1; f <= 1; f++) {
        for (let r = -1; r <= 1; r++) {
          setLocal(ox, sy, oz, f, r, 0, tile);
        }
      }
      setLocal(ox, sy, oz, 0, 0, 1, TileType.BouncePad);
      break;
    }
  }

  return { blocksChanged: changed, centerX: ox + 0.5, centerZ: oz + 0.5 };
}

export function executeTerraformOp(
  world: WorldData3D,
  px: number,
  py: number,
  pz: number,
  yaw: number,
  op: TerraformOpId,
  param: number,
): {
  blocksChanged: number;
  centerX: number;
  centerZ: number;
  drops: { itemId: ReturnType<typeof getTileDrop> extends infer R ? (R extends { itemId: infer I } ? I : never) : never; count: number; x: number; y: number; z: number }[];
} {
  const { fx, fz, rx, rz } = getCardinalForward(yaw);
  const bx0 = Math.floor(px);
  const by0 = clampGridY(Math.floor(py));
  const bz0 = Math.floor(pz);
  let changed = 0;
  const drops: { itemId: any; count: number; x: number; y: number; z: number }[] = [];

  const collectDrop = (bx: number, by: number, bz: number, t: TileType) => {
    if (drops.length >= 14) return;
    const d = getTileDrop(t);
    if (d && (Math.abs(bx + bz) % 2 === 0 || op === 'quarry_blast')) {
      drops.push({ itemId: d.itemId, count: d.count, x: bx + 0.5, y: by + 0.5, z: bz + 0.5 });
    }
  };

  let cx = bx0 + fx * 3;
  let cz = bz0 + fz * 3;

  switch (op) {
    case 'clear_sphere': {
      const r = param;
      cx = bx0 + fx * (r + 2);
      cz = bz0 + fz * (r + 2);
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dz = -r; dz <= r; dz++) {
            if (dx * dx + dy * dy + dz * dz <= r * r + 1) {
              changed += safeCarve(world, cx + dx, by0 + dy, cz + dz, collectDrop);
            }
          }
        }
      }
      break;
    }
    case 'carve_tunnel': {
      for (let step = 2; step < 2 + param; step++) {
        for (let w = -1; w <= 1; w++) {
          for (let dy = 0; dy <= 2; dy++) {
            const wx = bx0 + fx * step + rx * w;
            const wz = bz0 + fz * step + rz * w;
            changed += safeCarve(world, wx, by0 + dy, wz, collectDrop);
          }
        }
      }
      cx = bx0 + fx * Math.floor(param * 0.5);
      cz = bz0 + fz * Math.floor(param * 0.5);
      break;
    }
    case 'drill_shaft': {
      cx = bx0 + fx * 3;
      cz = bz0 + fz * 3;
      for (let dy = 0; dy >= -param; dy--) {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            if (Math.abs(dx) + Math.abs(dz) <= 1) {
              changed += safeCarve(world, cx + dx, by0 + dy, cz + dz, collectDrop);
            }
          }
        }
      }
      safePlace(world, cx, Math.max(1, by0 - param), cz, TileType.BouncePad);
      break;
    }
    case 'flatten_pad': {
      const half = Math.floor(param / 2);
      cx = bx0;
      cz = bz0;
      for (let dx = -half; dx <= half; dx++) {
        for (let dz = -half; dz <= half; dz++) {
          changed += safePlace(world, bx0 + dx, by0 - 1, bz0 + dz, TileType.Grass);
          for (let dy = 0; dy <= 3; dy++) {
            changed += safeCarve(world, bx0 + dx, by0 + dy, bz0 + dz);
          }
        }
      }
      break;
    }
    case 'raise_mound': {
      const r = param;
      cx = bx0 + fx * (r + 3);
      cz = bz0 + fz * (r + 3);
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const dist = Math.hypot(dx, dz);
          if (dist <= r + 0.3) {
            const h = Math.max(1, Math.round(r + 1 - dist));
            for (let dy = 0; dy < h; dy++) {
              changed += safePlace(
                world,
                cx + dx,
                by0 + dy,
                cz + dz,
                dy === h - 1 ? TileType.Grass : TileType.Dirt,
              );
            }
          }
        }
      }
      break;
    }
    case 'carve_room': {
      const half = Math.floor(param / 2);
      cx = bx0 + fx * (half + 3);
      cz = bz0 + fz * (half + 3);
      for (let dx = -half; dx <= half; dx++) {
        for (let dz = -half; dz <= half; dz++) {
          for (let dy = 0; dy <= 3; dy++) {
            changed += safeCarve(world, cx + dx, by0 + dy, cz + dz, collectDrop);
          }
        }
      }
      safePlace(world, cx, by0, cz, TileType.Torch);
      break;
    }
    case 'stairs_down': {
      for (let s = 1; s <= param; s++) {
        const sy = Math.max(1, by0 - s);
        for (let r = -1; r <= 1; r++) {
          const wx = bx0 + fx * (s + 1) + rx * r;
          const wz = bz0 + fz * (s + 1) + rz * r;
          for (let dy = 0; dy <= 2; dy++) {
            changed += safeCarve(world, wx, sy + dy, wz);
          }
          changed += safePlace(world, wx, sy - 1, wz, TileType.Cobble);
        }
      }
      break;
    }
    case 'stairs_up': {
      for (let s = 0; s < param; s++) {
        const sy = clampGridY(by0 + s);
        for (let r = -1; r <= 1; r++) {
          const wx = bx0 + fx * (s + 2) + rx * r;
          const wz = bz0 + fz * (s + 2) + rz * r;
          changed += safePlace(world, wx, sy, wz, TileType.Stone);
        }
      }
      break;
    }
    case 'fill_pool': {
      const half = Math.floor(param / 2);
      cx = bx0 + fx * (half + 3);
      cz = bz0 + fz * (half + 3);
      for (let dx = -half; dx <= half; dx++) {
        for (let dz = -half; dz <= half; dz++) {
          const edge = Math.abs(dx) === half || Math.abs(dz) === half;
          changed += safePlace(world, cx + dx, by0 - 2, cz + dz, TileType.Sand);
          changed += safePlace(
            world,
            cx + dx,
            by0 - 1,
            cz + dz,
            edge ? TileType.Cobble : TileType.Water,
          );
        }
      }
      break;
    }
    case 'drain_water':
    case 'freeze_water':
    case 'thaw_ice': {
      const r = param;
      cx = bx0;
      cz = bz0;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          for (let dy = -3; dy <= 3; dy++) {
            const t = getTileWorld(world, bx0 + dx + 0.5, by0 + dy + 0.5, bz0 + dz + 0.5);
            if (op === 'drain_water' && t === TileType.Water) {
              changed += safeCarve(world, bx0 + dx, by0 + dy, bz0 + dz);
            } else if (op === 'freeze_water' && t === TileType.Water) {
              changed += safePlace(world, bx0 + dx, by0 + dy, bz0 + dz, TileType.Ice);
            } else if (op === 'thaw_ice' && (t === TileType.Snow || t === TileType.Ice)) {
              changed += safeCarve(world, bx0 + dx, by0 + dy, bz0 + dz);
            }
          }
        }
      }
      break;
    }
    case 'torch_ring': {
      cx = bx0;
      cz = bz0;
      const numTorches = param <= 2 ? 4 : param <= 3 ? 6 : param <= 5 ? 8 : 12;
      for (let i = 0; i < numTorches; i++) {
        const ang = (i / numTorches) * Math.PI * 2;
        const tx = Math.round(bx0 + Math.cos(ang) * param);
        const tz = Math.round(bz0 + Math.sin(ang) * param);
        changed += safePlace(world, tx, by0, tz, TileType.Torch);
      }
      break;
    }
    case 'bounce_track': {
      for (let i = 0; i < param; i++) {
        const wx = bx0 + fx * (3 + i * 3);
        const wz = bz0 + fz * (3 + i * 3);
        changed += safePlace(world, wx, by0, wz, TileType.BouncePad);
      }
      break;
    }
    case 'quarry_blast': {
      const r = param;
      cx = bx0 + fx * (r + 3);
      cz = bz0 + fz * (r + 3);
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dz = -r; dz <= r; dz++) {
            if (dx * dx + dy * dy + dz * dz <= r * r) {
              changed += safeCarve(world, cx + dx, by0 + dy, cz + dz, collectDrop);
            }
          }
        }
      }
      break;
    }
    case 'cobble_road': {
      for (let s = 1; s <= param; s++) {
        for (let r = -1; r <= 1; r++) {
          const wx = bx0 + fx * s + rx * r;
          const wz = bz0 + fz * s + rz * r;
          changed += safePlace(world, wx, by0 - 1, wz, TileType.Cobble);
          safeCarve(world, wx, by0, wz);
          safeCarve(world, wx, by0 + 1, wz);
        }
      }
      break;
    }
  }

  return { blocksChanged: changed, centerX: cx + 0.5, centerZ: cz + 0.5, drops };
}

function plantSingleSpecimen(
  world: WorldData3D,
  bx: number,
  startY: number,
  bz: number,
  species: FloraSpeciesId,
  tall = false,
): number {
  let changed = 0;
  let groundY = clampGridY(startY);
  // Find solid ground right near player altitude so specimen stays anchored cleanly
  for (let y = Math.min(GRID_Y - 8, startY + 2); y >= 1; y--) {
    const t = getTileWorld(world, bx + 0.5, y + 0.5, bz + 0.5);
    if (isSolidTile(t) && t !== TileType.Water) {
      groundY = y + 1;
      break;
    }
  }

  const hBonus = tall ? 2 : 0;
  switch (species) {
    case 'oak_tree':
    case 'pine_tree':
    case 'sakura_tree': {
      const trunkTile = species === 'sakura_tree' ? TileType.SakuraWood : TileType.Wood;
      const leafTile =
        species === 'sakura_tree'
          ? TileType.SakuraLeaves
          : species === 'pine_tree'
            ? TileType.Snow
            : TileType.Leaves;
      const height = 3 + hBonus;
      for (let dy = 0; dy < height; dy++) {
        changed += safePlace(world, bx, groundY + dy, bz, trunkTile);
      }
      const top = groundY + height;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          changed += safePlace(world, bx + dx, top - 1, bz + dz, leafTile);
          if (Math.abs(dx) + Math.abs(dz) <= 1) {
            changed += safePlace(world, bx + dx, top, bz + dz, leafTile);
          }
        }
      }
      break;
    }
    case 'bamboo_clump': {
      const h = 4 + hBonus;
      for (let dy = 0; dy < h; dy++) {
        changed += safePlace(world, bx, groundY + dy, bz, TileType.Bamboo);
      }
      changed += safePlace(world, bx, groundY + h, bz, TileType.Leaves);
      break;
    }
    case 'shroomlight': {
      const h = 3 + hBonus;
      for (let dy = 0; dy < h; dy++) {
        changed += safePlace(world, bx, groundY + dy, bz, TileType.Wood);
      }
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          changed += safePlace(world, bx + dx, groundY + h, bz + dz, TileType.ShroomCap);
        }
      }
      break;
    }
    case 'cactus_pillar': {
      const h = 3 + hBonus;
      for (let dy = 0; dy < h; dy++) {
        changed += safePlace(world, bx, groundY + dy, bz, TileType.Bamboo);
      }
      break;
    }
    case 'crystal_spire': {
      const h = 3 + hBonus;
      for (let dy = 0; dy < h; dy++) {
        changed += safePlace(world, bx, groundY + dy, bz, TileType.Crystal);
      }
      break;
    }
    case 'amethyst_cluster': {
      const h = 2 + hBonus;
      for (let dy = 0; dy < h; dy++) {
        changed += safePlace(world, bx, groundY + dy, bz, TileType.Amethyst);
      }
      changed += safePlace(world, bx, groundY + h, bz, TileType.GlassGlow);
      break;
    }
  }
  return changed;
}

export function executeFloraPlanting(
  world: WorldData3D,
  px: number,
  py: number,
  pz: number,
  yaw: number,
  species: FloraSpeciesId,
  pattern: FloraPatternId,
): { blocksChanged: number; centerX: number; centerZ: number } {
  const { fx, fz, rx, rz } = getCardinalForward(yaw);
  const bx0 = Math.floor(px);
  const by0 = Math.floor(py);
  const bz0 = Math.floor(pz);

  const offsets: [number, number][] = [];
  switch (pattern) {
    case 'single':
    case 'tall':
      offsets.push([bx0 + fx * 4, bz0 + fz * 4]);
      break;
    case 'twin':
      offsets.push([bx0 + fx * 4 - rx * 2, bz0 + fz * 4 - rz * 2]);
      offsets.push([bx0 + fx * 4 + rx * 2, bz0 + fz * 4 + rz * 2]);
      break;
    case 'grove':
      offsets.push([bx0 + fx * 4, bz0 + fz * 4]);
      offsets.push([bx0 + fx * 7 - rx * 2, bz0 + fz * 7 - rz * 2]);
      offsets.push([bx0 + fx * 7 + rx * 2, bz0 + fz * 7 + rz * 2]);
      break;
    case 'avenue':
      for (let i = 1; i <= 4; i++) {
        offsets.push([bx0 + fx * (i * 3), bz0 + fz * (i * 3)]);
      }
      break;
    case 'ring':
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        offsets.push([Math.round(bx0 + Math.cos(ang) * 5), Math.round(bz0 + Math.sin(ang) * 5)]);
      }
      break;
    case 'canopy':
      for (let dx = -2; dx <= 2; dx += 4) {
        for (let dz = -2; dz <= 2; dz += 4) {
          offsets.push([bx0 + fx * 4 + dx, bz0 + fz * 4 + dz]);
        }
      }
      break;
    case 'arch':
      offsets.push([bx0 + fx * 4 - rx * 2, bz0 + fz * 4 - rz * 2]);
      offsets.push([bx0 + fx * 4 + rx * 2, bz0 + fz * 4 + rz * 2]);
      break;
  }

  let changed = 0;
  for (const [tx, tz] of offsets) {
    changed += plantSingleSpecimen(world, tx, by0, tz, species, pattern === 'tall');
  }
  if (pattern === 'arch') {
    const leafTile = species === 'sakura_tree' ? TileType.SakuraLeaves : TileType.Leaves;
    for (let r = -2; r <= 2; r++) {
      changed += safePlace(world, bx0 + fx * 4 + rx * r, clampGridY(by0 + 4), bz0 + fz * 4 + rz * r, leafTile);
    }
  }

  return {
    blocksChanged: changed,
    centerX: bx0 + fx * 4 + 0.5,
    centerZ: bz0 + fz * 4 + 0.5,
  };
}
