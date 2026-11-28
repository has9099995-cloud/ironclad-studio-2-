import { soundEngine } from './audio';
import {
  canPlaceTileAt,
  computeFallDamage,
  getTileAt,
  isWithinReach,
  stepBodyPhysics,
} from './physics';
import {
  CRAFTING_RECIPES,
  HOTBAR_ORDER,
  ITEM_DEFINITIONS,
  applyCraftRecipe,
  buildHotbarSlots,
  createInitialInventory,
} from './recipes';
import { renderGame } from './renderer';
import {
  EASTER_EGGS,
  advanceKeyBuffer,
  getEggMeta,
  matchesKonamiSequence,
  matchesSecretWord,
} from './secrets';
import {
  TILE_SIZE,
  TileType,
  type EasterEggId,
  type Enemy,
  type EnemyKind,
  type FloatingToast,
  type GameScreenState,
  type HudSnapshot,
  type ItemId,
  type Particle,
  type Pickup,
  type PlayerCosmetics,
  type Projectile,
  type RunSummarySnapshot,
  type WorldProp,
} from './types';
import {
  generateWorld,
  getBiomeName,
  getTileDrop,
  getTileMaxHp,
  isMineableTile,
  isSolidTile,
  type WorldData,
} from './world';

const PARTICLE_POOL_SIZE = 220;
const PROJECTILE_POOL_SIZE = 32;
const TOAST_POOL_SIZE = 18;

export class SandboxGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private destroyed = false;
  private lastTimestamp = 0;

  private screenState: GameScreenState = 'title';
  private onStateChange: (screen: GameScreenState) => void;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRunEnd: (summary: RunSummarySnapshot) => void;

  private world: WorldData;
  private tileDamage = new Map<number, number>();
  private primedTnt = new Map<number, number>();

  private keysHeld = new Set<string>();
  private jumpBufferTimer = 0;
  private coyoteTimer = 0;
  private mouseDown = false;
  private rightMouseDown = false;
  private pointerClientX = 0;
  private pointerClientY = 0;
  private pointerInside = false;
  private actionCooldown = 0;
  private keyBuffer: string[] = [];

  private camX = 0;
  private camY = 0;
  private trauma = 0;
  private hitstop = 0;
  private timeOfDay = 0.16; // Golden morning
  private elapsed = 0;
  private runElapsed = 0;
  private hudSyncTimer = 0;
  private toastBanner: { title: string; subtitle: string } | null = null;
  private toastBannerTimer = 0;

  private player = {
    x: 0,
    y: 0,
    w: 20,
    h: 38,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    stepAudioDist: 0,
    scaleX: 1,
    scaleY: 1,
    hp: 100,
    maxHp: 100,
    invulnTimer: 0,
    hitFlash: 0,
    swingTimer: 0,
    swingMax: 0.22,
    swingTool: 'pickaxe' as 'pickaxe' | 'sword',
    cosmetics: {
      rainbowTrail: false,
      duckHat: false,
      gnomeCap: false,
      devEspresso: false,
      moonBoots: false,
    } as PlayerCosmetics,
    trailHistory: [] as { x: number; y: number }[],
    trailTimer: 0,
  };

  private selectedSlot = 0;
  private inventoryCounts: Record<ItemId, number> = createInitialInventory();
  private discoveredEggs = new Set<EasterEggId>();
  private blocksMined = 0;
  private enemiesDefeated = 0;
  private deepestRow = 42;
  private defeatBeatTimer = 0;
  private pendingDefeat = false;

  private enemies: Enemy[] = [];
  private nextEnemyId = 1;
  private enemySpawnTimer = 4;
  private pickups: Pickup[] = [];
  private nextPickupId = 1;
  private particles: Particle[] = [];
  private particleCursor = 0;
  private projectiles: Projectile[] = [];
  private toasts: FloatingToast[] = [];
  private toastCursor = 0;
  private auroraTimer = 0;
  private bunkerRevealed = false;
  private vaultRevealed = false;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onStateChange: (screen: GameScreenState) => void;
      onHudUpdate: (hud: HudSnapshot) => void;
      onRunEnd: (summary: RunSummarySnapshot) => void;
    },
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not obtain 2D canvas context');
    }
    this.ctx = ctx;
    this.onStateChange = callbacks.onStateChange;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onRunEnd = callbacks.onRunEnd;

    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      gravity: 300,
    }));
    this.projectiles = Array.from({ length: PROJECTILE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 5,
      damage: 12,
      life: 0,
      color: '#d470ff',
      fromPlayer: false,
    }));
    this.toasts = Array.from({ length: TOAST_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -24,
      text: '',
      color: '#ffe58f',
      life: 0,
      maxLife: 1.5,
    }));

    this.world = generateWorld(4207);
    this.resetRunState();
    this.bindEvents();
    this.handleResize();
    this.startLoop();
  }

  private resetRunState(): void {
    this.world = generateWorld(4207);
    this.tileDamage.clear();
    this.primedTnt.clear();
    this.inventoryCounts = createInitialInventory();
    this.selectedSlot = 0;
    this.discoveredEggs.clear();
    this.blocksMined = 0;
    this.enemiesDefeated = 0;
    this.deepestRow = 42;
    this.runElapsed = 0;
    this.timeOfDay = 0.16;
    this.trauma = 0;
    this.hitstop = 0;
    this.auroraTimer = 0;
    this.bunkerRevealed = false;
    this.vaultRevealed = false;
    this.toastBanner = null;
    this.toastBannerTimer = 0;
    this.pendingDefeat = false;
    this.defeatBeatTimer = 0;

    this.player.x = this.world.spawnX;
    this.player.y = this.world.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.onGround = false;
    this.player.facing = 1;
    this.player.hp = 100;
    this.player.maxHp = 100;
    this.player.invulnTimer = 0;
    this.player.hitFlash = 0;
    this.player.swingTimer = 0;
    this.player.cosmetics = {
      rainbowTrail: false,
      duckHat: false,
      gnomeCap: false,
      devEspresso: false,
      moonBoots: false,
    };
    this.player.trailHistory = [];

    this.enemies = [];
    this.pickups = [];
    for (const pt of this.particles) pt.active = false;
    for (const pr of this.projectiles) pr.active = false;
    for (const t of this.toasts) t.active = false;

    // Seed initial enemies away from spawn clearing
    this.spawnEnemy('slime', 92 * TILE_SIZE, 38 * TILE_SIZE);
    this.spawnEnemy('slime', 156 * TILE_SIZE, 38 * TILE_SIZE);
    this.spawnEnemy('wisp', 184 * TILE_SIZE, 36 * TILE_SIZE);
    this.spawnEnemy('beetle', 60 * TILE_SIZE, 39 * TILE_SIZE);

    this.camX = this.player.x - this.width * 0.5;
    this.camY = this.player.y - this.height * 0.65;
    this.pushHudSnapshot();
  }

  public getScreenState(): GameScreenState {
    return this.screenState;
  }

  public setScreenState(next: GameScreenState): void {
    this.screenState = next;
    document.body.dataset.state =
      next === 'victory' ? 'gameover' : next;
    if (next === 'playing') {
      this.keysHeld.clear();
      this.mouseDown = false;
      this.rightMouseDown = false;
    }
    this.onStateChange(next);
    this.pushHudSnapshot();
  }

  public startGame(): void {
    if (this.screenState === 'gameover' || this.screenState === 'victory') {
      this.resetRunState();
    }
    this.setScreenState('playing');
  }

  public restartGame(): void {
    this.resetRunState();
    this.setScreenState('playing');
  }

  public togglePause(): void {
    if (this.screenState === 'playing') {
      this.setScreenState('paused');
    } else if (this.screenState === 'paused') {
      this.setScreenState('playing');
    }
  }

  public selectSlot(index: number): void {
    if (index >= 0 && index < 9) {
      this.selectedSlot = index;
      this.pushHudSnapshot();
    }
  }

  public craft(recipeId: string): boolean {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    const next = applyCraftRecipe(recipe, this.inventoryCounts);
    if (!next) return false;
    this.inventoryCounts = next;
    soundEngine.playCraft();
    this.spawnFloatingToast(
      this.player.x + 10,
      this.player.y - 14,
      `Crafted ${recipe.outputCount}× ${ITEM_DEFINITIONS[recipe.outputId].name}`,
      '#9ee6b2',
    );
    this.pushHudSnapshot();
    return true;
  }

  public toggleCosmetic(key: keyof PlayerCosmetics): void {
    this.player.cosmetics[key] = !this.player.cosmetics[key];
    this.pushHudSnapshot();
  }

  public interactNearbyProp(): boolean {
    const prop = this.findNearestProp();
    if (!prop) return false;
    this.triggerPropInteraction(prop);
    return true;
  }

  private bindEvents(): void {
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.canvas.removeEventListener('wheel', this.handleWheel);
  }

  private handleResize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.mouseDown = false;
    this.rightMouseDown = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.mouseDown = false;
      this.rightMouseDown = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.screenState === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
      if (this.screenState === 'playing' || this.screenState === 'paused') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.screenState !== 'playing') return;

    const k = e.key.toLowerCase();
    // Konami + secret phrase tracking
    this.keyBuffer = advanceKeyBuffer(this.keyBuffer, e.key);
    if (matchesKonamiSequence(this.keyBuffer)) {
      this.unlockKonamiEgg();
      this.keyBuffer = [];
    } else if (matchesSecretWord(this.keyBuffer, 'iddqd')) {
      this.spawnFloatingToast(this.player.x + 10, this.player.y - 22, 'Degreelessness Denied!', '#ffe58f');
      soundEngine.playSqueak();
    } else if (matchesSecretWord(this.keyBuffer, 'xyzzy')) {
      this.spawnFloatingToast(this.player.x + 10, this.player.y - 22, 'Nothing happens... mostly.', '#b4f8d2');
      soundEngine.playPickup();
    }

    if (!this.keysHeld.has(k)) {
      // Edge-triggered actions
      if (k === ' ' || k === 'w' || k === 'arrowup') {
        this.jumpBufferTimer = 0.12;
      } else if (k === 'f') {
        this.interactNearbyProp();
      } else if (k >= '1' && k <= '9') {
        this.selectSlot(Number(k) - 1);
      }
    }

    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
    }
    this.keysHeld.add(k);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    this.keysHeld.delete(k);
    if ((k === ' ' || k === 'w' || k === 'arrowup') && this.player.vy < -120) {
      this.player.vy *= 0.45;
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.screenState !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.selectSlot((this.selectedSlot + dir + 9) % 9);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.pointerInside = true;
  };

  private handlePointerLeave = (): void => {
    this.pointerInside = false;
    this.mouseDown = false;
    this.rightMouseDown = false;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.screenState !== 'playing') return;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.pointerInside = true;

    if (e.button === 2 || e.shiftKey) {
      this.rightMouseDown = true;
      this.performPlaceAction();
    } else if (e.button === 0) {
      this.mouseDown = true;
      this.performPrimaryClick();
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 2) {
      this.rightMouseDown = false;
    } else {
      this.mouseDown = false;
      this.rightMouseDown = false;
    }
  };

  private screenToWorld(clientX: number, clientY: number): { wx: number; wy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      wx: sx + this.camX,
      wy: sy + this.camY,
    };
  }

  private performPrimaryClick(): void {
    if (this.actionCooldown > 0) return;
    const { wx, wy } = this.screenToWorld(this.pointerClientX, this.pointerClientY);

    // First check if clicking directly on a nearby interactive prop
    for (const prop of this.world.props) {
      const px = (prop.tileX + 0.5) * TILE_SIZE;
      const py = (prop.tileY + 0.5) * TILE_SIZE;
      if (Math.hypot(wx - px, wy - py) < 26 && Math.hypot(this.player.x - px, this.player.y - py) < 110) {
        this.triggerPropInteraction(prop);
        this.actionCooldown = 0.25;
        return;
      }
    }

    const hotbar = buildHotbarSlots(this.inventoryCounts);
    const active = hotbar[this.selectedSlot];
    if (!active) return;

    this.player.facing = wx >= this.player.x + this.player.w * 0.5 ? 1 : -1;

    if (active.id === 'potion') {
      if (this.player.hp < this.player.maxHp && this.inventoryCounts.potion > 0) {
        this.inventoryCounts.potion -= 1;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
        soundEngine.playPickup();
        this.spawnBurst(this.player.x + 10, this.player.y + 18, '#62e695', 12, 160);
        this.spawnFloatingToast(this.player.x + 10, this.player.y - 10, '+40 HP', '#73f0a5');
        this.actionCooldown = 0.35;
        this.pushHudSnapshot();
      }
      return;
    }

    if (active.id === 'sundial_relic') {
      this.triggerVictory();
      return;
    }

    if (active.id === 'sword') {
      this.swingSword(wx, wy);
      this.actionCooldown = 0.28;
      return;
    }

    const def = ITEM_DEFINITIONS[active.id];
    if (def.placeTile !== undefined) {
      this.performPlaceAction();
      return;
    }

    // Default: Pickaxe mining (also damages nearby enemies if swung at them)
    this.mineOrHit(wx, wy);
  }

  private swingSword(wx: number, wy: number): void {
    this.player.swingTool = 'sword';
    this.player.swingMax = 0.22;
    this.player.swingTimer = 0.22;
    soundEngine.playSword();

    const reach = 64;
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;
    const aimAngle = Math.atan2(wy - pcy, wx - pcx);

    let hitAny = false;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const ecx = e.x + e.w * 0.5;
      const ecy = e.y + e.h * 0.5;
      const dist = Math.hypot(ecx - pcx, ecy - pcy);
      if (dist <= reach) {
        this.damageEnemy(e, 26, Math.cos(aimAngle) * 240, -140);
        hitAny = true;
      }
    }
    if (!hitAny) {
      this.spawnBurst(pcx + Math.cos(aimAngle) * 28, pcy + Math.sin(aimAngle) * 28, '#e3edf2', 4, 90);
    }
  }

  private mineOrHit(wx: number, wy: number): void {
    const swingDuration = this.player.cosmetics.devEspresso ? 0.14 : 0.21;
    this.player.swingTool = 'pickaxe';
    this.player.swingMax = swingDuration;
    this.player.swingTimer = swingDuration;
    this.actionCooldown = swingDuration;

    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;

    // Check if an enemy is right under cursor within melee reach
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      if (
        wx >= e.x - 10 &&
        wx <= e.x + e.w + 10 &&
        wy >= e.y - 10 &&
        wy <= e.y + e.h + 10 &&
        Math.hypot(e.x - pcx, e.y - pcy) < 76
      ) {
        this.damageEnemy(e, 14, this.player.facing * 170, -110);
        return;
      }
    }

    if (!isWithinReach(pcx, pcy, tx, ty)) return;
    if (tx <= 0 || tx >= this.world.width - 1 || ty <= 0 || ty >= this.world.height - 2) return;

    const tile = getTileAt(this.world, tx, ty);
    if (!isMineableTile(tile)) return;

    const idx = ty * this.world.width + tx;
    const isHard = tile === TileType.Stone || tile === TileType.GoldOre || tile === TileType.Crystal || tile === TileType.Obsidian;
    soundEngine.playDig(isHard);

    const prevDmg = this.tileDamage.get(idx) ?? 0;
    const nextDmg = prevDmg + 1;
    const maxHp = getTileMaxHp(tile);

    this.spawnBurst(
      (tx + 0.5) * TILE_SIZE,
      (ty + 0.5) * TILE_SIZE,
      isHard ? '#9aa5ad' : '#855c3c',
      5,
      120,
    );

    if (nextDmg >= maxHp) {
      this.tileDamage.delete(idx);
      this.world.tiles[idx] = TileType.Air;
      this.blocksMined += 1;
      const drop = getTileDrop(tile);
      if (drop) {
        this.spawnPickup(drop.itemId, drop.count, (tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE);
      }
      this.spawnBurst((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#d7cbb5', 9, 170);

      // Check if digging under the forbidden sign (x = 142, y >= 43) broke into Barnaby's bunker
      if (tx >= 139 && tx <= 145 && ty >= 45 && ty <= 50) {
        this.bunkerRevealed = true;
        if (!this.discoveredEggs.has('gnome_bunker')) {
          this.spawnFloatingToast(tx * TILE_SIZE, ty * TILE_SIZE - 12, 'A hidden gnome bunker!', '#ffd680');
        }
      }
      if (tx >= 171 && tx <= 181 && ty >= 72 && ty <= 78) {
        this.vaultRevealed = true;
      }
      this.pushHudSnapshot();
    } else {
      this.tileDamage.set(idx, nextDmg);
    }
  }

  private performPlaceAction(): void {
    if (this.actionCooldown > 0) return;
    const hotbar = buildHotbarSlots(this.inventoryCounts);
    const active = hotbar[this.selectedSlot];
    if (!active) return;

    const def = ITEM_DEFINITIONS[active.id];
    if (def.placeTile === undefined || (this.inventoryCounts[active.id] ?? 0) <= 0) return;

    const { wx, wy } = this.screenToWorld(this.pointerClientX, this.pointerClientY);
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;

    if (!isWithinReach(pcx, pcy, tx, ty)) return;
    if (!canPlaceTileAt(this.world, tx, ty, this.player, def.placeTile)) return;

    const idx = ty * this.world.width + tx;
    this.world.tiles[idx] = def.placeTile;
    this.inventoryCounts[active.id] -= 1;
    soundEngine.playPlace();
    this.actionCooldown = 0.16;

    if (def.placeTile === TileType.TNT) {
      this.primedTnt.set(idx, 1.8);
      this.spawnFloatingToast((tx + 0.5) * TILE_SIZE, ty * TILE_SIZE - 10, 'Fuse Lit!', '#ff8570');
    }

    // Check if placing 3 torches near Moonlit Shrine wakes the owl even during day
    if (def.placeTile === TileType.Torch && Math.abs(tx - 96) <= 6 && !this.discoveredEggs.has('midnight_owl')) {
      let torchCount = 0;
      for (let rx = 90; rx <= 102; rx++) {
        for (let ry = 36; ry <= 44; ry++) {
          if (getTileAt(this.world, rx, ry) === TileType.Torch) torchCount++;
        }
      }
      if (torchCount >= 3) {
        const shrine = this.world.props.find((p) => p.id === 'prop_moon_shrine');
        if (shrine) this.triggerPropInteraction(shrine);
      }
    }

    this.pushHudSnapshot();
  }

  private damageEnemy(e: Enemy, dmg: number, kbX: number, kbY: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.08;
    e.vx = kbX;
    e.vy = kbY;
    this.hitstop = 0.045;
    this.trauma = Math.min(1, this.trauma + 0.25);
    soundEngine.playHitEnemy();
    this.spawnBurst(e.x + e.w * 0.5, e.y + e.h * 0.5, '#f2f7f5', 12, 190);
    this.spawnFloatingToast(e.x + e.w * 0.5, e.y - 8, `-${dmg}`, '#ffd27a');

    if (e.hp <= 0) {
      e.state = 'ko';
      e.koTimer = 0.35;
      this.enemiesDefeated += 1;
      const dropItem: ItemId = e.kind === 'wisp' ? 'crystal' : e.kind === 'beetle' ? 'coal' : 'wood';
      this.spawnPickup(dropItem, 1, e.x + e.w * 0.5, e.y + e.h * 0.5);
      this.pushHudSnapshot();
    }
  }

  private hurtPlayer(dmg: number, kbX: number): void {
    if (this.player.invulnTimer > 0 || this.screenState !== 'playing') return;
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.invulnTimer = 0.85;
    this.player.hitFlash = 0.12;
    this.player.vx = kbX;
    this.player.vy = -210;
    this.hitstop = 0.055;
    this.trauma = Math.min(1, this.trauma + 0.45);
    soundEngine.playPlayerHurt();
    this.spawnBurst(this.player.x + 10, this.player.y + 18, '#ef5b5b', 16, 210);
    this.spawnFloatingToast(this.player.x + 10, this.player.y - 10, `-${dmg}`, '#ff7878');

    if (this.player.hp <= 0 && !this.pendingDefeat) {
      this.pendingDefeat = true;
      this.defeatBeatTimer = 0.55;
      soundEngine.playDefeat();
    }
    this.pushHudSnapshot();
  }

  private findNearestProp(): WorldProp | null {
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;
    let best: WorldProp | null = null;
    let bestDist = 74;
    for (const prop of this.world.props) {
      const px = (prop.tileX + 0.5) * TILE_SIZE;
      const py = (prop.tileY + 0.5) * TILE_SIZE;
      const d = Math.hypot(px - pcx, py - pcy);
      if (d < bestDist) {
        bestDist = d;
        best = prop;
      }
    }
    return best;
  }

  private triggerPropInteraction(prop: WorldProp): void {
    prop.interactedCount += 1;
    const px = (prop.tileX + 0.5) * TILE_SIZE;
    const py = prop.tileY * TILE_SIZE;

    if (prop.kind === 'campfire') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15);
      soundEngine.playPickup();
      this.spawnBurst(px, py + 12, '#ffae42', 10, 110);
      this.spawnFloatingToast(px, py - 8, 'Warm & Cozy (+15 HP)', '#ffcf70');
      this.pushHudSnapshot();
      return;
    }

    if (prop.kind === 'signpost') {
      soundEngine.playPlace();
      this.spawnFloatingToast(px, py - 14, '"Please do not dig beneath this sign."', '#f7e6bd');
      return;
    }

    if (prop.kind === 'cat') {
      soundEngine.playPurr();
      this.spawnBurst(px, py + 4, '#ff8aa8', 8, 95);
      if (prop.interactedCount < 3) {
        this.spawnFloatingToast(px, py - 10, `Purr... (${prop.interactedCount}/3)`, '#ffb8c9');
      } else if (!this.discoveredEggs.has('camp_cat')) {
        this.inventoryCounts.ancient_coin += 1;
        this.unlockEasterEgg('camp_cat', px, py);
      } else {
        this.spawnFloatingToast(px, py - 10, 'Bramble naps happily.', '#ffd8e2');
      }
      return;
    }

    if (prop.kind === 'gnome') {
      if (!this.discoveredEggs.has('gnome_bunker')) {
        this.player.cosmetics.gnomeCap = true;
        this.unlockEasterEgg('gnome_bunker', px, py);
      } else {
        this.spawnFloatingToast(px, py - 12, 'Barnaby: "Watch the ceiling dust!"', '#ffe0ad');
      }
      return;
    }

    if (prop.kind === 'rubber_duck') {
      soundEngine.playSqueak();
      this.spawnBurst(px, py + 8, '#ffe052', 14, 150);
      if (!this.discoveredEggs.has('rubber_duck')) {
        this.player.cosmetics.duckHat = true;
        this.unlockEasterEgg('rubber_duck', px, py);
      } else {
        this.spawnFloatingToast(px, py - 10, 'SQUEAK!', '#ffe975');
      }
      return;
    }

    if (prop.kind === 'sky_cake') {
      if (!this.discoveredEggs.has('sky_cake')) {
        this.player.maxHp += 20;
        this.player.hp = this.player.maxHp;
        this.unlockEasterEgg('sky_cake', px, py);
      } else {
        this.player.hp = this.player.maxHp;
        soundEngine.playPickup();
        this.spawnFloatingToast(px, py - 10, 'Delicious Frosting!', '#ffc2d4');
      }
      this.pushHudSnapshot();
      return;
    }

    if (prop.kind === 'wishing_well') {
      if (!this.discoveredEggs.has('wishing_well')) {
        if (this.inventoryCounts.ancient_coin > 0) {
          this.inventoryCounts.ancient_coin -= 1;
        }
        this.player.cosmetics.moonBoots = true;
        this.unlockEasterEgg('wishing_well', px, py);
      } else {
        soundEngine.playPickup();
        this.spawnFloatingToast(px, py - 10, 'The well hums with moonlit breeze.', '#b4e8ff');
      }
      return;
    }

    if (prop.kind === 'dev_terminal') {
      if (!this.discoveredEggs.has('dev_vault')) {
        this.player.cosmetics.devEspresso = true;
        this.unlockEasterEgg('dev_vault', px, py);
      } else {
        this.spawnFloatingToast(px, py - 10, '0 bugs found... probably.', '#7cf7c4');
      }
      return;
    }

    if (prop.kind === 'moon_shrine') {
      const isNightNow = Math.sin(this.timeOfDay * Math.PI * 2) < 0.15;
      let torchNear = 0;
      for (let rx = 90; rx <= 102; rx++) {
        for (let ry = 36; ry <= 44; ry++) {
          if (getTileAt(this.world, rx, ry) === TileType.Torch) torchNear++;
        }
      }
      if (!this.discoveredEggs.has('midnight_owl')) {
        if (isNightNow || torchNear >= 3) {
          this.inventoryCounts.crystal += 3;
          this.unlockEasterEgg('midnight_owl', px, py);
        } else {
          soundEngine.playPlace();
          this.spawnFloatingToast(px, py - 12, 'Return at night or light 3 torches!', '#c9dcff');
        }
      } else {
        this.spawnFloatingToast(px, py - 10, 'The silver owl watches silently.', '#d7e8ff');
      }
    }
  }

  private unlockKonamiEgg(): void {
    this.auroraTimer = 14;
    this.player.cosmetics.rainbowTrail = true;
    soundEngine.playKonamiFanfare();
    this.spawnBurst(this.player.x + 10, this.player.y, '#ffe14d', 28, 250);
    for (let i = 0; i < 6; i++) {
      this.spawnPickup(
        i % 2 === 0 ? 'gold' : 'crystal',
        1,
        this.player.x + (i - 2.5) * 28,
        this.player.y - 120,
      );
    }
    this.unlockEasterEgg('konami_aurora', this.player.x + 10, this.player.y - 20);
  }

  private unlockEasterEgg(id: EasterEggId, wx: number, wy: number): void {
    const already = this.discoveredEggs.has(id);
    this.discoveredEggs.add(id);
    const meta = getEggMeta(id);
    if (!already) {
      soundEngine.playSecretFound();
      this.spawnBurst(wx, wy, '#ffe375', 22, 220);
      this.toastBanner = {
        title: `Secret Found: ${meta.title}`,
        subtitle: meta.rewardLabel,
      };
      this.toastBannerTimer = 4.6;
      this.pushHudSnapshot();

      if (this.discoveredEggs.size >= EASTER_EGGS.length) {
        setTimeout(() => {
          if (this.screenState === 'playing') {
            this.triggerVictory();
          }
        }, 1800);
      }
    }
  }

  private triggerVictory(): void {
    soundEngine.playKonamiFanfare();
    this.setScreenState('victory');
    this.onRunEnd({
      outcome: 'victory',
      secretsFound: this.discoveredEggs.size,
      totalSecrets: EASTER_EGGS.length,
      blocksMined: this.blocksMined,
      enemiesDefeated: this.enemiesDefeated,
      deepestRow: this.deepestRow,
      elapsedSeconds: Math.round(this.runElapsed),
    });
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number): void {
    const dims =
      kind === 'slime'
        ? { w: 22, h: 18, hp: 36 }
        : kind === 'wisp'
          ? { w: 22, h: 22, hp: 30 }
          : { w: 28, h: 18, hp: 48 };
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      w: dims.w,
      h: dims.h,
      hp: dims.hp,
      maxHp: dims.hp,
      facing: 1,
      state: 'patrol',
      stateTimer: 1 + Math.random(),
      hitFlash: 0,
      koTimer: 0,
      onGround: false,
    });
  }

  private spawnPickup(itemId: ItemId, count: number, x: number, y: number): void {
    this.pickups.push({
      id: this.nextPickupId++,
      itemId,
      count,
      x,
      y,
      vx: (Math.random() - 0.5) * 90,
      vy: -130 - Math.random() * 50,
      bobPhase: Math.random() * Math.PI * 2,
      life: 45,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 45;
      p.size = 2.5 + Math.random() * 3.5;
      p.maxLife = 0.32 + Math.random() * 0.38;
      p.life = p.maxLife;
      p.color = color;
      p.gravity = 380;
    }
  }

  private spawnFloatingToast(x: number, y: number, text: string, color: string): void {
    const t = this.toasts[this.toastCursor];
    this.toastCursor = (this.toastCursor + 1) % TOAST_POOL_SIZE;
    t.active = true;
    t.x = x;
    t.y = y;
    t.vy = -26;
    t.text = text;
    t.color = color;
    t.maxLife = 1.65;
    t.life = 1.65;
  }

  private startLoop(): void {
    const frame = (ts: number) => {
      if (this.destroyed) return;
      const tStart = performance.now();
      const rawDt = this.lastTimestamp ? (ts - this.lastTimestamp) / 1000 : 0.016;
      this.lastTimestamp = ts;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();

      const elapsedMs = performance.now() - tStart;
      if (elapsedMs > 12) {
        window.setTimeout(() => {
          if (!this.destroyed) {
            this.rafId = requestAnimationFrame(frame);
          }
        }, 16);
      } else {
        this.rafId = requestAnimationFrame(frame);
      }
    };
    this.rafId = requestAnimationFrame(frame);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.toastBannerTimer > 0) {
      this.toastBannerTimer -= dt;
      if (this.toastBannerTimer <= 0) {
        this.toastBanner = null;
        this.pushHudSnapshot();
      }
    }

    if (this.screenState === 'title') {
      // Gentle Live World Camera Tour around camp clearing with generous upper sky space
      this.timeOfDay = 0.14;
      const panOffset = Math.sin(this.elapsed * 0.22) * 140;
      const targetCamX = this.world.spawnX - this.width * 0.5 + panOffset;
      const targetCamY = this.world.spawnY - this.height * 0.65;
      this.camX += (targetCamX - this.camX) * Math.min(1, dt * 3);
      this.camY += (targetCamY - this.camY) * Math.min(1, dt * 3);
      // Ambient campfire sparks
      if (Math.random() < dt * 7) {
        this.spawnBurst(124.5 * TILE_SIZE, 41 * TILE_SIZE + 8, '#ffb648', 1, 45);
      }
      this.updateParticlesAndToasts(dt);
      return;
    }

    if (this.screenState !== 'playing') {
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      this.updateParticlesAndToasts(dt);
      return;
    }

    if (this.pendingDefeat) {
      this.defeatBeatTimer -= dt;
      this.updateParticlesAndToasts(dt);
      if (this.defeatBeatTimer <= 0) {
        this.pendingDefeat = false;
        this.setScreenState('gameover');
        this.onRunEnd({
          outcome: 'gameover',
          secretsFound: this.discoveredEggs.size,
          totalSecrets: EASTER_EGGS.length,
          blocksMined: this.blocksMined,
          enemiesDefeated: this.enemiesDefeated,
          deepestRow: this.deepestRow,
          elapsedSeconds: Math.round(this.runElapsed),
        });
      }
      return;
    }

    this.runElapsed += dt;
    this.timeOfDay = (this.timeOfDay + dt / 180) % 1;
    if (this.auroraTimer > 0) this.auroraTimer = Math.max(0, this.auroraTimer - dt);
    if (this.actionCooldown > 0) this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
    if (this.player.swingTimer > 0) this.player.swingTimer = Math.max(0, this.player.swingTimer - dt);

    // Held primary click mining
    if (this.mouseDown && this.actionCooldown <= 0) {
      this.performPrimaryClick();
    } else if (this.rightMouseDown && this.actionCooldown <= 0) {
      this.performPlaceAction();
    }

    // Player horizontal motion
    let moveDir = 0;
    if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) moveDir -= 1;
    if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) moveDir += 1;

    const maxSpeed = 235;
    const accel = this.player.onGround ? 1900 : 1200;
    const targetVx = moveDir * maxSpeed;
    if (this.player.vx < targetVx) {
      this.player.vx = Math.min(targetVx, this.player.vx + accel * dt);
    } else if (this.player.vx > targetVx) {
      this.player.vx = Math.max(targetVx, this.player.vx - accel * dt);
    }
    if (moveDir !== 0) {
      this.player.facing = moveDir > 0 ? 1 : -1;
    }

    // Coyote & Jump Buffer
    if (this.player.onGround) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.player.vy = this.player.cosmetics.moonBoots ? -485 : -435;
      this.player.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.player.scaleX = 0.84;
      this.player.scaleY = 1.2;
      soundEngine.playJump();
      this.spawnBurst(this.player.x + 10, this.player.y + this.player.h, '#b8c4b8', 5, 85);
    }

    const gravity = this.player.cosmetics.moonBoots ? 860 : 1180;
    const phys = stepBodyPhysics(this.player, this.world, dt, gravity);
    if (phys.hitBouncePad) {
      soundEngine.playBounce();
      this.player.scaleX = 0.8;
      this.player.scaleY = 1.25;
      this.spawnBurst(this.player.x + 10, this.player.y + this.player.h, '#4ae88c', 10, 140);
    } else if (phys.landedSpeed > 110) {
      this.player.scaleX = 1.22;
      this.player.scaleY = 0.78;
      soundEngine.playLand();
      const fallDmg = computeFallDamage(phys.landedSpeed);
      if (fallDmg > 0 && !this.player.cosmetics.moonBoots) {
        this.hurtPlayer(fallDmg, 0);
      }
    }

    // Clamp player inside world bounds
    this.player.x = Math.max(TILE_SIZE, Math.min((this.world.width - 2) * TILE_SIZE, this.player.x));
    const currentRow = Math.floor((this.player.y + this.player.h) / TILE_SIZE);
    if (currentRow > this.deepestRow) this.deepestRow = currentRow;

    // Squash & stretch recovery + gait walk cycle
    this.player.scaleX += (1 - this.player.scaleX) * Math.min(1, dt * 14);
    this.player.scaleY += (1 - this.player.scaleY) * Math.min(1, dt * 14);
    if (this.player.onGround && Math.abs(this.player.vx) > 25) {
      const distMoved = Math.abs(this.player.vx) * dt;
      this.player.walkPhase += distMoved;
      this.player.stepAudioDist += distMoved;
      if (this.player.stepAudioDist >= 42) {
        this.player.stepAudioDist = 0;
        soundEngine.playStep();
      }
    }

    // Rainbow trail history
    if (this.player.cosmetics.rainbowTrail) {
      this.player.trailTimer += dt;
      if (this.player.trailTimer >= 0.035) {
        this.player.trailTimer = 0;
        this.player.trailHistory.push({
          x: this.player.x + this.player.w * 0.5,
          y: this.player.y + this.player.h * 0.65,
        });
        if (this.player.trailHistory.length > 10) this.player.trailHistory.shift();
      }
    }

    // Update primed TNT
    for (const [idx, timer] of Array.from(this.primedTnt.entries())) {
      const rem = timer - dt;
      if (rem <= 0) {
        this.primedTnt.delete(idx);
        this.detonateTnt(idx % this.world.width, Math.floor(idx / this.world.width));
      } else {
        this.primedTnt.set(idx, rem);
      }
    }

    // Update enemies (with 3 distinct policies + telegraphs + attack token cap)
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticlesAndToasts(dt);

    // Smooth camera follow
    const targetCamX = Math.max(
      0,
      Math.min(
        this.world.width * TILE_SIZE - this.width,
        this.player.x + this.player.w * 0.5 - this.width * 0.5,
      ),
    );
    const targetCamY = Math.max(
      0,
      Math.min(
        this.world.height * TILE_SIZE - this.height,
        this.player.y + this.player.h * 0.5 - this.height * 0.54,
      ),
    );
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);

    // Periodic HUD sync (~8 Hz for clock/biome/nearby prompt)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.14) {
      this.hudSyncTimer = 0;
      this.pushHudSnapshot();
    }
  }

  private detonateTnt(cx: number, cy: number): void {
    soundEngine.playExplosion();
    this.trauma = Math.min(1, this.trauma + 0.75);
    this.hitstop = 0.06;
    const worldX = (cx + 0.5) * TILE_SIZE;
    const worldY = (cy + 0.5) * TILE_SIZE;
    this.spawnBurst(worldX, worldY, '#ff9838', 28, 280);

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 5) continue;
        const tx = cx + dx;
        const ty = cy + dy;
        if (tx <= 0 || tx >= this.world.width - 1 || ty <= 0 || ty >= this.world.height - 2) continue;
        const idx = ty * this.world.width + tx;
        const t = this.world.tiles[idx] as TileType;
        if (t !== TileType.Air && t !== TileType.Water) {
          this.world.tiles[idx] = TileType.Air;
          this.tileDamage.delete(idx);
          const drop = getTileDrop(t);
          if (drop) {
            this.spawnPickup(drop.itemId, drop.count, (tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE);
          }
        }
      }
    }

    const pDist = Math.hypot(this.player.x + 10 - worldX, this.player.y + 18 - worldY);
    if (pDist < 90) {
      this.hurtPlayer(32, this.player.x + 10 >= worldX ? 260 : -260);
    }
    for (const e of this.enemies) {
      if (e.state !== 'ko' && Math.hypot(e.x - worldX, e.y - worldY) < 110) {
        this.damageEnemy(e, 60, e.x >= worldX ? 250 : -250, -200);
      }
    }
  }

  private updateEnemies(dt: number): void {
    // Dynamic difficulty ramp spawns extra critters away from spawn clearing
    this.enemySpawnTimer -= dt;
    if (this.enemySpawnTimer <= 0 && this.enemies.length < 9) {
      this.enemySpawnTimer = Math.max(6, 12 - this.runElapsed * 0.04);
      const side = Math.random() < 0.5 ? -1 : 1;
      const tx = Math.max(8, Math.min(this.world.width - 8, Math.floor(this.player.x / TILE_SIZE) + side * (16 + Math.floor(Math.random() * 10))));
      if (Math.abs(tx - 120) > 12) {
        const sy = this.world.surfaceY[tx] - 2;
        const kind: EnemyKind = tx < 74 ? 'beetle' : tx > 168 ? 'wisp' : 'slime';
        this.spawnEnemy(kind, tx * TILE_SIZE, sy * TILE_SIZE);
      }
    }

    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;
    let activeAttackers = this.enemies.filter((e) => e.state === 'windup' || e.state === 'attack').length;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.state === 'ko') {
        e.koTimer -= dt;
        stepBodyPhysics(e, this.world, dt, 900);
        if (e.koTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const ecx = e.x + e.w * 0.5;
      const ecy = e.y + e.h * 0.5;
      const dx = pcx - ecx;
      const dy = pcy - ecy;
      const dist = Math.hypot(dx, dy);
      e.stateTimer -= dt;

      if (e.kind === 'slime') {
        // Policy 1: Hopper/Chaser with squash telegraph before leap
        if (e.state === 'patrol') {
          e.vx *= Math.pow(0.05, dt);
          if (e.stateTimer <= 0 && e.onGround) {
            if (dist < 340 && activeAttackers < 3) {
              e.facing = dx >= 0 ? 1 : -1;
              e.state = 'windup';
              e.stateTimer = 0.32;
              activeAttackers++;
            } else {
              e.facing = Math.random() < 0.5 ? 1 : -1;
              e.vy = -210;
              e.vx = e.facing * 65;
              e.stateTimer = 1.4;
            }
          }
        } else if (e.state === 'windup') {
          e.vx = 0;
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.vy = -340;
            e.vx = e.facing * 165;
            e.stateTimer = 0.8;
          }
        } else if (e.state === 'attack') {
          if (e.onGround || e.stateTimer <= 0) {
            e.state = 'patrol';
            e.stateTimer = 1.0;
          }
        }
        stepBodyPhysics(e, this.world, dt, 1050);
      } else if (e.kind === 'wisp') {
        // Policy 2: Flying Kiter / Ranged Spore Shooter with ring telegraph
        const desiredDist = 175;
        if (e.state === 'patrol') {
          e.facing = dx >= 0 ? 1 : -1;
          const moveSign = dist < desiredDist - 25 ? -1 : dist > desiredDist + 45 ? 1 : 0;
          e.vx = moveSign * e.facing * 75;
          e.vy = ((pcy - 60 - ecy) * 1.4) + Math.sin(this.elapsed * 3 + e.id) * 24;
          if (e.stateTimer <= 0 && dist < 320 && activeAttackers < 3) {
            e.state = 'windup';
            e.stateTimer = 0.55;
            activeAttackers++;
          }
        } else if (e.state === 'windup') {
          e.vx *= 0.9;
          e.vy *= 0.9;
          if (e.stateTimer <= 0) {
            const ang = Math.atan2(dy, dx);
            this.fireProjectile(ecx, ecy, Math.cos(ang) * 210, Math.sin(ang) * 210, '#df7bff', 12);
            e.state = 'recover';
            e.stateTimer = 1.4;
          }
        } else {
          if (e.stateTimer <= 0) {
            e.state = 'patrol';
            e.stateTimer = 1.2;
          }
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else if (e.kind === 'beetle') {
        // Policy 3: Line-of-Sight Horizontal Charger with amber warning chirp
        if (e.state === 'patrol') {
          e.vx = e.facing * 48;
          if (e.stateTimer <= 0) {
            e.facing = e.facing === 1 ? -1 : 1;
            e.stateTimer = 2.2;
          }
          if (Math.abs(dy) < 42 && dist < 260 && activeAttackers < 3) {
            e.facing = dx >= 0 ? 1 : -1;
            e.state = 'windup';
            e.stateTimer = 0.45;
            activeAttackers++;
          }
        } else if (e.state === 'windup') {
          e.vx = 0;
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.vx = e.facing * 270;
            e.stateTimer = 0.65;
          }
        } else if (e.state === 'attack') {
          if (e.stateTimer <= 0 || Math.abs(e.vx) < 15) {
            e.state = 'recover';
            e.stateTimer = 1.0;
          }
        } else {
          e.vx *= 0.85;
          if (e.stateTimer <= 0) {
            e.state = 'patrol';
            e.stateTimer = 1.5;
          }
        }
        stepBodyPhysics(e, this.world, dt, 1150);
      }

      // Contact damage check
      if (
        this.player.x < e.x + e.w &&
        this.player.x + this.player.w > e.x &&
        this.player.y < e.y + e.h &&
        this.player.y + this.player.h > e.y
      ) {
        this.hurtPlayer(e.kind === 'beetle' ? 18 : 12, pcx >= ecx ? 210 : -210);
      }
    }
  }

  private fireProjectile(x: number, y: number, vx: number, vy: number, color: string, damage: number): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.radius = 5.5;
    slot.damage = damage;
    slot.life = 2.6;
    slot.color = color;
    slot.fromPlayer = false;
  }

  private updateProjectiles(dt: number): void {
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life <= 0) {
        pr.active = false;
        continue;
      }
      const tx = Math.floor(pr.x / TILE_SIZE);
      const ty = Math.floor(pr.y / TILE_SIZE);
      if (isSolidTile(getTileAt(this.world, tx, ty))) {
        pr.active = false;
        this.spawnBurst(pr.x, pr.y, pr.color, 6, 90);
        continue;
      }
      if (
        !pr.fromPlayer &&
        pr.x > this.player.x &&
        pr.x < this.player.x + this.player.w &&
        pr.y > this.player.y &&
        pr.y < this.player.y + this.player.h
      ) {
        pr.active = false;
        this.hurtPlayer(pr.damage, pr.vx >= 0 ? 180 : -180);
      }
    }
  }

  private updatePickups(dt: number): void {
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      pk.vy = Math.min(pk.vy + 520 * dt, 350);
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= Math.pow(0.15, dt);

      const tx = Math.floor(pk.x / TILE_SIZE);
      const ty = Math.floor((pk.y + 5) / TILE_SIZE);
      if (isSolidTile(getTileAt(this.world, tx, ty))) {
        pk.y = ty * TILE_SIZE - 5;
        pk.vy = 0;
      }

      const d = Math.hypot(pcx - pk.x, pcy - pk.y);
      if (d < 72) {
        pk.x += ((pcx - pk.x) / Math.max(1, d)) * 280 * dt;
        pk.y += ((pcy - pk.y) / Math.max(1, d)) * 280 * dt;
      }
      if (d < 22) {
        this.inventoryCounts[pk.itemId] = (this.inventoryCounts[pk.itemId] ?? 0) + pk.count;
        soundEngine.playPickup();
        this.spawnFloatingToast(pk.x, pk.y - 10, `+${pk.count} ${ITEM_DEFINITIONS[pk.itemId].name}`, '#d4f5c4');
        this.pickups.splice(i, 1);
        this.pushHudSnapshot();
      }
    }
  }

  private updateParticlesAndToasts(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (const t of this.toasts) {
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
    }
  }

  private computeHoverTile(): { tx: number; ty: number; valid: boolean } | null {
    if (!this.pointerInside || this.screenState !== 'playing') return null;
    const { wx, wy } = this.screenToWorld(this.pointerClientX, this.pointerClientY);
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;
    const valid = isWithinReach(pcx, pcy, tx, ty);
    return { tx, ty, valid };
  }

  private render(): void {
    const shakeMag = this.trauma * this.trauma * 12;
    const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

    renderGame(this.ctx, this.width, this.height, {
      world: this.world,
      tileDamage: this.tileDamage,
      primedTnt: this.primedTnt,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      timeOfDay: this.timeOfDay,
      elapsed: this.elapsed,
      player: this.player,
      enemies: this.enemies,
      projectiles: this.projectiles,
      pickups: this.pickups,
      particles: this.particles,
      toasts: this.toasts,
      hoverTile: this.computeHoverTile(),
      auroraTimer: this.auroraTimer,
      konamiUnlocked: this.discoveredEggs.has('konami_aurora'),
      owlVisible:
        this.discoveredEggs.has('midnight_owl') || Math.sin(this.timeOfDay * Math.PI * 2) < 0.15,
      bunkerRevealed: this.bunkerRevealed,
      vaultRevealed: this.vaultRevealed,
      isTitleMode: this.screenState === 'title',
    });
  }

  private getTimeLabel(): { label: string; isNight: boolean } {
    const t = this.timeOfDay;
    if (t < 0.15) return { label: 'Dawn', isNight: false };
    if (t < 0.42) return { label: 'Daylight', isNight: false };
    if (t < 0.55) return { label: 'Dusk', isNight: false };
    return { label: 'Midnight', isNight: true };
  }

  private pushHudSnapshot(): void {
    const tx = Math.floor((this.player.x + this.player.w * 0.5) / TILE_SIZE);
    const ty = Math.floor((this.player.y + this.player.h * 0.5) / TILE_SIZE);
    const timeInfo = this.getTimeLabel();
    const nearest = this.screenState === 'playing' ? this.findNearestProp() : null;
    const hotbar = buildHotbarSlots(this.inventoryCounts);

    this.onHudUpdate({
      hp: Math.round(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      biome: getBiomeName(tx, ty),
      timeLabel: timeInfo.label,
      isNight: timeInfo.isNight,
      secretsFound: this.discoveredEggs.size,
      totalSecrets: EASTER_EGGS.length,
      selectedSlot: this.selectedSlot,
      hotbar,
      inventoryCounts: { ...this.inventoryCounts },
      discoveredEggs: Array.from(this.discoveredEggs),
      cosmetics: { ...this.player.cosmetics },
      blocksMined: this.blocksMined,
      enemiesDefeated: this.enemiesDefeated,
      deepestRow: this.deepestRow,
      elapsedSeconds: Math.round(this.runElapsed),
      nearbyPrompt: nearest ? nearest.label : null,
      toastBanner: this.toastBanner,
    });
  }
}

export { HOTBAR_ORDER };
