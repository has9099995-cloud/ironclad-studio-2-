import * as THREE from 'three';
import { ITEM_DEFINITIONS } from './recipes';
import { TileType, type EnemyKind, type ItemId, type PropKind, type VillagerRole } from './types';

function makeBlockTexture(
  baseHex: string,
  accentHex: string,
  pattern: 'noise' | 'bricks' | 'planks' | 'grass' | 'ore' | 'sand' | 'roof' | 'crystal' | 'tnt' | 'glass' | 'bamboo',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'noise' || pattern === 'sand') {
    for (let i = 0; i < 160; i++) {
      const x = (i * 19) % size;
      const y = (i * 37 + Math.floor(i / 4) * 7) % size;
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = pattern === 'sand' ? 0.22 : 0.28;
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'grass') {
    for (let i = 0; i < 180; i++) {
      const x = (i * 23) % size;
      const y = (i * 41 + Math.floor(i / 5) * 11) % size;
      ctx.fillStyle = i % 3 === 0 ? '#74c45c' : accentHex;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'bamboo') {
    ctx.fillStyle = accentHex;
    ctx.fillRect(10, 0, 6, size);
    ctx.fillRect(46, 0, 6, size);
    ctx.fillStyle = '#d7f7a3';
    ctx.fillRect(0, 14, size, 4);
    ctx.fillRect(0, 44, size, 4);
  } else if (pattern === 'bricks') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const offset = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = offset; x < size; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 16);
        ctx.stroke();
      }
    }
  } else if (pattern === 'planks') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    for (let y = 16; y < size; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 2, size, 3);
    ctx.fillRect(0, 34, size, 3);
  } else if (pattern === 'roof') {
    ctx.fillStyle = accentHex;
    for (let y = 0; y < size; y += 12) {
      ctx.fillRect(0, y, size, 3);
      for (let x = y % 24 === 0 ? 0 : 8; x < size; x += 16) {
        ctx.fillRect(x, y, 2, 12);
      }
    }
  } else if (pattern === 'ore') {
    ctx.fillStyle = accentHex;
    const spots = [
      [12, 14, 10, 8],
      [38, 10, 12, 10],
      [22, 38, 14, 10],
      [44, 42, 9, 11],
    ];
    for (const [x, y, w, h] of spots) {
      ctx.fillRect(x, y, w, h);
    }
  } else if (pattern === 'crystal') {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(32, 6);
    ctx.lineTo(54, 32);
    ctx.lineTo(32, 58);
    ctx.lineTo(10, 32);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'tnt') {
    ctx.fillStyle = '#f3ebd8';
    ctx.fillRect(0, 20, size, 24);
    ctx.fillStyle = '#201816';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KEG', 32, 32);
  } else if (pattern === 'glass') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.beginPath();
    ctx.moveTo(32, 2);
    ctx.lineTo(32, size - 2);
    ctx.moveTo(2, 32);
    ctx.lineTo(size - 2, 32);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, size, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, size - 2, size, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

export function createTerrainMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): Map<TileType, THREE.MeshStandardMaterial> {
  const map = new Map<TileType, THREE.MeshStandardMaterial>();
  const std = (
    tex: THREE.CanvasTexture | null,
    roughness: number,
    metalness = 0.04,
    extra: Partial<THREE.MeshStandardMaterialParameters> = {},
  ) =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex ?? undefined,
      roughness,
      metalness,
      ...extra,
    });

  map.set(TileType.Grass, std(makeBlockTexture('#59a64c', '#3d8034', 'grass', maxAnisotropy), 0.85));
  map.set(TileType.Dirt, std(makeBlockTexture('#7c5539', '#5c3c26', 'noise', maxAnisotropy), 0.92));
  map.set(TileType.Stone, std(makeBlockTexture('#78838b', '#5b646b', 'noise', maxAnisotropy), 0.82));
  map.set(TileType.Cobble, std(makeBlockTexture('#8b9399', '#5a6168', 'bricks', maxAnisotropy), 0.84));
  map.set(TileType.Wood, std(makeBlockTexture('#9d6b43', '#6b4426', 'planks', maxAnisotropy), 0.78));
  map.set(TileType.Leaves, std(makeBlockTexture('#3f8a45', '#2a632f', 'noise', maxAnisotropy), 0.88));
  map.set(TileType.Sand, std(makeBlockTexture('#e6c982', '#cba85c', 'sand', maxAnisotropy), 0.9));
  map.set(TileType.Sandstone, std(makeBlockTexture('#d4ab6a', '#a97d42', 'bricks', maxAnisotropy), 0.84));
  map.set(TileType.Brick, std(makeBlockTexture('#a95545', '#76362b', 'bricks', maxAnisotropy), 0.8));
  map.set(TileType.RoofTile, std(makeBlockTexture('#b84d3c', '#7c2e22', 'roof', maxAnisotropy), 0.72));
  map.set(
    TileType.GlassGlow,
    std(makeBlockTexture('#ffe7a8', '#7d5b34', 'glass', maxAnisotropy), 0.25, 0.05, {
      emissive: new THREE.Color('#ffbd59'),
      emissiveIntensity: 0.75,
    }),
  );
  map.set(TileType.Snow, std(makeBlockTexture('#eef6fa', '#cfe3f0', 'noise', maxAnisotropy), 0.9));
  map.set(
    TileType.Ice,
    std(makeBlockTexture('#9ee4ff', '#62c4ed', 'crystal', maxAnisotropy), 0.18, 0.08, {
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.84,
    }),
  );
  map.set(TileType.Basalt, std(makeBlockTexture('#3a363d', '#232026', 'noise', maxAnisotropy), 0.85));
  map.set(
    TileType.EmberStone,
    std(makeBlockTexture('#472c2b', '#ff6e26', 'ore', maxAnisotropy), 0.55, 0.1, {
      emissive: new THREE.Color('#d94614'),
      emissiveIntensity: 0.55,
    }),
  );
  map.set(TileType.SakuraWood, std(makeBlockTexture('#8f545c', '#5e3239', 'planks', maxAnisotropy), 0.78));
  map.set(TileType.SakuraLeaves, std(makeBlockTexture('#f5a9c4', '#de7fa3', 'noise', maxAnisotropy), 0.86));
  map.set(TileType.Bamboo, std(makeBlockTexture('#6bbd5b', '#418f34', 'bamboo', maxAnisotropy), 0.72));
  map.set(
    TileType.Amethyst,
    std(makeBlockTexture('#7d4ec4', '#d8b3ff', 'crystal', maxAnisotropy), 0.28, 0.18, {
      emissive: new THREE.Color('#5c2e9c'),
      emissiveIntensity: 0.35,
    }),
  );
  map.set(TileType.MossyStone, std(makeBlockTexture('#637568', '#426b46', 'bricks', maxAnisotropy), 0.86));
  map.set(TileType.Terracotta, std(makeBlockTexture('#b8684b', '#8f472f', 'noise', maxAnisotropy), 0.84));
  map.set(TileType.CoalOre, std(makeBlockTexture('#6e767d', '#22262b', 'ore', maxAnisotropy), 0.76));
  map.set(TileType.IronOre, std(makeBlockTexture('#737a80', '#d4b89c', 'ore', maxAnisotropy), 0.58, 0.25));
  map.set(TileType.GoldOre, std(makeBlockTexture('#737c84', '#f7c948', 'ore', maxAnisotropy), 0.48, 0.35));
  map.set(
    TileType.Crystal,
    std(makeBlockTexture('#2c9492', '#82fff3', 'crystal', maxAnisotropy), 0.25, 0.15, {
      emissive: new THREE.Color('#3de6d8'),
      emissiveIntensity: 0.5,
    }),
  );
  map.set(
    TileType.RubyOre,
    std(makeBlockTexture('#686a78', '#f24b6a', 'ore', maxAnisotropy), 0.32, 0.2, {
      emissive: new THREE.Color('#b82442'),
      emissiveIntensity: 0.35,
    }),
  );
  map.set(
    TileType.MythrilOre,
    std(makeBlockTexture('#353954', '#7ca7ff', 'ore', maxAnisotropy), 0.24, 0.4, {
      emissive: new THREE.Color('#4275e6'),
      emissiveIntensity: 0.45,
    }),
  );
  map.set(TileType.Obsidian, std(makeBlockTexture('#2c253b', '#4d3e69', 'noise', maxAnisotropy), 0.5, 0.2));
  map.set(
    TileType.SecretBrick,
    std(makeBlockTexture('#352d4a', '#7c5ce6', 'bricks', maxAnisotropy), 0.42, 0.25, {
      emissive: new THREE.Color('#3b2870'),
      emissiveIntensity: 0.28,
    }),
  );
  map.set(TileType.Cloud, std(makeBlockTexture('#f3f7fa', '#d8e6f2', 'noise', maxAnisotropy), 0.94));
  map.set(
    TileType.BouncePad,
    std(makeBlockTexture('#45d87e', '#1d8a4b', 'planks', maxAnisotropy), 0.4, 0.1, {
      emissive: new THREE.Color('#27a85d'),
      emissiveIntensity: 0.28,
    }),
  );
  map.set(
    TileType.ShroomCap,
    std(makeBlockTexture('#7c45bf', '#c299ff', 'ore', maxAnisotropy), 0.65, 0.05, {
      emissive: new THREE.Color('#5c2e9c'),
      emissiveIntensity: 0.45,
    }),
  );
  map.set(TileType.TNT, std(makeBlockTexture('#cf453d', '#87241e', 'tnt', maxAnisotropy), 0.65));
  map.set(TileType.Fence, std(makeBlockTexture('#8a5b36', '#5e3c20', 'planks', maxAnisotropy), 0.8));
  map.set(
    TileType.Torch,
    (() => {
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#5c3c22';
      ctx.fillRect(0, 22, 32, 42);
      ctx.fillStyle = '#ff9a2e';
      ctx.fillRect(0, 0, 32, 22);
      ctx.fillStyle = '#fff099';
      ctx.fillRect(6, 4, 20, 12);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: new THREE.Color('#ff8c2b'),
        emissiveIntensity: 0.45,
        roughness: 0.55,
      });
    })(),
  );
  map.set(
    TileType.Water,
    new THREE.MeshStandardMaterial({
      color: 0x359ec4,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.78,
    }),
  );
  map.set(
    TileType.Campfire,
    new THREE.MeshStandardMaterial({
      color: 0x704528,
      emissive: new THREE.Color('#ff6e24'),
      emissiveIntensity: 0.6,
      roughness: 0.85,
    }),
  );

  return map;
}

export function createPickupMaterials(
  terrainMats: Map<TileType, THREE.MeshStandardMaterial>,
  maxAnisotropy: number,
): Map<ItemId, THREE.MeshStandardMaterial> {
  const mats = new Map<ItemId, THREE.MeshStandardMaterial>();

  const makeDropMat = (
    baseHex: string,
    accentHex: string,
    pattern: 'noise' | 'bricks' | 'planks' | 'ore' | 'crystal',
    roughness = 0.5,
    metalness = 0.15,
    emissiveHex?: string,
  ) =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeBlockTexture(baseHex, accentHex, pattern, maxAnisotropy),
      roughness,
      metalness,
      ...(emissiveHex
        ? { emissive: new THREE.Color(emissiveHex), emissiveIntensity: 0.35 }
        : {}),
    });

  // Reuse exact voxel textures for all placeable block drops
  for (const [id, def] of Object.entries(ITEM_DEFINITIONS) as [ItemId, (typeof ITEM_DEFINITIONS)[ItemId]][]) {
    if (def.placeTile !== undefined) {
      const tileMat = terrainMats.get(def.placeTile);
      if (tileMat) {
        mats.set(id, tileMat);
      }
    }
  }

  // Distinct textured drops for ores, gems, food, and relics
  mats.set('coal', makeDropMat('#2c3138', '#14171a', 'ore', 0.72, 0.08));
  mats.set('iron', makeDropMat('#c9d4de', '#8a98a6', 'bricks', 0.35, 0.55));
  mats.set('gold', makeDropMat('#f7c948', '#c98e1a', 'ore', 0.28, 0.65));
  mats.set('crystal', makeDropMat('#3de6d8', '#b8fff8', 'crystal', 0.22, 0.2, '#2bc4b7'));
  mats.set('ruby', makeDropMat('#e03457', '#ff99ae', 'crystal', 0.24, 0.25, '#a81838'));
  mats.set('mythril', makeDropMat('#5283f5', '#b8d1ff', 'crystal', 0.22, 0.45, '#305ec9'));
  mats.set('ancient_coin', makeDropMat('#ffd95e', '#b87f14', 'crystal', 0.3, 0.7, '#996a12'));
  mats.set('honey_bread', makeDropMat('#d9933b', '#f7c96e', 'planks', 0.78, 0.02));
  mats.set('potion', makeDropMat('#e6456b', '#ffc2d1', 'crystal', 0.32, 0.1, '#a62646'));
  mats.set('sundial_relic', makeDropMat('#f5ce62', '#82e8ff', 'crystal', 0.25, 0.55, '#c48d1f'));

  return mats;
}

let cachedShadowTex: THREE.CanvasTexture | null = null;
export function createContactShadow(radius = 0.48): THREE.Mesh {
  if (!cachedShadowTex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(10,14,12,0.48)');
    grad.addColorStop(1, 'rgba(10,14,12,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    cachedShadowTex = new THREE.CanvasTexture(c);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: cachedShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  rightArmPivot: THREE.Group;
  handTools: Partial<Record<ItemId, THREE.Group>>;
  duckHat: THREE.Group;
  gnomeCap: THREE.Group;
  moonBootGlowL: THREE.Mesh;
  moonBootGlowR: THREE.Mesh;
}

function buildWeaponMesh(kind: ItemId): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, -0.45, -0.18);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b35, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b94c, roughness: 0.35, metalness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd9e4ed, roughness: 0.25, metalness: 0.78 });

  if (kind === 'pickaxe') {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.68), woodMat);
    h.position.z = -0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.12), steelMat);
    head.position.z = -0.5;
    g.add(h, head);
  } else if (kind === 'sword' || kind === 'iron_sword' || kind === 'crystal_blade' || kind === 'shadow_katana') {
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(kind === 'shadow_katana' ? 0.18 : 0.3, 0.07, 0.08), goldMat);
    const bladeMat =
      kind === 'crystal_blade'
        ? new THREE.MeshStandardMaterial({ color: 0x72fff2, emissive: 0x2cd8cc, emissiveIntensity: 0.7, roughness: 0.2 })
        : kind === 'shadow_katana'
          ? new THREE.MeshStandardMaterial({ color: 0x2c203b, emissive: 0xb038e8, emissiveIntensity: 0.55, roughness: 0.22 })
          : kind === 'iron_sword'
            ? new THREE.MeshStandardMaterial({ color: 0xe8eff5, roughness: 0.2, metalness: 0.85 })
            : steelMat;
    const len = kind === 'crystal_blade' || kind === 'shadow_katana' ? 0.96 : kind === 'iron_sword' ? 0.85 : 0.74;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(kind === 'shadow_katana' ? 0.07 : 0.11, 0.04, len), bladeMat);
    blade.position.z = -len * 0.5;
    g.add(hilt, blade);
  } else if (kind === 'hunters_bow') {
    const stave = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.09), woodMat);
    stave.position.z = -0.18;
    const string = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.78, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xf5ecd8 }),
    );
    string.position.z = -0.08;
    g.add(stave, string);
  } else if (kind === 'crossbow') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.6), woodMat);
    stock.position.z = -0.22;
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.08), steelMat);
    prod.position.z = -0.45;
    g.add(stock, prod);
  } else if (kind === 'fire_staff' || kind === 'frost_wand') {
    const isFire = kind === 'fire_staff';
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, isFire ? 1.05 : 0.72), woodMat);
    rod.position.z = isFire ? -0.35 : -0.25;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isFire ? 0.14 : 0.11),
      new THREE.MeshStandardMaterial({
        color: isFire ? 0xff7729 : 0x73ebff,
        emissive: isFire ? 0xff4d14 : 0x2ec8f2,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    gem.position.z = isFire ? -0.92 : -0.65;
    g.add(rod, gem);
  } else if (kind === 'storm_spear') {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.35), woodMat);
    shaft.position.z = -0.48;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.34, 4),
      new THREE.MeshStandardMaterial({ color: 0x99dcff, emissive: 0x3b8be8, emissiveIntensity: 0.7, metalness: 0.5 }),
    );
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -1.25;
    g.add(shaft, tip);
  } else if (kind === 'warhammer') {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.92), woodMat);
    shaft.position.z = -0.35;
    const mallet = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x56606b, roughness: 0.35, metalness: 0.75 }),
    );
    mallet.position.z = -0.78;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.3), goldMat);
    band.position.z = -0.78;
    g.add(shaft, mallet, band);
  }
  return g;
}

export function buildPlayerRig(): PlayerRig {
  const root = new THREE.Group();
  root.add(createContactShadow(0.45));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b281d, roughness: 0.82 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x394b59, roughness: 0.78 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x2e7d5b, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c79e, roughness: 0.65 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x8f5b35, roughness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b94c, roughness: 0.35, metalness: 0.45 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.24), legMat);
  leftLeg.position.set(-0.14, 0.28, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.24), legMat);
  rightLeg.position.set(0.14, 0.28, 0);
  rightLeg.castShadow = true;

  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.28), bootMat);
  leftBoot.position.set(0, -0.22, 0.02);
  leftLeg.add(leftBoot);
  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.28), bootMat);
  rightBoot.position.set(0, -0.22, 0.02);
  rightLeg.add(rightBoot);

  const moonGlowMat = new THREE.MeshStandardMaterial({
    color: 0x73f0ff,
    emissive: 0x45d8ff,
    emissiveIntensity: 1.2,
    roughness: 0.3,
  });
  const moonBootGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.3), moonGlowMat);
  moonBootGlowL.position.set(0, -0.27, 0.02);
  moonBootGlowL.visible = false;
  leftLeg.add(moonBootGlowL);

  const moonBootGlowR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.3), moonGlowMat);
  moonBootGlowR.position.set(0, -0.27, 0.02);
  moonBootGlowR.visible = false;
  rightLeg.add(moonBootGlowR);

  bodyGroup.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.32), tunicMat);
  torso.position.set(0, 0.88, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.34), packMat);
  belt.position.set(0, 0.62, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.04), goldMat);
  buckle.position.set(0, 0, -0.17);
  belt.add(buckle);
  bodyGroup.add(belt);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), packMat);
  backpack.position.set(0, 0.9, 0.24);
  backpack.castShadow = true;
  bodyGroup.add(backpack);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.2), tunicMat);
  leftArm.position.set(-0.39, 0.88, 0);
  leftArm.castShadow = true;
  bodyGroup.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.39, 1.1, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.2), tunicMat);
  rightArm.position.set(0, -0.22, 0);
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);

  const toolIds: ItemId[] = [
    'pickaxe',
    'sword',
    'iron_sword',
    'crystal_blade',
    'hunters_bow',
    'crossbow',
    'fire_staff',
    'frost_wand',
    'storm_spear',
    'warhammer',
    'shadow_katana',
  ];
  const handTools: Partial<Record<ItemId, THREE.Group>> = {};
  for (const id of toolIds) {
    const m = buildWeaponMesh(id);
    m.visible = id === 'pickaxe';
    handTools[id] = m;
    rightArmPivot.add(m);
  }
  bodyGroup.add(rightArmPivot);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), skinMat);
  head.position.set(0, 1.44, 0);
  head.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.18, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.85 }),
  );
  hair.position.set(0, 0.18, 0.02);
  head.add(hair);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161d1a });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.04), eyeMat);
  eyeL.position.set(-0.1, 0.01, -0.22);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.04), eyeMat);
  eyeR.position.set(0.1, 0.01, -0.22);
  head.add(eyeL, eyeR);
  bodyGroup.add(head);

  const duckHat = new THREE.Group();
  duckHat.position.set(0, 1.72, 0);
  const duckBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd738, roughness: 0.4 }),
  );
  const duckHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd738, roughness: 0.4 }),
  );
  duckHead.position.set(0, 0.18, -0.1);
  const duckBeak = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.06, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf27929, roughness: 0.45 }),
  );
  duckBeak.position.set(0, 0.16, -0.24);
  duckHat.add(duckBody, duckHead, duckBeak);
  duckHat.visible = false;
  bodyGroup.add(duckHat);

  const gnomeCap = new THREE.Group();
  gnomeCap.position.set(0, 1.68, 0);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.56, 10),
    new THREE.MeshStandardMaterial({ color: 0xd13b3b, roughness: 0.72 }),
  );
  cone.position.y = 0.24;
  gnomeCap.add(cone);
  gnomeCap.visible = false;
  bodyGroup.add(gnomeCap);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    rightArmPivot,
    handTools,
    duckHat,
    gnomeCap,
    moonBootGlowL,
    moonBootGlowR,
  };
}

export function buildVillagerRig(role: VillagerRole): {
  root: THREE.Group;
  body: THREE.Group;
  marker: THREE.Mesh;
} {
  const root = new THREE.Group();
  root.add(createContactShadow(0.42));

  const body = new THREE.Group();
  root.add(body);

  const tunicColors: Record<VillagerRole, number> = {
    elder: 0x5c478f,
    baker: 0xd96b52,
    blacksmith: 0x454d59,
    collector: 0x3b8f74,
    merchant: 0xc98b32,
  };

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc39b, roughness: 0.65 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColors[role], roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x38322c, roughness: 0.85 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.26), pantsMat);
  legs.position.y = 0.27;
  legs.castShadow = true;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.32), tunicMat);
  torso.position.y = 0.87;
  torso.castShadow = true;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), tunicMat);
  armL.position.set(-0.36, 0.87, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), tunicMat);
  armR.position.set(0.36, 0.87, 0);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.42), skinMat);
  head.position.y = 1.44;
  head.castShadow = true;

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x181d1a });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.04), eyeMat);
  eyeL.position.set(-0.1, 0.02, 0.21);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.04), eyeMat);
  eyeR.position.set(0.1, 0.02, 0.21);
  head.add(eyeL, eyeR);

  if (role === 'elder') {
    const beard = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.28, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.8 }),
    );
    beard.position.set(0, -0.18, 0.2);
    head.add(beard);
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2c63, roughness: 0.75 }),
    );
    hat.position.set(0, 0.25, 0);
    head.add(hat);
  } else if (role === 'baker') {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.54, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf7efe1, roughness: 0.8 }),
    );
    apron.position.set(0, 0.8, 0.17);
    body.add(apron);
    const toque = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.22, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    );
    toque.position.set(0, 0.32, 0);
    head.add(toque);
  } else if (role === 'blacksmith') {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.58, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.85 }),
    );
    apron.position.set(0, 0.82, 0.18);
    body.add(apron);
    const goggles = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.1, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.35, metalness: 0.5 }),
    );
    goggles.position.set(0, 0.16, 0);
    head.add(goggles);
  } else if (role === 'merchant') {
    const turban = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf2e4c9, roughness: 0.75 }),
    );
    turban.scale.set(1.05, 0.75, 1.05);
    turban.position.set(0, 0.24, 0);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08),
      new THREE.MeshStandardMaterial({ color: 0xe64566, emissive: 0x991f38, emissiveIntensity: 0.5 }),
    );
    gem.position.set(0, 0.24, 0.25);
    head.add(turban, gem);
  } else {
    const featherCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xe0b24c, roughness: 0.7 }),
    );
    featherCap.position.set(0, 0.28, 0);
    head.add(featherCap);
  }

  body.add(legs, torso, armL, armR, head);

  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14),
    new THREE.MeshStandardMaterial({
      color: 0xffe27a,
      emissive: 0xf2b638,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    }),
  );
  marker.position.y = 2.25;
  root.add(marker);

  return { root, body, marker };
}

export function buildEnemyRig(kind: EnemyKind, isSoftwareGl: boolean): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadow(kind === 'golem' ? 0.65 : 0.45));

  if (kind === 'slime') {
    const outer = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.72, 0.84),
      new THREE.MeshStandardMaterial({
        color: 0x45d678,
        roughness: 0.25,
        transparent: true,
        opacity: isSoftwareGl ? 0.8 : 0.76,
      }),
    );
    outer.position.y = 0.36;
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.36, 0.42),
      new THREE.MeshStandardMaterial({
        color: 0x1a7840,
        emissive: 0x1c9952,
        emissiveIntensity: 0.4,
      }),
    );
    core.position.y = 0.32;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f1a12 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.06), eyeMat);
    eyeL.position.set(-0.18, 0.44, 0.43);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.06), eyeMat);
    eyeR.position.set(0.18, 0.44, 0.43);
    g.add(outer, core, eyeL, eyeR);
  } else if (kind === 'wisp') {
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 0.44, 10),
      new THREE.MeshStandardMaterial({
        color: 0x9c6be8,
        emissive: 0x5c2ec2,
        emissiveIntensity: 0.55,
        roughness: 0.45,
      }),
    );
    cap.position.y = 0.82;
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xe7cfff,
        emissive: 0xb985ff,
        emissiveIntensity: 0.8,
        roughness: 0.3,
      }),
    );
    bell.position.y = 0.56;
    const mote1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xff9ef0 }),
    );
    mote1.position.set(0.45, 0.55, 0);
    const mote2 = mote1.clone();
    mote2.position.set(-0.45, 0.65, 0.1);
    g.add(cap, bell, mote1, mote2);
  } else if (kind === 'beetle') {
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.44, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x332b4f, roughness: 0.35, metalness: 0.45 }),
    );
    shell.position.y = 0.36;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.46, 0.98),
      new THREE.MeshStandardMaterial({
        color: 0xffa638,
        emissive: 0xd96b18,
        emissiveIntensity: 0.5,
      }),
    );
    stripe.position.y = 0.37;
    const hornL = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xffb347, roughness: 0.3 }),
    );
    hornL.position.set(-0.22, 0.34, 0.56);
    const hornR = hornL.clone();
    hornR.position.x = 0.22;
    g.add(shell, stripe, hornL, hornR);
  } else {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc99c5b, roughness: 0.85 });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.34), stoneMat);
    legL.position.set(-0.24, 0.25, 0);
    const legR = legL.clone();
    legR.position.x = 0.24;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.56), stoneMat);
    torso.position.y = 0.84;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22),
      new THREE.MeshStandardMaterial({
        color: 0x5ce8dc,
        emissive: 0x26c7b8,
        emissiveIntensity: 1.0,
      }),
    );
    core.position.set(0, 0.85, 0.26);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.4), stoneMat);
    head.position.y = 1.38;
    const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.32), stoneMat);
    fistL.position.set(-0.66, 0.74, 0.08);
    const fistR = fistL.clone();
    fistR.position.x = 0.66;
    g.add(legL, legR, torso, core, head, fistL, fistR);
  }

  return g;
}

export function buildPropRig(kind: PropKind): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'cat') {
    g.add(createContactShadow(0.38));
    const furMat = new THREE.MeshStandardMaterial({ color: 0xd97d3b, roughness: 0.78 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x8f4518, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.58), furMat);
    body.position.y = 0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.32), furMat);
    head.position.set(0, 0.42, 0.26);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), furMat);
    earL.position.set(-0.11, 0.6, 0.26);
    const earR = earL.clone();
    earR.position.x = 0.11;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), stripeMat);
    tail.position.set(0, 0.34, -0.32);
    tail.rotation.x = -0.5;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x76ff88 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
    eyeL.position.set(-0.08, 0.44, 0.43);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    g.add(body, head, earL, earR, tail, eyeL, eyeR);
  } else if (kind === 'rubber_duck') {
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffe042, roughness: 0.35 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf26b24, roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), yellowMat);
    body.scale.set(1.0, 0.82, 1.2);
    body.position.y = 0.24;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), yellowMat);
    head.position.set(0, 0.55, 0.2);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.2), beakMat);
    beak.position.set(0, 0.52, 0.42);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.32), yellowMat);
    wingL.position.set(-0.34, 0.26, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.34;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161616 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
    eyeL.position.set(-0.1, 0.6, 0.38);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    g.add(body, head, beak, wingL, wingR, eyeL, eyeR);
  } else if (kind === 'signpost') {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.0, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.85 }),
    );
    post.position.y = 0.5;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.46, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xb8814f, roughness: 0.75 }),
    );
    board.position.y = 0.92;
    const warn = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd13e36, roughness: 0.7 }),
    );
    warn.position.y = 0.96;
    g.add(post, board, warn);
  } else if (kind === 'gnome') {
    g.add(createContactShadow(0.35));
    const robe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.48, 10),
      new THREE.MeshStandardMaterial({ color: 0x2d6eb5, roughness: 0.75 }),
    );
    robe.position.y = 0.24;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf2c59c, roughness: 0.65 }),
    );
    head.position.y = 0.56;
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.85 }),
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.38, 0.12);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.7 }),
    );
    cap.position.y = 0.86;
    g.add(robe, head, beard, cap);
  } else if (kind === 'sky_cake') {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.4, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.35 }),
    );
    plate.position.y = 0.04;
    const tier1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0xf7e4c6, roughness: 0.7 }),
    );
    tier1.position.y = 0.2;
    const frosting = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xf57396, roughness: 0.45 }),
    );
    frosting.position.y = 0.34;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.4 }),
    );
    candle.position.y = 0.48;
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd24d,
        emissive: 0xff911c,
        emissiveIntensity: 1.6,
      }),
    );
    flame.position.y = 0.63;
    g.add(plate, tier1, frosting, candle, flame);
  } else if (kind === 'wishing_well') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6b072, roughness: 0.85 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4e2c, roughness: 0.8 });
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.72, 10, 1, false), stoneMat);
    curb.position.y = 0.36;
    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0x3ec6e0, emissive: 0x1a788f, emissiveIntensity: 0.35 }),
    );
    waterDisc.position.y = 0.73;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.14), woodMat);
    postL.position.set(-0.65, 1.3, 0);
    const postR = postL.clone();
    postR.position.x = 0.65;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: 0xb54e3c, roughness: 0.72 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.18;
    g.add(curb, waterDisc, postL, postR, roof);
  } else if (kind === 'dev_terminal') {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.64, 0.66),
      new THREE.MeshStandardMaterial({ color: 0x3c434d, roughness: 0.6 }),
    );
    desk.position.y = 0.32;
    const crt = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.52, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xd6d1c4, roughness: 0.5 }),
    );
    crt.position.set(-0.1, 0.9, 0);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.36, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x3bf08c,
        emissive: 0x26c76b,
        emissiveIntensity: 1.2,
      }),
    );
    screen.position.set(-0.1, 0.92, 0.24);
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xe65353, roughness: 0.35 }),
    );
    mug.position.set(0.36, 0.72, 0.12);
    g.add(desk, crt, screen, mug);
  } else if (kind === 'moon_shrine') {
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.74, 0.86),
      new THREE.MeshStandardMaterial({ color: 0x6f7b85, roughness: 0.8 }),
    );
    ped.position.y = 0.37;
    const owlBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: 0xa2b0bd, roughness: 0.65 }),
    );
    owlBody.position.y = 1.02;
    const owlEyeMat = new THREE.MeshStandardMaterial({
      color: 0x8af5ff,
      emissive: 0x4de2ff,
      emissiveIntensity: 1.2,
    });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), owlEyeMat);
    eyeL.position.set(-0.1, 1.14, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    g.add(ped, owlBody, eyeL, eyeR);
  } else if (kind === 'village_bell') {
    const bell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.36, 0.52, 12),
      new THREE.MeshStandardMaterial({ color: 0xf2c84b, roughness: 0.25, metalness: 0.8 }),
    );
    bell.position.y = 1.48;
    const clapper = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c4214, roughness: 0.4, metalness: 0.6 }),
    );
    clapper.position.y = 1.18;
    g.add(bell, clapper);
  } else if (kind === 'windmill') {
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.45, 10),
      new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.75 }),
    );
    hub.rotation.x = Math.PI / 2;
    g.add(hub);

    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.82 });
    const sparMat = new THREE.MeshStandardMaterial({ color: 0x734929, roughness: 0.8 });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 0.14), sparMat);
      spar.position.y = 2.2;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.92, 3.3, 0.05), sailMat);
      sail.position.set(0.48, 2.5, 0.04);
      arm.add(spar, sail);
      g.add(arm);
    }
  } else if (kind === 'anvil') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.32, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.4, metalness: 0.75 }),
    );
    base.position.y = 0.16;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.24, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x4c545e, roughness: 0.32, metalness: 0.82 }),
    );
    top.position.y = 0.44;
    g.add(base, top);
  } else if (kind === 'baker_oven') {
    const dome = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.0, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xa64f3c, roughness: 0.82 }),
    );
    dome.position.y = 0.5;
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.42, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xff6e1c,
        emissiveIntensity: 1.4,
      }),
    );
    glow.position.set(0, 0.36, 0.44);
    g.add(dome, glow);
  } else if (kind === 'campfire') {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x613c22, roughness: 0.88 });
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.8, 6), logMat);
    l1.rotation.z = Math.PI / 2;
    l1.rotation.y = 0.5;
    l1.position.y = 0.1;
    const l2 = l1.clone();
    l2.rotation.y = -0.6;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.58, 7),
      new THREE.MeshStandardMaterial({
        color: 0xffb038,
        emissive: 0xff6a14,
        emissiveIntensity: 1.5,
      }),
    );
    flame.position.y = 0.36;
    g.add(l1, l2, flame);
  }

  return g;
}
