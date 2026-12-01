import * as THREE from 'three';
import { generatePbrTextureSet, type PbrSurfacePattern } from './pbrTextures';
import { ITEM_DEFINITIONS } from './recipes';
import { TileType, type EnemyKind, type ItemId, type PropKind, type VillagerRole } from './types';

function makePbrBlockMaterial(
  baseHex: string,
  accentHex: string,
  pattern: PbrSurfacePattern,
  maxAnisotropy: number,
  seed: number,
  baseRoughness: number,
  metalness = 0.04,
  normalScale = 1.0,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
  texSize = 128,
): THREE.MeshStandardMaterial {
  const pbr = generatePbrTextureSet(baseHex, accentHex, pattern, maxAnisotropy, seed, texSize, baseRoughness);
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: pbr.roughnessMap,
    roughness: 1.0,
    metalness,
    ...extra,
  });
}

export function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  // 3 angled crossed 3D grass blades (3 triangles total per tuft for ultra-fast rendering)
  const blades = [
    { angle: 0.2, tilt: 0.09, h: 0.23, w: 0.042, ox: -0.02, oz: 0.01 },
    { angle: 2.3, tilt: 0.1, h: 0.27, w: 0.04, ox: 0.02, oz: 0.02 },
    { angle: 4.3, tilt: 0.09, h: 0.21, w: 0.04, ox: 0.0, oz: -0.02 },
  ];

  for (const b of blades) {
    const ca = Math.cos(b.angle);
    const sa = Math.sin(b.angle);
    const hw = b.w;
    const bendX = ca * b.tilt;
    const bendZ = sa * b.tilt;

    positions.push(
      b.ox - ca * hw, 0, b.oz - sa * hw,
      b.ox + ca * hw, 0, b.oz + sa * hw,
      b.ox + bendX, b.h, b.oz + bendZ,
    );
    for (let k = 0; k < 3; k++) {
      normals.push(0, 1, 0);
    }
    uvs.push(0, 0, 1, 0, 0.5, 1);
    indices.push(vertOffset, vertOffset + 1, vertOffset + 2);
    vertOffset += 3;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createGrassTuftMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
}

let cachedSharedPbr: {
  gunmetal?: ReturnType<typeof generatePbrTextureSet>;
  fabric?: ReturnType<typeof generatePbrTextureSet>;
  stone?: ReturnType<typeof generatePbrTextureSet>;
} = {};

function getSharedMaterialTextures(maxAnisotropy = 4) {
  if (!cachedSharedPbr.gunmetal) {
    cachedSharedPbr.gunmetal = generatePbrTextureSet('#2b3036', '#464e57', 'gunmetal', maxAnisotropy, 901, 128, 0.28);
  }
  if (!cachedSharedPbr.fabric) {
    cachedSharedPbr.fabric = generatePbrTextureSet('#394235', '#272e24', 'fabric', maxAnisotropy, 902, 128, 0.86);
  }
  if (!cachedSharedPbr.stone) {
    cachedSharedPbr.stone = generatePbrTextureSet('#5d6266', '#373b3e', 'rock', maxAnisotropy, 903, 128, 0.85);
  }
  return cachedSharedPbr;
}

export function createTerrainMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): Map<TileType, THREE.MeshStandardMaterial> {
  const map = new Map<TileType, THREE.MeshStandardMaterial>();
  getSharedMaterialTextures(maxAnisotropy);
  const ts = isSoftwareGl ? 128 : 256;

  map.set(TileType.Grass, makePbrBlockMaterial('#4d6b3b', '#334824', 'turf', maxAnisotropy, 11, 0.88, 0.02, 1.15, {}, ts));
  map.set(TileType.Dirt, makePbrBlockMaterial('#614734', '#3f2d20', 'earth', maxAnisotropy, 12, 0.92, 0.02, 1.2, {}, ts));
  map.set(TileType.Stone, makePbrBlockMaterial('#697075', '#464c52', 'rock', maxAnisotropy, 13, 0.84, 0.06, 1.3, {}, ts));
  map.set(TileType.Cobble, makePbrBlockMaterial('#767b80', '#484d52', 'cobble', maxAnisotropy, 14, 0.82, 0.05, 1.4, {}, ts));
  map.set(TileType.Wood, makePbrBlockMaterial('#7c5536', '#4c321d', 'timber', maxAnisotropy, 15, 0.78, 0.03, 1.2, {}, ts));
  map.set(TileType.Leaves, makePbrBlockMaterial('#365e32', '#1f3b1d', 'foliage', maxAnisotropy, 16, 0.86, 0.02, 1.3, {}, ts));
  map.set(TileType.Sand, makePbrBlockMaterial('#ccb07a', '#a88c58', 'sand', maxAnisotropy, 17, 0.9, 0.02, 0.95, {}, ts));
  map.set(TileType.Sandstone, makePbrBlockMaterial('#b89460', '#87683e', 'sandstone', maxAnisotropy, 18, 0.85, 0.03, 1.2, {}, ts));
  map.set(TileType.Brick, makePbrBlockMaterial('#8c4639', '#572b22', 'masonry', maxAnisotropy, 19, 0.82, 0.04, 1.35, {}, ts));
  map.set(TileType.RoofTile, makePbrBlockMaterial('#8f3f33', '#52221b', 'roof', maxAnisotropy, 20, 0.74, 0.06, 1.4, {}, ts));
  map.set(
    TileType.GlassGlow,
    makePbrBlockMaterial('#f5d896', '#333a3e', 'glass', maxAnisotropy, 21, 0.25, 0.2, 1.0, {
      emissive: new THREE.Color('#ffae42'),
      emissiveIntensity: 0.42,
    }),
  );
  map.set(TileType.Snow, makePbrBlockMaterial('#dce7ee', '#b7cad8', 'snow', maxAnisotropy, 22, 0.76, 0.02, 0.75));

  const icePbr = generatePbrTextureSet('#8bcbe3', '#529dbf', 'crystal', maxAnisotropy, 23, 128, 0.16);
  map.set(
    TileType.Ice,
    isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: icePbr.map,
          normalMap: icePbr.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: icePbr.roughnessMap,
          roughness: 0.25,
          metalness: 0.1,
          transparent: true,
          opacity: 0.8,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: icePbr.map,
          normalMap: icePbr.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: icePbr.roughnessMap,
          roughness: 1.0,
          metalness: 0.08,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.86,
        }),
  );

  map.set(TileType.Basalt, makePbrBlockMaterial('#2e2d33', '#19181d', 'rock', maxAnisotropy, 24, 0.86, 0.08, 1.3));
  map.set(
    TileType.EmberStone,
    makePbrBlockMaterial('#382322', '#ff6420', 'ore', maxAnisotropy, 25, 0.65, 0.12, 1.25, {
      emissive: new THREE.Color('#c93b0e'),
      emissiveIntensity: 0.38,
    }),
  );
  map.set(TileType.SakuraWood, makePbrBlockMaterial('#7a484e', '#4d2a2f', 'timber', maxAnisotropy, 26, 0.78, 0.03, 1.1));
  map.set(TileType.SakuraLeaves, makePbrBlockMaterial('#d993ad', '#b36682', 'foliage', maxAnisotropy, 27, 0.84, 0.02, 1.15));
  map.set(TileType.Bamboo, makePbrBlockMaterial('#549448', '#33612b', 'bamboo', maxAnisotropy, 28, 0.56, 0.04, 1.2));
  map.set(
    TileType.Amethyst,
    makePbrBlockMaterial('#6c42ab', '#bfa1f2', 'crystal', maxAnisotropy, 29, 0.28, 0.2, 1.25, {
      emissive: new THREE.Color('#52248f'),
      emissiveIntensity: 0.38,
    }),
  );
  map.set(TileType.MossyStone, makePbrBlockMaterial('#566659', '#354f38', 'cobble', maxAnisotropy, 30, 0.86, 0.04, 1.3));
  map.set(TileType.Terracotta, makePbrBlockMaterial('#9e5a42', '#733b28', 'sandstone', maxAnisotropy, 31, 0.84, 0.03, 1.1));
  map.set(TileType.CoalOre, makePbrBlockMaterial('#5e6469', '#1b1d20', 'ore', maxAnisotropy, 32, 0.78, 0.08, 1.25));
  map.set(TileType.IronOre, makePbrBlockMaterial('#61686e', '#c8b49d', 'ore', maxAnisotropy, 33, 0.52, 0.42, 1.25));
  map.set(TileType.GoldOre, makePbrBlockMaterial('#61686e', '#ebc04b', 'ore', maxAnisotropy, 34, 0.42, 0.58, 1.25));
  map.set(
    TileType.Crystal,
    makePbrBlockMaterial('#28807e', '#84f2e8', 'crystal', maxAnisotropy, 35, 0.24, 0.22, 1.2, {
      emissive: new THREE.Color('#2ec9bc'),
      emissiveIntensity: 0.52,
    }),
  );
  map.set(
    TileType.RubyOre,
    makePbrBlockMaterial('#565963', '#d93654', 'ore', maxAnisotropy, 36, 0.36, 0.32, 1.25, {
      emissive: new THREE.Color('#991a34'),
      emissiveIntensity: 0.38,
    }),
  );
  map.set(
    TileType.MythrilOre,
    makePbrBlockMaterial('#2e3347', '#6c99f2', 'ore', maxAnisotropy, 37, 0.28, 0.55, 1.25, {
      emissive: new THREE.Color('#3466d9'),
      emissiveIntensity: 0.45,
    }),
  );
  map.set(TileType.Obsidian, makePbrBlockMaterial('#23202e', '#3e3554', 'crystal', maxAnisotropy, 38, 0.38, 0.24, 1.2));
  map.set(
    TileType.SecretBrick,
    makePbrBlockMaterial('#2e283d', '#6d50c7', 'masonry', maxAnisotropy, 39, 0.45, 0.28, 1.25, {
      emissive: new THREE.Color('#342263'),
      emissiveIntensity: 0.3,
    }),
  );
  map.set(TileType.Cloud, makePbrBlockMaterial('#e3ebf2', '#c3d3e0', 'snow', maxAnisotropy, 40, 0.92, 0.01, 0.55));
  map.set(
    TileType.BouncePad,
    makePbrBlockMaterial('#389e64', '#222826', 'ordnance', maxAnisotropy, 41, 0.44, 0.25, 1.2, {
      emissive: new THREE.Color('#1f8a4d'),
      emissiveIntensity: 0.28,
    }),
  );
  map.set(
    TileType.ShroomCap,
    makePbrBlockMaterial('#683ca1', '#b48ee8', 'ore', maxAnisotropy, 42, 0.68, 0.06, 1.15, {
      emissive: new THREE.Color('#4c2482'),
      emissiveIntensity: 0.45,
    }),
  );
  map.set(TileType.TNT, makePbrBlockMaterial('#6e3a2e', '#c98e2b', 'ordnance', maxAnisotropy, 43, 0.62, 0.18, 1.2));
  map.set(TileType.Fence, makePbrBlockMaterial('#6e4b2e', '#452e1b', 'timber', maxAnisotropy, 44, 0.82, 0.03, 1.1));

  map.set(
    TileType.Torch,
    (() => {
      const pbr = generatePbrTextureSet('#593b24', '#ff992b', 'timber', maxAnisotropy, 45, 64, 0.65);
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pbr.map,
        normalMap: pbr.normalMap,
        emissive: new THREE.Color('#ff8c2b'),
        emissiveIntensity: 0.5,
        roughness: 0.55,
      });
    })(),
  );

  const waterPbr = generatePbrTextureSet('#225c75', '#347d99', 'water', maxAnisotropy, 46, 128, 0.08);
  map.set(
    TileType.Water,
    isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0x2a6f8c,
          normalMap: waterPbr.normalMap,
          normalScale: new THREE.Vector2(0.8, 0.8),
          roughness: 0.12,
          metalness: 0.18,
          transparent: true,
          opacity: 0.78,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x266b87,
          normalMap: waterPbr.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughness: 0.08,
          metalness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          ior: 1.333,
          transparent: true,
          opacity: 0.82,
        }),
  );

  map.set(
    TileType.Campfire,
    makePbrBlockMaterial('#4a3120', '#ff6e24', 'timber', maxAnisotropy, 47, 0.85, 0.04, 1.0, {
      emissive: new THREE.Color('#ff6a1c'),
      emissiveIntensity: 0.48,
    }),
  );

  return map;
}

export function createPickupMaterials(
  terrainMats: Map<TileType, THREE.MeshStandardMaterial>,
  maxAnisotropy: number,
): Map<ItemId, THREE.MeshStandardMaterial> {
  const mats = new Map<ItemId, THREE.MeshStandardMaterial>();

  for (const [id, def] of Object.entries(ITEM_DEFINITIONS) as [ItemId, (typeof ITEM_DEFINITIONS)[ItemId]][]) {
    if (def.placeTile !== undefined) {
      const tileMat = terrainMats.get(def.placeTile);
      if (tileMat) {
        mats.set(id, tileMat);
      }
    }
  }

  mats.set('coal', makePbrBlockMaterial('#282c32', '#121417', 'ore', maxAnisotropy, 201, 0.74, 0.1));
  mats.set('iron', makePbrBlockMaterial('#aeb8c2', '#737d87', 'gunmetal', maxAnisotropy, 202, 0.32, 0.78));
  mats.set('gold', makePbrBlockMaterial('#e6b948', '#a87518', 'gunmetal', maxAnisotropy, 203, 0.25, 0.85));
  mats.set('crystal', makePbrBlockMaterial('#36d6c8', '#a8f7ef', 'crystal', maxAnisotropy, 204, 0.22, 0.25, 1.0, { emissive: new THREE.Color('#27b8ab'), emissiveIntensity: 0.35 }));
  mats.set('ruby', makePbrBlockMaterial('#cf2e4f', '#f58ca1', 'crystal', maxAnisotropy, 205, 0.22, 0.28, 1.0, { emissive: new THREE.Color('#961430'), emissiveIntensity: 0.38 }));
  mats.set('mythril', makePbrBlockMaterial('#4977de', '#a6c4fa', 'crystal', maxAnisotropy, 206, 0.22, 0.5, 1.0, { emissive: new THREE.Color('#2b55ba'), emissiveIntensity: 0.42 }));
  mats.set('ancient_coin', makePbrBlockMaterial('#ebbf4b', '#9c6c14', 'gunmetal', maxAnisotropy, 207, 0.26, 0.82, 1.0, { emissive: new THREE.Color('#80580d'), emissiveIntensity: 0.25 }));
  mats.set('honey_bread', makePbrBlockMaterial('#bd7e32', '#e8b65c', 'timber', maxAnisotropy, 208, 0.8, 0.02));
  mats.set('potion', makePbrBlockMaterial('#cf3e5f', '#f7b2c2', 'crystal', maxAnisotropy, 209, 0.26, 0.12, 1.0, { emissive: new THREE.Color('#991e3b'), emissiveIntensity: 0.35 }));
  mats.set('sundial_relic', makePbrBlockMaterial('#e3ba52', '#78d9f0', 'crystal', maxAnisotropy, 210, 0.24, 0.65, 1.0, { emissive: new THREE.Color('#ab7a18'), emissiveIntensity: 0.35 }));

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
    grad.addColorStop(0, 'rgba(6,9,8,0.62)');
    grad.addColorStop(0.6, 'rgba(6,9,8,0.28)');
    grad.addColorStop(1, 'rgba(6,9,8,0)');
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
  mesh.position.y = 0.025;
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

function buildWeaponMesh(kind: ItemId, isSoftwareGl = false): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, -0.42, -0.18);
  const shared = getSharedMaterialTextures();

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: shared.gunmetal!.map,
    normalMap: shared.gunmetal!.normalMap,
    roughnessMap: shared.gunmetal!.roughnessMap,
    roughness: 1.0,
    metalness: 0.86,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x1d2124,
    normalMap: shared.fabric!.normalMap,
    roughness: 0.82,
    metalness: 0.08,
  });
  const fdeMat = new THREE.MeshStandardMaterial({
    color: 0x73634a,
    normalMap: shared.fabric!.normalMap,
    roughness: 0.78,
    metalness: 0.1,
  });
  const steelEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7de,
    normalMap: shared.gunmetal!.normalMap,
    roughness: 0.22,
    metalness: 0.9,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb89242,
    roughness: 0.3,
    metalness: 0.85,
  });
  const opticGlassMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0x35c49b,
        emissive: 0x1e8f6e,
        emissiveIntensity: 0.45,
        roughness: 0.14,
        metalness: 0.2,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x35c49b,
        emissive: 0x1e8f6e,
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });

  if (kind === 'pickaxe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.72, 8), polymerMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.22;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), fdeMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = 0.02;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), gunmetalMat);
    collar.position.z = -0.5;
    const pickLeft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 4), steelEdgeMat);
    pickLeft.rotation.z = Math.PI / 2;
    pickLeft.position.set(-0.18, 0, -0.52);
    const pickRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.09), steelEdgeMat);
    pickRight.position.set(0.14, 0, -0.5);
    g.add(shaft, grip, collar, pickLeft, pickRight);
  } else if (kind === 'sword' || kind === 'iron_sword' || kind === 'crystal_blade' || kind === 'shadow_katana') {
    const isKatana = kind === 'shadow_katana';
    const isCrystal = kind === 'crystal_blade';
    const len = isCrystal || isKatana ? 0.98 : kind === 'iron_sword' ? 0.88 : 0.76;

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.22, 8), polymerMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = 0.08;
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.06, 8), gunmetalMat);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.z = 0.2;
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(isKatana ? 0.16 : 0.28, 0.06, 0.06),
      isCrystal ? brassMat : gunmetalMat,
    );
    guard.position.z = -0.04;

    const bladeMat = isCrystal
      ? new THREE.MeshStandardMaterial({
          color: 0x62d9cf,
          emissive: 0x22a69c,
          emissiveIntensity: 0.65,
          roughness: 0.18,
          metalness: 0.5,
        })
      : isKatana
        ? new THREE.MeshStandardMaterial({
            color: 0x241d2e,
            emissive: 0x9930cc,
            emissiveIntensity: 0.45,
            roughness: 0.2,
            metalness: 0.85,
          })
        : steelEdgeMat;

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(isKatana ? 0.045 : 0.075, 0.034, len * 0.85),
      bladeMat,
    );
    spine.position.z = -len * 0.45;
    const fuller = new THREE.Mesh(
      new THREE.BoxGeometry(isKatana ? 0.018 : 0.025, 0.038, len * 0.6),
      gunmetalMat,
    );
    fuller.position.z = -len * 0.42;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(isKatana ? 0.026 : 0.042, 0.16, 4), bladeMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -len * 0.94;
    g.add(grip, pommel, guard, spine, fuller, tip);
  } else if (kind === 'hunters_bow') {
    // Tactical Compound Marksman Bow
    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.09), gunmetalMat);
    riser.position.z = -0.18;
    const limbTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.06), polymerMat);
    limbTop.position.set(0, 0.3, -0.14);
    limbTop.rotation.x = -0.28;
    const limbBot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.06), polymerMat);
    limbBot.position.set(0, -0.3, -0.14);
    limbBot.rotation.x = 0.28;
    const sightPin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), opticGlassMat);
    sightPin.rotation.x = Math.PI / 2;
    sightPin.position.set(0.04, 0.06, -0.24);
    const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.28, 8), fdeMat);
    stab.rotation.x = Math.PI / 2;
    stab.position.set(0, -0.06, -0.34);
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.82, 4),
      new THREE.MeshBasicMaterial({ color: 0xcfc9bc }),
    );
    string.position.z = -0.06;
    g.add(riser, limbTop, limbBot, sightPin, stab, string);
  } else if (kind === 'crossbow') {
    // Tactical Carbon-Rail Marksman Crossbow / Launcher
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.62), gunmetalMat);
    receiver.position.z = -0.22;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.12, 0.24), fdeMat);
    stock.position.set(0, -0.02, 0.14);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.03, 0.42), polymerMat);
    rail.position.set(0, 0.07, -0.22);
    const holoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.09), polymerMat);
    holoFrame.position.set(0, 0.115, -0.16);
    const holoLens = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.042, 0.015), opticGlassMat);
    holoLens.position.set(0, 0.118, -0.15);
    const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8), polymerMat);
    foregrip.position.set(0, -0.11, -0.34);
    const prodL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.06), fdeMat);
    prodL.position.set(-0.17, 0.01, -0.46);
    prodL.rotation.y = 0.22;
    const prodR = prodL.clone();
    prodR.position.x = 0.17;
    prodR.rotation.y = -0.22;
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8), steelEdgeMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.01, -0.56);
    g.add(receiver, stock, rail, holoFrame, holoLens, foregrip, prodL, prodR, muzzle);
  } else if (kind === 'fire_staff' || kind === 'frost_wand') {
    const isFire = kind === 'fire_staff';
    const len = isFire ? 1.08 : 0.76;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, len, 10), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = isFire ? -0.35 : -0.25;
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 8), polymerMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.z = isFire ? -0.68 : -0.46;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 12), brassMat);
    coil.position.z = isFire ? -0.82 : -0.58;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isFire ? 0.13 : 0.1),
      new THREE.MeshStandardMaterial({
        color: isFire ? 0xff7024 : 0x62dcff,
        emissive: isFire ? 0xff4510 : 0x24b8eb,
        emissiveIntensity: 0.75,
        roughness: 0.16,
      }),
    );
    gem.position.z = isFire ? -0.94 : -0.68;
    g.add(barrel, shroud, coil, gem);
  } else if (kind === 'storm_spear') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 1.38, 8), gunmetalMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.48;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8), polymerMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = -0.15;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), brassMat);
    guard.position.z = -1.08;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.36, 4),
      new THREE.MeshStandardMaterial({ color: 0x99dcff, emissive: 0x2e7de0, emissiveIntensity: 0.65, metalness: 0.78, roughness: 0.2 }),
    );
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -1.26;
    g.add(shaft, grip, guard, tip);
  } else if (kind === 'warhammer') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.94, 8), polymerMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.35;
    const mallet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.26), gunmetalMat);
    mallet.position.z = -0.78;
    const faceL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.29, 0.29), steelEdgeMat);
    faceL.position.set(-0.22, 0, -0.78);
    const faceR = faceL.clone();
    faceR.position.x = 0.22;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.28), brassMat);
    band.position.z = -0.78;
    g.add(shaft, mallet, faceL, faceR, band);
  }

  g.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
    }
  });
  return g;
}

export function buildPlayerRig(isSoftwareGl = false): PlayerRig {
  const root = new THREE.Group();
  root.add(createContactShadow(0.48));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shared = getSharedMaterialTextures();

  const bduClothMat = new THREE.MeshStandardMaterial({
    color: 0x454f3d, // Tactical Olive-Drab BDU
    normalMap: shared.fabric!.normalMap,
    roughnessMap: shared.fabric!.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  });
  const plateCarrierMat = new THREE.MeshStandardMaterial({
    color: 0x5c5343, // Coyote Tan / Multicam Plate Carrier
    normalMap: shared.fabric!.normalMap,
    roughnessMap: shared.fabric!.roughnessMap,
    roughness: 0.92,
    metalness: 0.06,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1f1d1b, roughness: 0.78, metalness: 0.1 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x222624, roughness: 0.55, metalness: 0.2 });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: shared.gunmetal!.map,
    normalMap: shared.gunmetal!.normalMap,
    roughness: 0.32,
    metalness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdba982, roughness: 0.62, metalness: 0.02 });
  const visorMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0x162226,
        roughness: 0.14,
        metalness: 0.45,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x162226,
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });

  // Legs with knee pads, boots & optional holster
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.24), bduClothMat);
  leftLeg.position.set(-0.14, 0.28, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.24), bduClothMat);
  rightLeg.position.set(0.14, 0.28, 0);
  rightLeg.castShadow = true;

  const kneeL = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.06), padMat);
  kneeL.position.set(0, -0.02, -0.12);
  leftLeg.add(kneeL);
  const kneeR = kneeL.clone();
  rightLeg.add(kneeR);

  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.14), padMat);
  holster.position.set(0.13, 0.08, 0);
  rightLeg.add(holster);

  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.29), bootMat);
  leftBoot.position.set(0, -0.21, -0.02);
  leftLeg.add(leftBoot);
  const rightBoot = leftBoot.clone();
  rightLeg.add(rightBoot);

  const moonGlowMat = new THREE.MeshStandardMaterial({
    color: 0x73f0ff,
    emissive: 0x45d8ff,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const moonBootGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.31), moonGlowMat);
  moonBootGlowL.position.set(0, -0.27, -0.02);
  moonBootGlowL.visible = false;
  leftLeg.add(moonBootGlowL);

  const moonBootGlowR = moonBootGlowL.clone();
  rightLeg.add(moonBootGlowR);

  bodyGroup.add(leftLeg, rightLeg);

  // Torso Combat Shirt + Ballistic Plate Carrier + Mag Pouches + Radio
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.31), bduClothMat);
  torso.position.set(0, 0.88, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.36), plateCarrierMat);
  vest.position.set(0, 0.91, 0);
  vest.castShadow = true;
  bodyGroup.add(vest);

  // Triple chest mag pouches
  for (let i = -1; i <= 1; i++) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.08), padMat);
    pouch.position.set(i * 0.15, 0.82, -0.2);
    bodyGroup.add(pouch);
  }

  // Shoulder PTT Radio & whip antenna
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), gunmetalMat);
  radio.position.set(-0.22, 1.06, -0.17);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.36, 5), padMat);
  antenna.position.set(-0.22, 1.28, 0.18);
  bodyGroup.add(radio, antenna);

  // Tactical Utility Belt & Buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.36), padMat);
  belt.position.set(0, 0.62, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), gunmetalMat);
  buckle.position.set(0, 0, -0.19);
  belt.add(buckle);
  bodyGroup.add(belt);

  // Tactical Field Rucksack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.22), plateCarrierMat);
  backpack.position.set(0, 0.9, 0.25);
  backpack.castShadow = true;
  const packStrap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.24), padMat);
  packStrap.position.set(0, 0.92, 0.25);
  bodyGroup.add(backpack, packStrap);

  // Left Arm + Pauldron + Glove
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.2), bduClothMat);
  leftArm.position.set(-0.39, 0.88, 0);
  leftArm.castShadow = true;
  const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.24), plateCarrierMat);
  pauldronL.position.set(0, 0.2, 0);
  const gloveL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.21), padMat);
  gloveL.position.set(0, -0.22, 0);
  leftArm.add(pauldronL, gloveL);
  bodyGroup.add(leftArm);

  // Right Arm Pivot + Pauldron + Glove + Tactical Weapons
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.39, 1.1, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.2), bduClothMat);
  rightArm.position.set(0, -0.22, 0);
  rightArm.castShadow = true;
  const pauldronR = pauldronL.clone();
  const gloveR = gloveL.clone();
  rightArm.add(pauldronR, gloveR);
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
    const m = buildWeaponMesh(id, isSoftwareGl);
    m.visible = id === 'pickaxe';
    handTools[id] = m;
    rightArmPivot.add(m);
  }
  bodyGroup.add(rightArmPivot);

  // Head + Balaclava + Ops-Core FAST Helmet + Dual-Tube NVGs + Comms Headset
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.set(0, 1.44, 0);
  head.castShadow = true;

  const balaclava = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.18, 0.435), padMat);
  balaclava.position.set(0, -0.14, 0);
  head.add(balaclava);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.08), visorMat);
  visor.position.set(0, 0.03, -0.2);
  head.add(visor);

  const helmetShell = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.48), bduClothMat);
  helmetShell.position.set(0, 0.16, 0.01);
  helmetShell.castShadow = true;
  head.add(helmetShell);

  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.07), gunmetalMat);
  nvgMount.position.set(0, 0.18, -0.24);
  const nvgTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 8), gunmetalMat);
  nvgTubeL.rotation.x = Math.PI / 2;
  nvgTubeL.position.set(-0.065, 0.22, -0.29);
  const nvgTubeR = nvgTubeL.clone();
  nvgTubeR.position.x = 0.065;
  const nvgLensL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8),
    new THREE.MeshStandardMaterial({ color: 0x3bf08c, emissive: 0x1ea85c, emissiveIntensity: 0.55, roughness: 0.1 }),
  );
  nvgLensL.rotation.x = Math.PI / 2;
  nvgLensL.position.set(-0.065, 0.22, -0.36);
  const nvgLensR = nvgLensL.clone();
  nvgLensR.position.x = 0.065;
  head.add(nvgMount, nvgTubeL, nvgTubeR, nvgLensL, nvgLensR);

  const earCupL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), padMat);
  earCupL.rotation.z = Math.PI / 2;
  earCupL.position.set(-0.25, 0.02, 0.02);
  const earCupR = earCupL.clone();
  earCupR.position.x = 0.25;
  head.add(earCupL, earCupR);

  bodyGroup.add(head);

  const duckHat = new THREE.Group();
  duckHat.position.set(0, 1.76, 0);
  const duckBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8c435, roughness: 0.4 }),
  );
  const duckHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8c435, roughness: 0.4 }),
  );
  duckHead.position.set(0, 0.18, -0.1);
  const duckBeak = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.06, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xd96b24, roughness: 0.45 }),
  );
  duckBeak.position.set(0, 0.16, -0.24);
  duckHat.add(duckBody, duckHead, duckBeak);
  duckHat.visible = false;
  bodyGroup.add(duckHat);

  const gnomeCap = new THREE.Group();
  gnomeCap.position.set(0, 1.72, 0);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.56, 10),
    new THREE.MeshStandardMaterial({ color: 0xb83535, roughness: 0.72 }),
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

  const shared = getSharedMaterialTextures();
  const coatColors: Record<VillagerRole, number> = {
    elder: 0x3b354d,
    baker: 0x874f3f,
    blacksmith: 0x333940,
    collector: 0x365947,
    merchant: 0x7a5c32,
  };

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a47e, roughness: 0.62, metalness: 0.02 });
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColors[role],
    normalMap: shared.fabric!.normalMap,
    roughnessMap: shared.fabric!.roughnessMap,
    roughness: 0.9,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x262420,
    normalMap: shared.fabric!.normalMap,
    roughness: 0.88,
  });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.65, metalness: 0.08 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.72, metalness: 0.1 });

  // Articulated legs & boots
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.56, 8), pantsMat);
  legL.position.set(-0.11, 0.34, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.11;

  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.24), bootMat);
  bootL.position.set(-0.11, 0.08, 0.02);
  bootL.castShadow = true;
  const bootR = bootL.clone();
  bootR.position.x = 0.11;

  // Tailored torso + belt + shoulders
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.62, 10), coatMat);
  torso.scale.set(1.12, 1, 0.72);
  torso.position.y = 0.9;
  torso.castShadow = true;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.09, 10), leatherMat);
  belt.scale.set(1.14, 1, 0.74);
  belt.position.y = 0.66;

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.52, 8), coatMat);
  armL.position.set(-0.29, 0.9, 0);
  armL.rotation.z = 0.1;
  armL.castShadow = true;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), skinMat);
  handL.position.set(-0.32, 0.62, 0.02);

  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.52, 8), coatMat);
  armR.position.set(0.29, 0.9, 0);
  armR.rotation.z = -0.1;
  armR.castShadow = true;
  const handR = handL.clone();
  handR.position.x = 0.32;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 8), skinMat);
  neck.position.y = 1.24;

  // Sculpted cranium & facial structure
  const head = new THREE.Group();
  head.position.y = 1.42;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  cranium.castShadow = true;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.05), skinMat);
  nose.position.set(0, -0.01, 0.18);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161918 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeMat);
  eyeL.position.set(-0.062, 0.025, 0.16);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.062;
  head.add(cranium, nose, eyeL, eyeR);

  if (role === 'elder') {
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.88 }),
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.14, 0.1);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: 0x352e45, normalMap: shared.fabric!.normalMap, roughness: 0.86 }),
    );
    hood.position.y = 0.02;
    head.add(beard, hood);
  } else if (role === 'baker') {
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.22, 0.56, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshStandardMaterial({ color: 0xd9d1c3, normalMap: shared.fabric!.normalMap, roughness: 0.86 }),
    );
    apron.scale.set(1.13, 1, 0.74);
    apron.position.y = 0.76;
    body.add(apron);
    const flatCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.19, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xded9cf, roughness: 0.86 }),
    );
    flatCap.position.y = 0.19;
    head.add(flatCap);
  } else if (role === 'blacksmith') {
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.23, 0.6, 10, 1, false, -Math.PI * 0.44, Math.PI * 0.88),
      leatherMat,
    );
    apron.scale.set(1.14, 1, 0.75);
    apron.position.y = 0.76;
    body.add(apron);
    const goggles = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.065, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x9c7432, roughness: 0.28, metalness: 0.8 }),
    );
    goggles.position.set(0, 0.09, 0.02);
    head.add(goggles);
  } else if (role === 'merchant') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.18), leatherMat);
    pack.position.set(0, 0.92, -0.2);
    body.add(pack);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: 0xb8ab95, roughness: 0.82 }),
    );
    cap.position.y = 0.03;
    head.add(cap);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: 0x3b2b1d, roughness: 0.84 }),
    );
    hair.position.y = 0.02;
    const beret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x576146, roughness: 0.82 }),
    );
    beret.rotation.z = 0.14;
    beret.position.set(0.02, 0.17, 0);
    head.add(hair, beret);
  }

  body.add(legL, legR, bootL, bootR, torso, belt, armL, armR, handL, handR, neck, head);

  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09),
    new THREE.MeshStandardMaterial({
      color: 0xe6c35a,
      emissive: 0xc29327,
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.65,
    }),
  );
  marker.position.y = 2.15;
  root.add(marker);

  return { root, body, marker };
}

export function buildEnemyRig(kind: EnemyKind, isSoftwareGl: boolean): THREE.Group {
  const g = new THREE.Group();
  g.add(createContactShadow(kind === 'golem' ? 0.68 : 0.46));
  const shared = getSharedMaterialTextures();

  if (kind === 'slime') {
    const outer = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 10),
      isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: 0x359e58,
            roughness: 0.18,
            metalness: 0.08,
            transparent: true,
            opacity: 0.82,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0x359e58,
            roughness: 0.14,
            metalness: 0.05,
            clearcoat: 1.0,
            clearcoatRoughness: 0.08,
            transparent: true,
            opacity: 0.78,
          }),
    );
    outer.scale.set(1.05, 0.82, 1.05);
    outer.position.y = 0.36;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22),
      new THREE.MeshStandardMaterial({
        color: 0x165e33,
        emissive: 0x1b8749,
        emissiveIntensity: 0.55,
      }),
    );
    core.position.y = 0.32;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0b120e });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.06), eyeMat);
    eyeL.position.set(-0.16, 0.42, 0.41);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.16;
    g.add(outer, core, eyeL, eyeR);
  } else if (kind === 'wisp') {
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 0.52, 12),
      new THREE.MeshStandardMaterial({
        color: 0x6f4ab3,
        emissive: 0x452299,
        emissiveIntensity: 0.6,
        roughness: 0.45,
      }),
    );
    cap.position.y = 0.85;
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xd4b8f2,
        emissive: 0x9b64eb,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      }),
    );
    bell.position.y = 0.56;
    const mote1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xff8ce8 }),
    );
    mote1.position.set(0.45, 0.55, 0);
    const mote2 = mote1.clone();
    mote2.position.set(-0.45, 0.65, 0.1);
    g.add(cap, bell, mote1, mote2);
  } else if (kind === 'beetle') {
    const carapaceMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0x28223d,
          normalMap: shared.gunmetal!.normalMap,
          roughness: 0.25,
          metalness: 0.72,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x28223d,
          normalMap: shared.gunmetal!.normalMap,
          roughness: 0.22,
          metalness: 0.68,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
        });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), carapaceMat);
    shell.scale.set(0.95, 0.58, 1.15);
    shell.position.y = 0.34;
    shell.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.42, 0.9),
      new THREE.MeshStandardMaterial({
        color: 0xd98626,
        emissive: 0xb85310,
        emissiveIntensity: 0.55,
      }),
    );
    stripe.position.y = 0.36;
    const hornL = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.38, 6),
      new THREE.MeshStandardMaterial({ color: 0xe69f3a, roughness: 0.28, metalness: 0.45 }),
    );
    hornL.rotation.x = Math.PI / 2;
    hornL.position.set(-0.2, 0.32, 0.58);
    const hornR = hornL.clone();
    hornR.position.x = 0.2;
    g.add(shell, stripe, hornL, hornR);
  } else {
    // Rugged armored stone golem
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8a7254,
      map: shared.stone!.map,
      normalMap: shared.stone!.normalMap,
      roughness: 0.85,
      metalness: 0.12,
    });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.34), stoneMat);
    legL.position.set(-0.24, 0.25, 0);
    legL.castShadow = true;
    const legR = legL.clone();
    legR.position.x = 0.24;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.74, 0.58), stoneMat);
    torso.position.y = 0.84;
    torso.castShadow = true;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24),
      new THREE.MeshStandardMaterial({
        color: 0x54e3d6,
        emissive: 0x22baa8,
        emissiveIntensity: 0.65,
      }),
    );
    core.position.set(0, 0.85, 0.26);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.4), stoneMat);
    head.position.y = 1.38;
    const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.32), stoneMat);
    fistL.position.set(-0.68, 0.74, 0.08);
    fistL.castShadow = true;
    const fistR = fistL.clone();
    fistR.position.x = 0.68;
    g.add(legL, legR, torso, core, head, fistL, fistR);
  }

  return g;
}

export function buildPropRig(kind: PropKind): THREE.Group {
  const g = new THREE.Group();
  const shared = getSharedMaterialTextures();

  if (kind === 'cat') {
    g.add(createContactShadow(0.38));
    const furMat = new THREE.MeshStandardMaterial({ color: 0xb86730, roughness: 0.82 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x733612, roughness: 0.84 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.56), furMat);
    body.position.y = 0.2;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.3), furMat);
    head.position.set(0, 0.41, 0.25);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 4), furMat);
    earL.position.set(-0.1, 0.58, 0.25);
    const earR = earL.clone();
    earR.position.x = 0.1;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.09), stripeMat);
    tail.position.set(0, 0.34, -0.32);
    tail.rotation.x = -0.5;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x76ff88 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.04), eyeMat);
    eyeL.position.set(-0.08, 0.43, 0.41);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    g.add(body, head, earL, earR, tail, eyeL, eyeR);
  } else if (kind === 'rubber_duck') {
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xebca34, roughness: 0.32 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xd95f1e, roughness: 0.42 });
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
      new THREE.MeshStandardMaterial({ color: 0x593a22, roughness: 0.85 }),
    );
    post.position.y = 0.5;
    post.castShadow = true;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.46, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x996b42, roughness: 0.78 }),
    );
    board.position.y = 0.92;
    board.castShadow = true;
    const warn = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xb8362e, roughness: 0.7 }),
    );
    warn.position.y = 0.96;
    g.add(post, board, warn);
  } else if (kind === 'gnome') {
    g.add(createContactShadow(0.35));
    const robe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.48, 10),
      new THREE.MeshStandardMaterial({ color: 0x285f9e, roughness: 0.78 }),
    );
    robe.position.y = 0.24;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9ae86, roughness: 0.65 }),
    );
    head.position.y = 0.56;
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.85 }),
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.38, 0.12);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: 0xb83030, roughness: 0.72 }),
    );
    cap.position.y = 0.86;
    g.add(robe, head, beard, cap);
  } else if (kind === 'sky_cake') {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.4, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.3 }),
    );
    plate.position.y = 0.04;
    const tier1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0xebd7b7, roughness: 0.7 }),
    );
    tier1.position.y = 0.2;
    const frosting = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xd96484, roughness: 0.45 }),
    );
    frosting.position.y = 0.34;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xebd059, roughness: 0.4 }),
    );
    candle.position.y = 0.48;
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd24d,
        emissive: 0xff911c,
        emissiveIntensity: 0.9,
      }),
    );
    flame.position.y = 0.63;
    g.add(plate, tier1, frosting, candle, flame);
  } else if (kind === 'wishing_well') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xb89660,
      normalMap: shared.stone!.normalMap,
      roughness: 0.86,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x613e22, roughness: 0.8 });
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.72, 12, 1, false), stoneMat);
    curb.position.y = 0.36;
    curb.castShadow = true;
    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0x33a8bf, emissive: 0x16687a, emissiveIntensity: 0.35, roughness: 0.1 }),
    );
    waterDisc.position.y = 0.73;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.14), woodMat);
    postL.position.set(-0.65, 1.3, 0);
    const postR = postL.clone();
    postR.position.x = 0.65;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: 0x944032, roughness: 0.72 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.18;
    g.add(curb, waterDisc, postL, postR, roof);
  } else if (kind === 'dev_terminal') {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.64, 0.66),
      new THREE.MeshStandardMaterial({
        color: 0x2c323a,
        normalMap: shared.gunmetal!.normalMap,
        roughness: 0.45,
        metalness: 0.65,
      }),
    );
    desk.position.y = 0.32;
    const crt = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.52, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x3d434a, roughness: 0.45, metalness: 0.4 }),
    );
    crt.position.set(-0.1, 0.9, 0);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.36, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x38e082,
        emissive: 0x22b560,
        emissiveIntensity: 0.7,
      }),
    );
    screen.position.set(-0.1, 0.92, 0.24);
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xc94242, roughness: 0.35 }),
    );
    mug.position.set(0.36, 0.72, 0.12);
    g.add(desk, crt, screen, mug);
  } else if (kind === 'moon_shrine') {
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.74, 0.86),
      new THREE.MeshStandardMaterial({ color: 0x5c666e, normalMap: shared.stone!.normalMap, roughness: 0.82 }),
    );
    ped.position.y = 0.37;
    const owlBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: 0x8996a1, roughness: 0.65 }),
    );
    owlBody.position.y = 1.02;
    const owlEyeMat = new THREE.MeshStandardMaterial({
      color: 0x8af5ff,
      emissive: 0x4de2ff,
      emissiveIntensity: 0.65,
    });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), owlEyeMat);
    eyeL.position.set(-0.1, 1.14, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    g.add(ped, owlBody, eyeL, eyeR);
  } else if (kind === 'village_bell') {
    const bell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.36, 0.52, 14),
      new THREE.MeshStandardMaterial({ color: 0xd6b040, roughness: 0.24, metalness: 0.88 }),
    );
    bell.position.y = 1.48;
    const clapper = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2c12, roughness: 0.35, metalness: 0.75 }),
    );
    clapper.position.y = 1.18;
    g.add(bell, clapper);
  } else if (kind === 'windmill') {
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.45, 12),
      new THREE.MeshStandardMaterial({ color: 0x4a311d, roughness: 0.75 }),
    );
    hub.rotation.x = Math.PI / 2;
    g.add(hub);

    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xd9cfbc,
      normalMap: shared.fabric!.normalMap,
      roughness: 0.86,
    });
    const sparMat = new THREE.MeshStandardMaterial({ color: 0x5c3a20, roughness: 0.8 });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 0.14), sparMat);
      spar.position.y = 2.2;
      spar.castShadow = true;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.92, 3.3, 0.05), sailMat);
      sail.position.set(0.48, 2.5, 0.04);
      sail.castShadow = true;
      arm.add(spar, sail);
      g.add(arm);
    }
  } else if (kind === 'anvil') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.32, 0.44),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: shared.gunmetal!.map,
        normalMap: shared.gunmetal!.normalMap,
        roughness: 0.35,
        metalness: 0.86,
      }),
    );
    base.position.y = 0.16;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.24, 0.46),
      new THREE.MeshStandardMaterial({
        color: 0x626b75,
        normalMap: shared.gunmetal!.normalMap,
        roughness: 0.26,
        metalness: 0.9,
      }),
    );
    top.position.y = 0.44;
    g.add(base, top);
  } else if (kind === 'baker_oven') {
    const dome = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.0, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x8a4334, normalMap: shared.stone!.normalMap, roughness: 0.84 }),
    );
    dome.position.y = 0.5;
    dome.castShadow = true;
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.42, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xff6e1c,
        emissiveIntensity: 0.85,
      }),
    );
    glow.position.set(0, 0.36, 0.44);
    g.add(dome, glow);
  } else if (kind === 'campfire') {
    const stoneRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.09, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x4f5254, normalMap: shared.stone!.normalMap, roughness: 0.88 }),
    );
    stoneRing.rotation.x = Math.PI / 2;
    stoneRing.position.y = 0.08;
    const logMat = new THREE.MeshStandardMaterial({ color: 0x452b18, roughness: 0.9 });
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.8, 6), logMat);
    l1.rotation.z = Math.PI / 2;
    l1.rotation.y = 0.5;
    l1.position.y = 0.12;
    const l2 = l1.clone();
    l2.rotation.y = -0.6;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.58, 7),
      new THREE.MeshStandardMaterial({
        color: 0xffb038,
        emissive: 0xff6a14,
        emissiveIntensity: 0.95,
      }),
    );
    flame.position.y = 0.36;
    g.add(stoneRing, l1, l2, flame);
  }

  return g;
}
