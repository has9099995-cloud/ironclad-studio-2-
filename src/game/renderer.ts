import {
  TILE_SIZE,
  TileType,
  type Enemy,
  type FloatingToast,
  type Particle,
  type Pickup,
  type PlayerCosmetics,
  type Projectile,
  type WorldProp,
} from './types';
import type { WorldData } from './world';

export interface RenderState {
  world: WorldData;
  tileDamage: Map<number, number>;
  primedTnt: Map<number, number>;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  timeOfDay: number; // 0..1 (0.25 = noon, 0.75 = midnight)
  elapsed: number;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    walkPhase: number;
    scaleX: number;
    scaleY: number;
    swingTimer: number;
    swingMax: number;
    swingTool: 'pickaxe' | 'sword';
    hitFlash: number;
    invulnTimer: number;
    cosmetics: PlayerCosmetics;
    trailHistory: { x: number; y: number }[];
  };
  enemies: Enemy[];
  projectiles: Projectile[];
  pickups: Pickup[];
  particles: Particle[];
  toasts: FloatingToast[];
  hoverTile: { tx: number; ty: number; valid: boolean } | null;
  auroraTimer: number;
  konamiUnlocked: boolean;
  owlVisible: boolean;
  bunkerRevealed: boolean;
  vaultRevealed: boolean;
  isTitleMode: boolean;
}

const TILE_COLORS: Partial<Record<TileType, { fill: string; shade: string; top?: string }>> = {
  [TileType.Grass]: { fill: '#5d4029', shade: '#442e1d', top: '#4f9d4a' },
  [TileType.Dirt]: { fill: '#6c4b32', shade: '#513724' },
  [TileType.Stone]: { fill: '#657078', shade: '#4c555c' },
  [TileType.Wood]: { fill: '#7c5334', shade: '#5a3a22' },
  [TileType.Leaves]: { fill: '#3a7a42', shade: '#2a5a30' },
  [TileType.Sand]: { fill: '#dfc07a', shade: '#c2a25c' },
  [TileType.Sandstone]: { fill: '#c79758', shade: '#9f753e' },
  [TileType.CoalOre]: { fill: '#576067', shade: '#222629' },
  [TileType.GoldOre]: { fill: '#616a70', shade: '#e9b938' },
  [TileType.Crystal]: { fill: '#545f69', shade: '#4dd6d0' },
  [TileType.Obsidian]: { fill: '#252130', shade: '#17141f' },
  [TileType.Cloud]: { fill: '#eef4fa', shade: '#cedbe8' },
  [TileType.Brick]: { fill: '#8f5243', shade: '#6b3b30' },
  [TileType.BouncePad]: { fill: '#4e3524', shade: '#3ad37a' },
  [TileType.ShroomCap]: { fill: '#8a4bc4', shade: '#643299' },
  [TileType.TNT]: { fill: '#c94038', shade: '#f0e7d8' },
  [TileType.SecretBrick]: { fill: '#2f4542', shade: '#44b89f' },
};

function lerpColor(a: [number, number, number], b: [number, number, number], t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * c);
  const g = Math.round(a[1] + (b[1] - a[1]) * c);
  const bl = Math.round(a[2] + (b[2] - a[2]) * c);
  return `rgb(${r},${g},${bl})`;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState,
): void {
  const { world, timeOfDay, elapsed } = state;
  const cx = state.camX + state.shakeX;
  const cy = state.camY + state.shakeY;

  // 1. Sky gradient driven by timeOfDay (0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight)
  const dayFactor = Math.max(0, Math.sin(timeOfDay * Math.PI * 2)); // 1 at noon-ish, 0 at night
  const duskFactor = Math.max(0, Math.sin((timeOfDay - 0.05) * Math.PI * 4) * (1 - Math.abs(dayFactor - 0.35)));

  const skyTop =
    dayFactor > 0.3
      ? lerpColor([42, 74, 92], [86, 158, 194], (dayFactor - 0.3) / 0.7)
      : lerpColor([16, 22, 34], [42, 74, 92], dayFactor / 0.3);
  const skyBot =
    dayFactor > 0.25
      ? lerpColor([196, 134, 94], [188, 224, 232], (dayFactor - 0.25) / 0.75)
      : lerpColor([28, 38, 56], [196, 134, 94], Math.max(0, dayFactor / 0.25 + duskFactor * 0.4));

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Stars at night
  const nightAlpha = Math.max(0, 1 - dayFactor * 2.2);
  if (nightAlpha > 0.02) {
    ctx.fillStyle = `rgba(246, 240, 218, ${nightAlpha.toFixed(2)})`;
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 197 + 43) % width);
      const sy = ((i * 113 + 29) % Math.max(120, height * 0.55));
      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 2.2 + i);
      ctx.globalAlpha = nightAlpha * twinkle;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 2.5 : 1.5, i % 3 === 0 ? 2.5 : 1.5);
    }
    ctx.globalAlpha = 1;
  }

  // Konami Rainbow Aurora Ribbon
  if (state.konamiUnlocked || state.auroraTimer > 0) {
    const auroraAlpha = state.auroraTimer > 0 ? 0.55 : 0.24;
    const bands = ['#ef5b5b', '#f5b041', '#52be80', '#48c9b0', '#5d9cec'];
    bands.forEach((col, bi) => {
      ctx.beginPath();
      ctx.strokeStyle = col;
      ctx.globalAlpha = auroraAlpha;
      ctx.lineWidth = 14;
      for (let x = 0; x <= width; x += 36) {
        const y = 78 + bi * 11 + Math.sin(x * 0.008 + elapsed * 1.6 + bi * 0.5) * 22;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  // Sun & Moon Arc
  const sunAngle = timeOfDay * Math.PI * 2 - Math.PI * 0.1;
  const sunX = width * 0.5 + Math.cos(sunAngle) * (width * 0.36);
  const sunY = height * 0.55 - Math.sin(sunAngle) * (height * 0.42);
  if (sunY < height * 0.72) {
    ctx.fillStyle = 'rgba(255, 224, 130, 0.22)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 19, 0, Math.PI * 2);
    ctx.fill();
  }
  const moonX = width * 0.5 - Math.cos(sunAngle) * (width * 0.36);
  const moonY = height * 0.55 + Math.sin(sunAngle) * (height * 0.42);
  if (moonY < height * 0.72) {
    ctx.fillStyle = '#e7edf5';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skyTop;
    ctx.beginPath();
    ctx.arc(moonX + 6, moonY - 4, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Parallax Clouds & Mountain Silhouettes
  ctx.fillStyle = `rgba(255, 250, 240, ${(0.18 + dayFactor * 0.35).toFixed(2)})`;
  for (let i = 0; i < 8; i++) {
    const cloudW = 90 + (i % 3) * 35;
    const rawX = ((i * 290 + elapsed * (8 + (i % 3) * 3) - cx * 0.12) % (width + 260)) - 130;
    const cloudY = (state.isTitleMode ? 28 : 48) + (i % 4) * 28;
    if (state.isTitleMode && rawX < 460 && cloudY < 160) continue;
    ctx.fillRect(rawX, cloudY, cloudW, 16);
    ctx.fillRect(rawX + 16, cloudY - 10, cloudW * 0.58, 12);
  }

  // Far mountain ridge
  ctx.fillStyle = dayFactor > 0.3 ? 'rgba(48, 72, 74, 0.45)' : 'rgba(20, 29, 36, 0.65)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let sx = 0; sx <= width + 40; sx += 40) {
    const worldSample = sx + cx * 0.18;
    const ridgeY =
      height * 0.62 -
      Math.sin(worldSample * 0.004) * 58 -
      Math.cos(worldSample * 0.011) * 28;
    ctx.lineTo(sx, ridgeY);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Mid hill ridge
  ctx.fillStyle = dayFactor > 0.3 ? 'rgba(38, 63, 52, 0.55)' : 'rgba(17, 26, 24, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let sx = 0; sx <= width + 32; sx += 32) {
    const worldSample = sx + cx * 0.34;
    const hillY =
      height * 0.74 -
      Math.sin(worldSample * 0.007 + 1.4) * 38 -
      Math.cos(worldSample * 0.017) * 18;
    ctx.lineTo(sx, hillY);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // 3. World Tiles (Visible Window Only)
  ctx.save();
  ctx.translate(-Math.round(cx), -Math.round(cy));

  const startTx = Math.max(0, Math.floor(cx / TILE_SIZE) - 1);
  const endTx = Math.min(world.width - 1, Math.ceil((cx + width) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor(cy / TILE_SIZE) - 1);
  const endTy = Math.min(world.height - 1, Math.ceil((cy + height) / TILE_SIZE) + 1);

  const torchLights: { x: number; y: number; r: number }[] = [];

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const idx = ty * world.width + tx;
      const tile = world.tiles[idx] as TileType;
      if (tile === TileType.Air) continue;

      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;

      if (tile === TileType.Water) {
        ctx.fillStyle = 'rgba(56, 152, 198, 0.72)';
        ctx.fillRect(px, py + 3, TILE_SIZE, TILE_SIZE - 3);
        ctx.fillStyle = 'rgba(182, 234, 255, 0.45)';
        const wave = Math.sin(elapsed * 3 + tx * 0.8) * 2;
        ctx.fillRect(px, py + 3 + wave * 0.4, TILE_SIZE, 4);
        continue;
      }

      if (tile === TileType.Torch) {
        torchLights.push({ x: px + TILE_SIZE * 0.5, y: py + 10, r: 120 });
        ctx.fillStyle = '#5c3c24';
        ctx.fillRect(px + 12, py + 11, 4, 17);
        const flicker = Math.sin(elapsed * 14 + tx * 3) * 1.5;
        ctx.fillStyle = '#ff9838';
        ctx.beginPath();
        ctx.arc(px + 14, py + 9 + flicker * 0.3, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(px + 14, py + 9 + flicker * 0.2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const palette = TILE_COLORS[tile];
      if (!palette) continue;

      // Base block
      ctx.fillStyle = palette.fill;
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

      // Subtle bevel shade bottom/right
      ctx.fillStyle = palette.shade;
      ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
      ctx.fillRect(px + TILE_SIZE - 3, py, 3, TILE_SIZE);

      // Special tile details
      if (tile === TileType.Grass && palette.top) {
        ctx.fillStyle = palette.top;
        ctx.fillRect(px, py, TILE_SIZE, 7);
        ctx.fillStyle = '#6ec15c';
        ctx.fillRect(px + 3, py - 2, 3, 3);
        ctx.fillRect(px + 15, py - 3, 3, 4);
      } else if (tile === TileType.GoldOre) {
        ctx.fillStyle = '#ffd147';
        ctx.fillRect(px + 6, py + 6, 6, 5);
        ctx.fillRect(px + 16, py + 14, 7, 6);
      } else if (tile === TileType.CoalOre) {
        ctx.fillStyle = '#1d2024';
        ctx.fillRect(px + 5, py + 7, 6, 6);
        ctx.fillRect(px + 15, py + 15, 7, 6);
      } else if (tile === TileType.Crystal) {
        torchLights.push({ x: px + 14, y: py + 14, r: 72 });
        ctx.fillStyle = '#6ef2e6';
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 3);
        ctx.lineTo(px + 22, py + 15);
        ctx.lineTo(px + 14, py + 24);
        ctx.lineTo(px + 6, py + 15);
        ctx.closePath();
        ctx.fill();
      } else if (tile === TileType.BouncePad) {
        ctx.fillStyle = '#38d97c';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, 7);
        ctx.fillStyle = '#b4ffd0';
        ctx.fillRect(px + 6, py + 3, TILE_SIZE - 12, 2);
      } else if (tile === TileType.TNT) {
        const primed = state.primedTnt.get(idx);
        const blink = primed !== undefined && Math.floor(elapsed * 12) % 2 === 0;
        ctx.fillStyle = blink ? '#ffffff' : '#f4ead7';
        ctx.fillRect(px + 2, py + 9, TILE_SIZE - 4, 10);
        ctx.fillStyle = '#221c18';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('TNT', px + 5, py + 17);
      } else if (tile === TileType.SecretBrick) {
        ctx.strokeStyle = '#5ad4b4';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      }

      // Mining crack overlay
      const dmg = state.tileDamage.get(idx);
      if (dmg && dmg > 0) {
        ctx.strokeStyle = 'rgba(12, 16, 15, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 5);
        ctx.lineTo(px + 14, py + 14);
        ctx.lineTo(px + 10, py + 23);
        if (dmg > 1) {
          ctx.moveTo(px + 22, py + 7);
          ctx.lineTo(px + 14, py + 14);
        }
        ctx.stroke();
      }
    }
  }

  // 4. World Props & Easter Egg Landmarks
  for (const prop of world.props) {
    if (prop.kind === 'gnome' && !state.bunkerRevealed) continue;
    if (prop.kind === 'dev_terminal' && !state.vaultRevealed) continue;
    const px = prop.tileX * TILE_SIZE;
    const py = prop.tileY * TILE_SIZE;

    if (prop.kind === 'campfire') {
      torchLights.push({ x: px + 14, y: py + 14, r: 145 });
      ctx.fillStyle = '#593722';
      ctx.fillRect(px + 4, py + 20, 20, 6);
      const flick = Math.sin(elapsed * 12) * 2;
      ctx.fillStyle = '#ff7b29';
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 21);
      ctx.lineTo(px + 14 + flick * 0.4, py + 4);
      ctx.lineTo(px + 22, py + 21);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(px + 10, py + 21);
      ctx.lineTo(px + 14, py + 11 + flick * 0.3);
      ctx.lineTo(px + 18, py + 21);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'cat') {
      // Bramble the Camp Cat
      const tailWag = Math.sin(elapsed * 3) * 4;
      ctx.fillStyle = '#d98a45';
      ctx.beginPath();
      ctx.roundRect(px + 5, py + 14, 18, 12, 5);
      ctx.fill();
      // Ears
      ctx.beginPath();
      ctx.moveTo(px + 7, py + 14);
      ctx.lineTo(px + 10, py + 8);
      ctx.lineTo(px + 13, py + 14);
      ctx.moveTo(px + 15, py + 14);
      ctx.lineTo(px + 18, py + 8);
      ctx.lineTo(px + 21, py + 14);
      ctx.fill();
      // Tail
      ctx.strokeStyle = '#c47431';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px + 22, py + 22);
      ctx.quadraticCurveTo(px + 29, py + 16 + tailWag, px + 26, py + 10);
      ctx.stroke();
      // Eyes (blink periodically)
      const blinking = Math.sin(elapsed * 1.4) > 0.94;
      ctx.fillStyle = '#1b1d1b';
      if (blinking) {
        ctx.fillRect(px + 10, py + 17, 3, 1);
        ctx.fillRect(px + 16, py + 17, 3, 1);
      } else {
        ctx.fillRect(px + 10, py + 16, 2, 3);
        ctx.fillRect(px + 16, py + 16, 2, 3);
      }
    } else if (prop.kind === 'signpost') {
      ctx.fillStyle = '#6b472b';
      ctx.fillRect(px + 12, py + 12, 4, 16);
      ctx.fillStyle = '#9c6e46';
      ctx.fillRect(px + 2, py + 3, 24, 13);
      ctx.strokeStyle = '#4e331e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2, py + 3, 24, 13);
      ctx.fillStyle = '#332012';
      ctx.fillRect(px + 6, py + 7, 16, 2);
      ctx.fillRect(px + 8, py + 11, 12, 2);
    } else if (prop.kind === 'gnome') {
      // Barnaby the Gnome
      ctx.fillStyle = '#355c8c';
      ctx.fillRect(px + 8, py + 16, 12, 12);
      ctx.fillStyle = '#f2ede4'; // Beard
      ctx.beginPath();
      ctx.arc(px + 14, py + 16, 6, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#d64545'; // Pointy cap
      ctx.beginPath();
      ctx.moveTo(px + 7, py + 12);
      ctx.lineTo(px + 14, py + 1);
      ctx.lineTo(px + 21, py + 12);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'rubber_duck') {
      const bob = Math.sin(elapsed * 3.2) * 2.5;
      ctx.fillStyle = '#f5cb2f';
      ctx.beginPath();
      ctx.ellipse(px + 14, py + 21 + bob, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 19, py + 14 + bob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eb7b2d'; // Beak
      ctx.fillRect(px + 23, py + 13 + bob, 5, 3);
      ctx.fillStyle = '#1b1d1b';
      ctx.fillRect(px + 20, py + 12 + bob, 2, 2);
    } else if (prop.kind === 'sky_cake') {
      torchLights.push({ x: px + 14, y: py + 10, r: 95 });
      ctx.fillStyle = '#d9b589'; // Pedestal & sponge
      ctx.fillRect(px + 4, py + 16, 20, 12);
      ctx.fillStyle = '#f7e9eb'; // Frosting
      ctx.fillRect(px + 3, py + 12, 22, 6);
      ctx.fillStyle = '#e04f6b'; // Berry & candle
      ctx.fillRect(px + 13, py + 5, 3, 7);
      ctx.fillStyle = '#ffd24c';
      ctx.beginPath();
      ctx.arc(px + 14.5, py + 3 + Math.sin(elapsed * 11), 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'wishing_well') {
      ctx.fillStyle = '#a38968';
      ctx.fillRect(px + 2, py + 15, 24, 13);
      ctx.fillStyle = '#6e5237';
      ctx.fillRect(px + 4, py + 2, 3, 14);
      ctx.fillRect(px + 21, py + 2, 3, 14);
      ctx.fillStyle = '#994c3b';
      ctx.beginPath();
      ctx.moveTo(px - 2, py + 5);
      ctx.lineTo(px + 14, py - 7);
      ctx.lineTo(px + 30, py + 5);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'dev_terminal') {
      torchLights.push({ x: px + 14, y: py + 12, r: 110 });
      ctx.fillStyle = '#33403d';
      ctx.fillRect(px + 3, py + 6, 22, 16);
      ctx.fillStyle = '#5cf2b4';
      ctx.fillRect(px + 6, py + 9, 16, 10);
      ctx.fillStyle = '#182420';
      ctx.fillRect(px + 8, py + 12, 8, 2);
      // Espresso mug beside it
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(px + 26, py + 20, 7, 8);
    } else if (prop.kind === 'moon_shrine') {
      torchLights.push({ x: px + 14, y: py + 10, r: state.owlVisible ? 115 : 55 });
      ctx.fillStyle = '#6f7c85';
      ctx.fillRect(px + 6, py + 13, 16, 15);
      ctx.fillStyle = '#c8d6e3';
      ctx.beginPath();
      ctx.arc(px + 14, py + 8, 6, 0, Math.PI * 2);
      ctx.fill();
      if (state.owlVisible) {
        // Silver owl perched!
        ctx.fillStyle = '#e6eef7';
        ctx.beginPath();
        ctx.ellipse(px + 14, py - 2, 6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(px + 11, py - 5, 2, 2);
        ctx.fillRect(px + 15, py - 5, 2, 2);
      }
    }
  }

  // Mask unrevealed secret rooms so underground surprises aren't spoiled through solid rock
  if (!state.bunkerRevealed) {
    ctx.fillStyle = '#535d64';
    ctx.fillRect(139 * TILE_SIZE, 47 * TILE_SIZE, 7 * TILE_SIZE, 4 * TILE_SIZE);
  }
  if (!state.vaultRevealed) {
    ctx.fillStyle = '#252130';
    ctx.fillRect(171 * TILE_SIZE, 72 * TILE_SIZE, 11 * TILE_SIZE, 7 * TILE_SIZE);
  }

  // 5. Pickups
  for (const item of state.pickups) {
    const bobY = Math.sin(elapsed * 4 + item.bobPhase) * 3;
    ctx.fillStyle = 'rgba(15, 22, 19, 0.35)';
    ctx.beginPath();
    ctx.ellipse(item.x, item.y + 8, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      item.itemId === 'gold' || item.itemId === 'ancient_coin'
        ? '#f5c542'
        : item.itemId === 'crystal'
          ? '#64efe2'
          : item.itemId === 'wood'
            ? '#9a6842'
            : item.itemId === 'coal'
              ? '#2a2e33'
              : '#8d99a1';
    ctx.fillRect(item.x - 5, item.y - 5 + bobY, 10, 10);
    ctx.strokeStyle = '#181e1b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(item.x - 5, item.y - 5 + bobY, 10, 10);
  }

  // 6. Enemies (3 Distinct Silhouettes + Windup Telegraphs)
  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x + e.w * 0.5, e.y + e.h);
    if (e.state === 'ko') {
      ctx.globalAlpha = Math.max(0, e.koTimer / 0.35);
      ctx.rotate(e.facing * 0.7);
    }

    const flash = e.hitFlash > 0;
    if (e.kind === 'slime') {
      const squash = e.state === 'windup' ? 1.25 : 1;
      const stretch = e.state === 'windup' ? 0.72 : 1;
      ctx.scale(squash, stretch);
      ctx.fillStyle = flash ? '#ffffff' : '#52b862';
      ctx.beginPath();
      ctx.arc(0, -e.h * 0.45, e.w * 0.55, Math.PI, 0);
      ctx.lineTo(e.w * 0.55, 0);
      ctx.lineTo(-e.w * 0.55, 0);
      ctx.closePath();
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#162419';
      ctx.fillRect(e.facing * 4 - 5, -e.h * 0.5, 3, 3);
      ctx.fillRect(e.facing * 4 + 2, -e.h * 0.5, 3, 3);
    } else if (e.kind === 'wisp') {
      const hover = Math.sin(elapsed * 5 + e.id) * 4;
      ctx.translate(0, -e.h * 0.5 + hover);
      if (e.state === 'windup') {
        ctx.strokeStyle = '#e485ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 16 + Math.sin(elapsed * 24) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = flash ? '#ffffff' : '#9c59d1';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8d7ff';
      ctx.beginPath();
      ctx.arc(e.facing * 3, -1, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'beetle') {
      if (e.state === 'windup') {
        ctx.fillStyle = '#ffb838';
        ctx.beginPath();
        ctx.arc(0, -e.h - 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = flash ? '#ffffff' : e.state === 'windup' ? '#d98c36' : '#3a344c';
      ctx.beginPath();
      ctx.roundRect(-e.w * 0.5, -e.h, e.w, e.h - 2, 6);
      ctx.fill();
      // Horn
      ctx.fillStyle = '#e0b353';
      ctx.fillRect(e.facing > 0 ? e.w * 0.35 : -e.w * 0.65, -e.h * 0.55, 8, 4);
      ctx.fillStyle = '#ff5757';
      ctx.fillRect(e.facing * 4 - 1, -e.h * 0.7, 3, 3);
    }

    ctx.restore();
  }

  // 7. Player Adventurer + Cosmetics + Rainbow Trail
  const p = state.player;
  if (p.cosmetics.rainbowTrail && p.trailHistory.length > 1) {
    const colors = ['#f15b5b', '#f5a623', '#60c66c', '#45b7d1', '#9b6ee6'];
    for (let i = 0; i < p.trailHistory.length; i++) {
      const pt = p.trailHistory[i];
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = ((i + 1) / p.trailHistory.length) * 0.55;
      ctx.fillRect(pt.x - 4, pt.y - 4, 8, 8);
    }
    ctx.globalAlpha = 1;
  }

  if (p.invulnTimer <= 0 || Math.floor(elapsed * 18) % 2 === 0) {
    ctx.save();
    ctx.translate(p.x + p.w * 0.5, p.y + p.h);
    ctx.scale(p.scaleX * p.facing, p.scaleY);

    const flash = p.hitFlash > 0;
    const stride = Math.sin(p.walkPhase * 0.16) * (Math.abs(p.vx) > 20 ? 4 : 0);

    // Legs
    ctx.fillStyle = flash ? '#ffffff' : '#323c42';
    ctx.fillRect(-6, -12 + stride * 0.5, 5, 12 - stride * 0.5);
    ctx.fillRect(1, -12 - stride * 0.5, 5, 12 + stride * 0.5);

    // Tunic Body
    ctx.fillStyle = flash ? '#ffffff' : '#3d7d63';
    ctx.fillRect(-8, -28, 16, 17);

    // Scarf
    ctx.fillStyle = flash ? '#ffffff' : '#d95b43';
    ctx.fillRect(-8, -28, 16, 4);
    ctx.fillRect(-11, -26, 4, 9);

    // Head
    ctx.fillStyle = flash ? '#ffffff' : '#f2c9a5';
    ctx.beginPath();
    ctx.roundRect(-7, -40, 14, 13, 3);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#1b1d1b';
    ctx.fillRect(2, -36, 2.5, 3);

    // Hat / Cosmetic
    if (p.cosmetics.duckHat) {
      ctx.fillStyle = '#f5cb2f';
      ctx.fillRect(-8, -45, 16, 6);
      ctx.fillStyle = '#eb7b2d';
      ctx.fillRect(6, -42, 5, 3);
    } else if (p.cosmetics.gnomeCap) {
      ctx.fillStyle = '#d64545';
      ctx.beginPath();
      ctx.moveTo(-8, -38);
      ctx.lineTo(0, -52);
      ctx.lineTo(8, -38);
      ctx.closePath();
      ctx.fill();
    } else {
      // Adventurer Hood/Hair
      ctx.fillStyle = '#4e3424';
      ctx.fillRect(-8, -42, 16, 5);
    }

    // Active Tool Swing Arc
    if (p.swingTimer > 0) {
      const progress = 1 - p.swingTimer / p.swingMax;
      const angle = -1.2 + progress * 2.1;
      ctx.save();
      ctx.translate(4, -22);
      ctx.rotate(angle);
      if (p.swingTool === 'pickaxe') {
        ctx.fillStyle = '#7c5334';
        ctx.fillRect(0, -2, 16, 3);
        ctx.fillStyle = '#c4cfd6';
        ctx.fillRect(12, -8, 4, 15);
      } else {
        ctx.fillStyle = '#7c5334';
        ctx.fillRect(0, -2, 6, 3);
        ctx.fillStyle = '#dde6ed';
        ctx.fillRect(6, -3, 17, 5);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // 8. Projectiles
  for (const proj of state.projectiles) {
    if (!proj.active) continue;
    ctx.fillStyle = proj.color;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Tile Hover Reticle (Only in Playing Mode)
  if (!state.isTitleMode && state.hoverTile) {
    const hx = state.hoverTile.tx * TILE_SIZE;
    const hy = state.hoverTile.ty * TILE_SIZE;
    ctx.strokeStyle = state.hoverTile.valid ? 'rgba(246, 232, 168, 0.85)' : 'rgba(224, 92, 92, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(hx + 1, hy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }

  // 10. Pooled Particles
  for (const pt of state.particles) {
    if (!pt.active) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // 11. Subtle Subterranean / Night Lighting Cutouts (Torchlight Warmth)
  const playerTileY = Math.floor((p.y + p.h * 0.5) / TILE_SIZE);
  const depthDarkness = Math.max(0, Math.min(0.65, (playerTileY - 45) * 0.025));
  const nightShade = Math.max(depthDarkness, nightAlpha * 0.42);
  if (nightShade > 0.05) {
    // Draw warm radial light halos on additive pass
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const playerLanternR = state.owlVisible ? 150 : 105;
    const plGrad = ctx.createRadialGradient(
      p.x + p.w * 0.5,
      p.y + p.h * 0.4,
      10,
      p.x + p.w * 0.5,
      p.y + p.h * 0.4,
      playerLanternR,
    );
    plGrad.addColorStop(0, `rgba(255, 200, 120, ${(nightShade * 0.42).toFixed(2)})`);
    plGrad.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = plGrad;
    ctx.beginPath();
    ctx.arc(p.x + p.w * 0.5, p.y + p.h * 0.4, playerLanternR, 0, Math.PI * 2);
    ctx.fill();

    for (const tl of torchLights) {
      const g = ctx.createRadialGradient(tl.x, tl.y, 4, tl.x, tl.y, tl.r);
      g.addColorStop(0, 'rgba(255, 185, 95, 0.32)');
      g.addColorStop(1, 'rgba(255, 185, 95, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tl.x, tl.y, tl.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 12. Floating World Toasts
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  for (const toast of state.toasts) {
    if (!toast.active) continue;
    ctx.globalAlpha = Math.min(1, toast.life / (toast.maxLife * 0.35));
    ctx.fillStyle = 'rgba(14, 19, 17, 0.8)';
    ctx.fillText(toast.text, toast.x + 1, toast.y + 1);
    ctx.fillStyle = toast.color;
    ctx.fillText(toast.text, toast.x, toast.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  ctx.restore();
}
