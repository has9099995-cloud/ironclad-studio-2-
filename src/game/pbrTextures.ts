import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

export type PbrSurfacePattern =
  | 'turf'
  | 'earth'
  | 'rock'
  | 'masonry'
  | 'cobble'
  | 'timber'
  | 'sand'
  | 'sandstone'
  | 'roof'
  | 'ore'
  | 'crystal'
  | 'snow'
  | 'foliage'
  | 'bamboo'
  | 'bark'
  | 'ordnance'
  | 'glass'
  | 'fabric'
  | 'gunmetal'
  | 'water';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hash2Periodic(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise(u: number, v: number, period: number, seed: number): number {
  const gx = u * period;
  const gy = v * period;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = smoothstep(gx - x0);
  const fy = smoothstep(gy - y0);

  const a = hash2Periodic(x0, y0, period, seed);
  const b = hash2Periodic(x0 + 1, y0, period, seed);
  const c = hash2Periodic(x0, y0 + 1, period, seed);
  const d = hash2Periodic(x0 + 1, y0 + 1, period, seed);

  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

function periodicFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * periodicNoise(u, v, p, seed + o * 97);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function periodicVoronoi(u: number, v: number, cells: number, seed: number): { f1: number; edge: number; cellId: number } {
  const gx = u * cells;
  const gy = v * cells;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let d1 = 99;
  let d2 = 99;
  let bestId = 0;

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = ix + ox;
      const cy = iy + oy;
      const jx = cx + 0.15 + 0.7 * hash2Periodic(cx, cy, cells, seed + 13);
      const jy = cy + 0.15 + 0.7 * hash2Periodic(cx, cy, cells, seed + 47);
      const dx = gx - jx;
      const dy = gy - jy;
      const dist = Math.hypot(dx, dy);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
        bestId = hash2Periodic(cx, cy, cells, seed + 91);
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }
  return { f1: d1, edge: clamp01((d2 - d1) * 1.4), cellId: bestId };
}

function configureTexture(
  tex: THREE.DataTexture,
  isColor: boolean,
  maxAnisotropy: number,
  repeat = 1,
): THREE.DataTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function generatePbrTextureSet(
  baseHex: string,
  accentHex: string,
  pattern: PbrSurfacePattern,
  maxAnisotropy: number,
  seed = 101,
  size = 128,
  baseRoughness = 0.78,
): PbrTextureSet {
  const [br, bg, bb] = hexToRgb(baseHex);
  const [ar, ag, ab] = hexToRgb(accentHex);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const heightField = new Float32Array(size * size);

  let normalStrength = 2.4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const fbmLow = periodicFbm(u, v, 4, 4, seed);
      const fbmHigh = periodicFbm(u, v, 16, 3, seed + 333);
      const micro = periodicNoise(u, v, 64, seed + 777);

      let mixAccent = 0;
      let shade = 0.85 + fbmLow * 0.25 + (micro - 0.5) * 0.08;
      let height = fbmLow * 0.65 + fbmHigh * 0.35;
      let rough = baseRoughness + (fbmHigh - 0.5) * 0.14;

      switch (pattern) {
        case 'turf': {
          const blades = periodicFbm(u * 2.0, v * 2.0, 24, 3, seed + 19);
          const fineTuft = periodicNoise(u * 3.0, v * 3.0, 48, seed + 103);
          const soilPatch = clamp01((fbmLow - 0.56) * 3.2);
          mixAccent = clamp01(blades * 0.45 + soilPatch * 0.62);
          height = blades * 0.55 + fineTuft * 0.35 - soilPatch * 0.25;
          rough = clamp01(baseRoughness + (1 - blades) * 0.14);
          shade = 0.78 + blades * 0.26 + fineTuft * 0.1 - soilPatch * 0.16;
          normalStrength = 3.6;
          break;
        }
        case 'earth': {
          const pebble = periodicVoronoi(u, v, 10, seed + 5);
          const grit = clamp01(1 - pebble.f1 * 1.9);
          mixAccent = clamp01(fbmLow * 0.65 + grit * 0.42);
          height = fbmLow * 0.45 + fbmHigh * 0.28 + grit * 0.3;
          rough = clamp01(0.86 + (fbmHigh - 0.5) * 0.12);
          shade = 0.8 + fbmHigh * 0.22 + grit * 0.1;
          normalStrength = 3.5;
          break;
        }
        case 'rock': {
          const vor = periodicVoronoi(u, v, 6, seed + 21);
          const strata = periodicFbm(u * 0.6, v * 2.4, 8, 3, seed + 83);
          const crack = 1 - clamp01(vor.edge * 1.65);
          mixAccent = clamp01(fbmLow * 0.4 + crack * 0.62);
          height = strata * 0.42 + fbmHigh * 0.34 + vor.edge * 0.28 - crack * 0.28;
          rough = clamp01(baseRoughness + crack * 0.12 - fbmHigh * 0.1);
          shade = 0.78 + strata * 0.24 + fbmHigh * 0.16 - crack * 0.28;
          normalStrength = 4.0;
          break;
        }
        case 'cobble': {
          const vor = periodicVoronoi(u, v, 6, seed + 71);
          const mortar = vor.edge < 0.15 ? 1 : 0;
          const stoneVar = (vor.cellId - 0.5) * 0.28;
          const bevel = clamp01((vor.edge - 0.15) * 2.8);
          mixAccent = mortar ? 0.92 : clamp01(0.12 + fbmHigh * 0.34);
          height = mortar ? 0.14 : clamp01(0.45 + bevel * 0.36 + fbmHigh * 0.2);
          rough = mortar ? 0.95 : clamp01(baseRoughness - 0.1 + fbmHigh * 0.16);
          shade = mortar ? 0.5 : 0.84 + stoneVar + bevel * 0.12 + fbmHigh * 0.14;
          normalStrength = 4.6;
          break;
        }
        case 'masonry': {
          const rows = 4;
          const cols = 2;
          const ry = v * rows;
          const rowIdx = Math.floor(ry);
          const fy = ry - rowIdx;
          const rx = (u + (rowIdx % 2 === 1 ? 0.5 / cols : 0)) * cols;
          const colIdx = Math.floor(rx);
          const fx = rx - colIdx;
          const mortarV = Math.min(fy, 1 - fy) < 0.085;
          const mortarH = Math.min(fx, 1 - fx) < 0.045;
          const isMortar = mortarV || mortarH;
          const brickNoise = hash2Periodic(colIdx, rowIdx, 8, seed + 12);
          mixAccent = isMortar ? 0.9 : clamp01(fbmHigh * 0.38);
          height = isMortar ? 0.16 : clamp01(0.72 + fbmHigh * 0.22 + (micro - 0.5) * 0.1);
          rough = isMortar ? 0.95 : clamp01(baseRoughness + (brickNoise - 0.5) * 0.14);
          shade = isMortar ? 0.52 : 0.8 + (brickNoise - 0.5) * 0.22 + fbmHigh * 0.14;
          normalStrength = 4.2;
          break;
        }
        case 'timber': {
          const planks = 4;
          const py = v * planks;
          const pIdx = Math.floor(py);
          const fy = py - pIdx;
          const seam = fy < 0.045 || fy > 0.955;
          const grain = periodicFbm(u * 0.65, v * 5.0 + pIdx * 0.31, 8, 3, seed + 55);
          const plankTint = (hash2Periodic(pIdx, 0, 8, seed + 9) - 0.5) * 0.18;
          const ring = 0.5 + 0.5 * Math.sin((v * 20 + grain * 4.5) * Math.PI);
          mixAccent = seam ? 0.92 : clamp01(ring * 0.54);
          height = seam ? 0.14 : 0.62 + ring * 0.24 + grain * 0.14;
          rough = seam ? 0.94 : clamp01(baseRoughness + (1 - ring) * 0.14);
          shade = seam ? 0.48 : 0.84 + plankTint + grain * 0.18;
          normalStrength = 3.5;
          break;
        }
        case 'sand':
        case 'sandstone': {
          const ripple = 0.5 + 0.5 * Math.sin((u * 4 + v * 2 + fbmLow * 1.4) * Math.PI * 2);
          const strata = pattern === 'sandstone' ? 0.5 + 0.5 * Math.sin(v * Math.PI * 8 + fbmLow * 2) : ripple;
          mixAccent = clamp01(strata * 0.45 + micro * 0.25);
          height = strata * 0.45 + fbmHigh * 0.35 + micro * 0.2;
          rough = clamp01(0.88 + micro * 0.08);
          shade = 0.88 + strata * 0.16;
          normalStrength = pattern === 'sandstone' ? 2.8 : 2.1;
          break;
        }
        case 'roof': {
          const rows = 5;
          const cols = 4;
          const ry = v * rows;
          const rIdx = Math.floor(ry);
          const fy = ry - rIdx;
          const rx = (u + (rIdx % 2) * 0.125) * cols;
          const fx = rx - Math.floor(rx);
          const overlap = fy < 0.14;
          const groove = fx < 0.06;
          mixAccent = overlap || groove ? 0.78 : clamp01(fbmHigh * 0.3);
          height = (1 - fy) * 0.6 + (groove ? -0.25 : 0.2) + fbmHigh * 0.15;
          rough = clamp01(baseRoughness + (overlap ? 0.15 : 0));
          shade = overlap ? 0.64 : groove ? 0.72 : 0.88 + (1 - fy) * 0.15;
          normalStrength = 3.8;
          break;
        }
        case 'ore': {
          const vor = periodicVoronoi(u, v, 5, seed + 144);
          const vein = clamp01((0.36 - vor.f1) * 4.5) * (fbmHigh > 0.38 ? 1 : 0.2);
          mixAccent = vein;
          height = fbmLow * 0.45 + fbmHigh * 0.3 + vein * 0.38;
          rough = vein > 0.35 ? clamp01(baseRoughness * 0.45) : clamp01(0.84 + fbmHigh * 0.12);
          shade = vein > 0.35 ? 1.08 : 0.78 + fbmHigh * 0.22;
          normalStrength = 3.8;
          break;
        }
        case 'crystal': {
          const vor = periodicVoronoi(u, v, 6, seed + 201);
          const facet = clamp01(vor.edge * 1.15);
          mixAccent = clamp01(1 - facet * 0.85);
          height = vor.edge * 0.75 + vor.cellId * 0.25;
          rough = clamp01(0.14 + (1 - facet) * 0.2);
          shade = 0.84 + vor.cellId * 0.28 + (1 - facet) * 0.22;
          normalStrength = 4.4;
          break;
        }
        case 'snow': {
          const drift = 0.5 + 0.5 * Math.sin((u * 2 + fbmLow * 1.8) * Math.PI * 2);
          mixAccent = clamp01(fbmLow * 0.5 + drift * 0.25);
          height = drift * 0.4 + fbmHigh * 0.35 + micro * 0.15;
          rough = clamp01(0.65 + micro * 0.25);
          shade = 0.92 + drift * 0.08;
          normalStrength = 1.8;
          break;
        }
        case 'foliage': {
          const cluster = periodicVoronoi(u, v, 9, seed + 88);
          const leaf = clamp01(1 - cluster.f1 * 1.35);
          mixAccent = clamp01(1 - leaf * 0.8 + fbmHigh * 0.25);
          height = leaf * 0.65 + fbmHigh * 0.35;
          rough = clamp01(0.76 + (1 - leaf) * 0.18);
          shade = 0.74 + leaf * 0.38;
          normalStrength = 3.4;
          break;
        }
        case 'bamboo': {
          const seg = (u * 3) % 1;
          const node = Math.abs(v - 0.25) < 0.04 || Math.abs(v - 0.75) < 0.04;
          const stalkEdge = seg < 0.1 || seg > 0.9;
          mixAccent = node || stalkEdge ? 0.75 : clamp01(fbmHigh * 0.25);
          height = node ? 0.95 : Math.sin(seg * Math.PI) * 0.75;
          rough = clamp01(0.48 + fbmHigh * 0.2);
          shade = node ? 0.75 : 0.82 + Math.sin(seg * Math.PI) * 0.28;
          normalStrength = 3.5;
          break;
        }
        case 'bark': {
          const ridge = periodicFbm(u * 6.5, v * 0.75, 8, 3, seed + 131);
          const furrow = Math.pow(Math.sin(u * Math.PI * 14 + ridge * 4.2) * 0.5 + 0.5, 1.8);
          mixAccent = clamp01(1 - furrow * 0.85);
          height = furrow * 0.75 + fbmHigh * 0.25;
          rough = clamp01(0.84 + (1 - furrow) * 0.12);
          shade = 0.72 + furrow * 0.36;
          normalStrength = 4.2;
          break;
        }
        case 'ordnance': {
          const border = u < 0.08 || u > 0.92 || v < 0.08 || v > 0.92;
          const strap = Math.abs(v - 0.26) < 0.06 || Math.abs(v - 0.74) < 0.06;
          const diag = Math.abs(((u + v) * 6) % 1 - 0.5) < 0.24 && Math.abs(v - 0.5) < 0.13;
          mixAccent = strap ? 0.9 : diag ? 0.75 : border ? 0.45 : clamp01(fbmHigh * 0.22);
          height = strap ? 0.88 : border ? 0.72 : 0.48 + fbmHigh * 0.14;
          rough = strap ? 0.42 : 0.68 + fbmHigh * 0.15;
          shade = strap ? 0.75 : border ? 0.78 : 0.92;
          normalStrength = 3.4;
          break;
        }
        case 'glass': {
          const frame = u < 0.09 || u > 0.91 || v < 0.09 || v > 0.91;
          const mullion = Math.abs(u - 0.5) < 0.04 || Math.abs(v - 0.5) < 0.04;
          const metal = frame || mullion;
          mixAccent = metal ? 0.92 : clamp01(fbmHigh * 0.25);
          height = metal ? 0.88 : 0.35 + fbmLow * 0.15;
          rough = metal ? 0.36 : 0.14 + fbmHigh * 0.08;
          shade = metal ? 0.65 : 1.02;
          normalStrength = 3.2;
          break;
        }
        case 'fabric': {
          const warp = Math.sin(u * size * 0.78) * 0.5 + 0.5;
          const weft = Math.sin(v * size * 0.78) * 0.5 + 0.5;
          const weave = (warp + weft) * 0.5;
          mixAccent = clamp01(weave * 0.32 + fbmLow * 0.3);
          height = weave * 0.45 + fbmLow * 0.45;
          rough = clamp01(0.84 + (1 - weave) * 0.1);
          shade = 0.88 + weave * 0.14;
          normalStrength = 2.0;
          break;
        }
        case 'gunmetal': {
          const brush = periodicFbm(u * 0.25, v * 8, 8, 3, seed + 61);
          mixAccent = clamp01(brush * 0.45);
          height = brush * 0.45 + micro * 0.15;
          rough = clamp01(baseRoughness + (brush - 0.5) * 0.18);
          shade = 0.86 + brush * 0.22;
          normalStrength = 1.6;
          break;
        }
        case 'water': {
          const w1 = Math.sin((u * 3 + v * 2) * Math.PI * 2 + fbmLow * 3.1);
          const w2 = Math.cos((u * 2 - v * 4) * Math.PI * 2 + fbmHigh * 2.4);
          const wave = 0.5 + 0.25 * w1 + 0.25 * w2;
          mixAccent = clamp01(wave * 0.35);
          height = wave * 0.75 + fbmHigh * 0.25;
          rough = 0.08;
          shade = 0.9 + wave * 0.16;
          normalStrength = 2.8;
          break;
        }
      }

      heightField[idx] = clamp01(height);

      const r = clamp01((lerp(br, ar, mixAccent) * shade) / 255) * 255;
      const g = clamp01((lerp(bg, ag, mixAccent) * shade) / 255) * 255;
      const b = clamp01((lerp(bb, ab, mixAccent) * shade) / 255) * 255;
      albedoData[p] = r;
      albedoData[p + 1] = g;
      albedoData[p + 2] = b;
      albedoData[p + 3] = 255;

      const rv = Math.round(clamp01(rough) * 255);
      roughData[p] = rv;
      roughData[p + 1] = rv;
      roughData[p + 2] = rv;
      roughData[p + 3] = 255;
    }
  }

  // Compute seamless tangent-space Sobel normal map from heightField
  const normalData = new Uint8Array(size * size * 4);
  const sampleH = (sx: number, sy: number) => {
    const wx = ((sx % size) + size) % size;
    const wy = ((sy % size) + size) % size;
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * normalStrength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * normalStrength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, nz);

      const p = (y * size + x) * 4;
      normalData[p] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      normalData[p + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      normalData[p + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      normalData[p + 3] = 255;
    }
  }

  const map = configureTexture(new THREE.DataTexture(albedoData, size, size), true, maxAnisotropy);
  const normalMap = configureTexture(new THREE.DataTexture(normalData, size, size), false, maxAnisotropy);
  const roughnessMap = configureTexture(new THREE.DataTexture(roughData, size, size), false, maxAnisotropy);

  return { map, normalMap, roughnessMap };
}
