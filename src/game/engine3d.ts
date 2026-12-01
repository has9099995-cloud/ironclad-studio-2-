import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  buildEnemyRig,
  buildPlayerRig,
  buildPropRig,
  buildVillagerRig,
  createGrassTuftGeometry,
  createGrassTuftMaterial,
  createPickupMaterials,
  createTerrainMaterials,
  type PlayerRig,
} from './assets3d';
import { generatePbrTextureSet } from './pbrTextures';
import { soundEngine } from './audio';
import {
  canPlaceBlockAt3D,
  computeFallDamage3D,
  isWithinReach3D,
  raycastVoxel,
  stepBodyPhysics3D,
  type Body3D,
  type VoxelHit,
} from './physics3d';
import {
  CRAFTING_RECIPES,
  DEFAULT_HOTBAR_ORDER,
  ITEM_DEFINITIONS,
  WEAPON_STATS,
  applyCraftRecipe,
  buildHotbarSlots,
  createInitialInventory,
} from './recipes';
import {
  EASTER_EGGS,
  advanceKeyBuffer,
  getEggMeta,
  matchesKonamiSequence,
  matchesSecretWord,
} from './secrets';
import {
  executeFloraPlanting,
  executeStructureBlueprint,
  executeTerraformOp,
  getCardinalForward,
} from './functionBuilders';
import { SANDBOX_FUNCTION_MAP } from './functions900';
import {
  CHUNK_SIZE,
  GRID_Y,
  SPAWN_WORLD_X,
  SPAWN_WORLD_Y,
  SPAWN_WORLD_Z,
  SURFACE_Y,
  TileType,
  WORLD_MAX,
  WORLD_MIN,
  type BiomeId,
  type DialogueBanner,
  type EasterEggId,
  type Enemy3D,
  type GameScreenState,
  type HudSnapshot,
  type ItemId,
  type Pickup3D,
  type PlayerCosmetics,
  type Projectile3D,
  type RunSummarySnapshot,
  type SandboxModifiers,
  type TerrainStyle,
  type VillagerNPC,
  type WeaponItemId,
  type WorldProp3D,
} from './types';
import {
  BIOME_CATALOG,
  chunkKey,
  computeColumnInfo,
  generateWorld3D,
  getBiomeId3D,
  getBiomeMeta,
  getBiomeName3D,
  getOrGenerateChunk,
  getTileDrop,
  getTileHardness,
  getTileWorld,
  isIndestructibleTile,
  isOpaqueTile,
  isSolidTile,
  normalizeSeed,
  setTileWorld,
  worldToChunk,
  type WorldData3D,
} from './world3d';

interface EngineCallbacks {
  onStateChange: (state: GameScreenState) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunEnd: (summary: RunSummarySnapshot) => void;
}

interface Particle3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
  gravity: number;
}

const ACTIVE_CHUNK_RADIUS = 3; // 7x7 chunks = 112m x 112m live window across 500x500 world

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return /SwiftShader|llvmpipe|Software|WARP/i.test(rendererStr);
  } catch {
    return true;
  }
}

export class SandboxGameEngine3D {
  private canvas: HTMLCanvasElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uNightMix: { value: number };
    uTime: { value: number };
  };
  private sunDir = new THREE.Vector3(0.45, 0.42, 0.35).normalize();

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private playerPointLight: THREE.PointLight;
  private weaponFlashTimer = 0;
  private weaponFlashColor = 0xffb347;
  private fog: THREE.FogExp2;
  private horizonGroup = new THREE.Group();
  private tacticalOtsMode = false;

  private world!: WorldData3D;
  private chunkExposureCache = new Map<string, number[]>();
  private lastCenterChunk: [number, number] = [999, 999];

  private terrainGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private villagersGroup = new THREE.Group();
  private enemiesGroup = new THREE.Group();
  private pickupsGroup = new THREE.Group();
  private projectilesGroup = new THREE.Group();

  private terrainMats!: Map<TileType, THREE.MeshStandardMaterial>;
  private pickupMats!: Map<ItemId, THREE.MeshStandardMaterial>;
  private instancedByType = new Map<TileType, THREE.InstancedMesh>();
  private grassClutterMesh: THREE.InstancedMesh | null = null;
  private pebbleClutterMesh: THREE.InstancedMesh | null = null;
  private grassTuftGeo: THREE.BufferGeometry;
  private grassTuftMat: THREE.MeshStandardMaterial;
  private pebbleGeo = new THREE.BoxGeometry(0.16, 0.07, 0.14);
  private pebbleMat = new THREE.MeshStandardMaterial({ color: 0x5c6266, roughness: 0.88, metalness: 0.06 });
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private pickupGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34);
  private torchGeo = new THREE.BoxGeometry(0.22, 0.72, 0.22);
  private fenceGeo = new THREE.BoxGeometry(0.26, 1.0, 0.26);
  private padGeo = new THREE.BoxGeometry(0.92, 0.34, 0.92);
  private waterGeo = new THREE.BoxGeometry(1, 0.82, 1);

  private targetHighlight: THREE.LineSegments;

  private playerRig!: PlayerRig;
  private propMeshes = new Map<string, THREE.Group>();
  private villagerMeshes = new Map<string, { root: THREE.Group; body: THREE.Group; marker: THREE.Mesh }>();
  private enemyMeshes = new Map<number, THREE.Group>();
  private pickupMeshes = new Map<number, THREE.Mesh>();

  private particleInstanced: THREE.InstancedMesh;
  private particles: Particle3D[] = [];
  private projMeshes: THREE.Mesh[] = [];
  private projectiles: Projectile3D[] = [];

  private screenState: GameScreenState = 'title';
  private rafId: number | null = null;
  private syncTimerId: number | null = null;
  private lastTime = 0;
  private destroyed = false;

  // Player & physics state
  private player: Body3D = {
    x: SPAWN_WORLD_X,
    y: SPAWN_WORLD_Y,
    z: SPAWN_WORLD_Z,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 0.32,
    height: 1.72,
    onGround: false,
  };
  private playerYaw = 0;
  private hp = 100;
  private maxHp = 100;
  private invulnTimer = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private swingTimer = 0;
  private swingCooldown = 0;
  private swiftTimer = 0;
  private stepSoundTimer = 0;
  private walkAnimPhase = 0;

  // Camera state
  private cameraYaw = 0;
  private cameraPitch = 0.34;
  private cameraDist = 6.4;
  private camPos = new THREE.Vector3(SPAWN_WORLD_X, SPAWN_WORLD_Y + 3.2, SPAWN_WORLD_Z + 6.2);
  private camLook = new THREE.Vector3(SPAWN_WORLD_X, SPAWN_WORLD_Y + 1.2, SPAWN_WORLD_Z);
  private cameraTrauma = 0;
  private hitstopTimer = 0;

  // Input state
  private heldKeys = new Set<string>();
  private justPressedKeys = new Set<string>();
  private keySeqBuffer: string[] = [];
  private mouseNdc = new THREE.Vector2(0, 0);
  private hasMouseMoved = false;
  private isDraggingCamera = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastDragPos = { x: 0, y: 0 };
  private hoveredHit: VoxelHit | null = null;

  // Mining accumulation
  private miningKey = '';
  private miningProgress = 0;

  // Progression, Inventory, Secrets, Biomes & Dialogue
  private inventoryCounts: Record<ItemId, number> = createInitialInventory();
  private hotbarOrder: ItemId[] = [...DEFAULT_HOTBAR_ORDER];
  private selectedSlot = 0;
  private discoveredEggs = new Set<EasterEggId>();
  private visitedBiomes = new Set<BiomeId>(['oakhaven']);
  private metVillagers = new Set<string>();
  private cosmetics: PlayerCosmetics = {
    rainbowTrail: false,
    duckHat: false,
    gnomeCap: false,
    devEspresso: false,
    moonBoots: false,
    windmillCharm: false,
  };
  private sandboxModifiers: SandboxModifiers = {
    moonGravity: false,
    superSpeed: false,
    turboMining: false,
    timeFreeze: false,
    godShield: false,
    infiniteBuild: false,
  };
  private executedFunctionsCount = 0;
  private lastFunctionId: string | null = null;
  private lastFunctionName: string | null = null;
  private blocksMined = 0;
  private enemiesDefeated = 0;
  private deepestDepth = 0;
  private elapsedSeconds = 0;
  private timeOfDay = 0.28;
  private enemies: Enemy3D[] = [];
  private pickups: Pickup3D[] = [];
  private nextEntityId = 500;

  private worldSeed = 4207;
  private seedLabel = '4207';
  private terrainStyle: TerrainStyle = 'valley';

  private toastBanner: { title: string; subtitle: string; timer: number } | null = null;
  private dialogueBanner: (DialogueBanner & { timer: number }) | null = null;
  private hudEmitTimer = 0;
  private titleTourAngle = 0;

  // Scratch vectors (zero GC)
  private _v1 = new THREE.Vector3();
  private _v2 = new THREE.Vector3();
  private _mat4 = new THREE.Matrix4();
  private _quat = new THREE.Quaternion();
  private _scale = new THREE.Vector3(1, 1, 1);
  private _color = new THREE.Color();
  private _targetSkyColor = new THREE.Color(0x9bcce6);
  private _raycaster = new THREE.Raycaster();

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    const initW = canvas.clientWidth || window.innerWidth;
    const initH = Math.max(1, canvas.clientHeight || window.innerHeight);
    this.renderer.setSize(initW, initH, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x466380);
    this.fog = new THREE.FogExp2(0x7c93a8, 0.0076);
    this.scene.fog = this.fog;

    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x284769) },
      uMidColor: { value: new THREE.Color(0x5e7d99) },
      uHorizonColor: { value: new THREE.Color(0xbfb09b) },
      uSunDir: { value: this.sunDir.clone() },
      uSunColor: { value: new THREE.Color(0xf5d6a6) },
      uNightMix: { value: 0.0 },
      uTime: { value: 0.0 },
    };
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 32, 18),
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uNightMix;
          uniform float uTime;
          varying vec3 vWorldDir;

          float hash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }
          float noise2(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash21(i);
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }
          float fbmCloud(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise2(p);
              p *= 2.07;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
            col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

            // Restrained atmospheric solar corona & crisp solar disc
            float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
            float halo = pow(sunDot, 16.0) * 0.2 + pow(sunDot, 72.0) * 0.24;
            float disc = smoothstep(0.9978, 0.9994, sunDot) * 0.38;
            col += uSunColor * (halo + disc) * (1.0 - uNightMix * 0.78);

            // Photorealistic sunlit layered cloud deck
            if (dir.y > 0.02) {
              vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.012, uTime * 0.004);
              float n = fbmCloud(cloudUv);
              float density = smoothstep(0.47, 0.76, n) * smoothstep(0.02, 0.22, dir.y);
              vec3 cloudDark = mix(vec3(0.32, 0.37, 0.44), vec3(0.11, 0.14, 0.2), uNightMix);
              vec3 cloudLit = mix(vec3(0.88, 0.84, 0.78), vec3(0.26, 0.32, 0.42), uNightMix);
              vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.38, 0.78, n) * 0.75 + pow(sunDot, 4.0) * 0.45);
              col = mix(col, cloudCol, density * 0.72);
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );
    this.scene.add(this.skyDome);

    this.camera = new THREE.PerspectiveCamera(54, initW / initH, 0.2, 320);

    // Always generate RoomEnvironment IBL on every device so PBR metals match accurately
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.42;

    this.hemiLight = new THREE.HemisphereLight(0xb2c9de, 0x353c30, 0.52);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe1ba, 1.5);
    this.sunLight.position.set(28, 36, 22);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 125;
      const d = 34;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.00045;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x7499c2, 0.34);
    this.fillLight.position.set(-24, 18, -20);
    this.scene.add(this.fillLight);

    this.playerPointLight = new THREE.PointLight(0xffcf88, 0.45, 12);
    this.scene.add(this.playerPointLight);

    this.terrainMats = createTerrainMaterials(this.renderer.capabilities.getMaxAnisotropy(), this.isSoftwareGl);
    this.pickupMats = createPickupMaterials(this.terrainMats, this.renderer.capabilities.getMaxAnisotropy());
    this.grassTuftGeo = createGrassTuftGeometry();
    this.grassTuftMat = createGrassTuftMaterial();

    this.buildHorizonSkirt();

    this.scene.add(
      this.terrainGroup,
      this.propsGroup,
      this.villagersGroup,
      this.enemiesGroup,
      this.pickupsGroup,
      this.projectilesGroup,
    );

    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03));
    this.targetHighlight = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.9 }),
    );
    this.targetHighlight.visible = false;
    this.scene.add(this.targetHighlight);

    // Pooled instanced particles
    const pGeo = new THREE.BoxGeometry(1, 1, 1);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleInstanced = new THREE.InstancedMesh(pGeo, pMat, 160);
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;
    for (let i = 0; i < 160; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -99,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0.15,
        color: new THREE.Color(0xffffff),
        gravity: 12,
      });
      this._mat4.makeScale(0, 0, 0);
      this.particleInstanced.setMatrixAt(i, this._mat4);
      this.particleInstanced.setColorAt(i, this._color.setHex(0xffffff));
    }
    this.scene.add(this.particleInstanced);

    // Pooled projectiles (player arrows/bolts/fireballs/ice + enemy spores)
    const projGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.7, 6);
    projGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 24; i++) {
      this.projectiles.push({
        active: false,
        fromPlayer: false,
        kind: 'spore',
        x: 0,
        y: -99,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 0.22,
        damage: 10,
        splashRadius: 0,
        slowDuration: 0,
        life: 0,
        color: 0xc28cff,
      });
      const m = new THREE.Mesh(
        projGeo,
        new THREE.MeshBasicMaterial({ color: 0xc28cff }),
      );
      m.visible = false;
      this.projMeshes.push(m);
      this.projectilesGroup.add(m);
    }

    this.playerRig = buildPlayerRig(this.isSoftwareGl);
    this.scene.add(this.playerRig.root);

    this.resetWorld(4207);
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(initW, initH),
        0.05,
        0.12,
        2.2,
      );
      this.composer.addPass(this.bloomPass);

      this.composer.addPass(new OutputPass());

      const TacticalGradeShader = {
        uniforms: {
          tDiffuse: { value: null },
          vignetteDarkness: { value: 0.16 },
          contrast: { value: 1.04 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform float vignetteDarkness;
          uniform float contrast;
          varying vec2 vUv;
          void main() {
            vec4 col = texture2D(tDiffuse, vUv);
            // Crisp sRGB tactical contrast & subtle peripheral framing
            col.rgb = (col.rgb - 0.5) * contrast + 0.5;
            vec2 dist = vUv - 0.5;
            float vig = smoothstep(0.45, 0.94, length(dist));
            col.rgb *= 1.0 - vig * vignetteDarkness;
            gl_FragColor = vec4(clamp(col.rgb, 0.0, 1.0), col.a);
          }
        `,
      };
      this.composer.addPass(new ShaderPass(TacticalGradeShader));
      this.renderer.compile(this.scene, this.camera);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.updateAtmosphere();
    this.renderFrame();

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private renderFrame(): void {
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private buildHorizonSkirt(): void {
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    const groundPbr = generatePbrTextureSet('#435938', '#2c3b23', 'turf', aniso, 555, 128, 0.9);
    groundPbr.map.repeat.set(32, 32);
    groundPbr.normalMap.repeat.set(32, 32);
    const outerPlane = new THREE.Mesh(
      new THREE.RingGeometry(42, 260, 48, 1),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: groundPbr.map,
        normalMap: groundPbr.normalMap,
        roughness: 0.94,
      }),
    );
    outerPlane.rotation.x = -Math.PI / 2;
    outerPlane.position.y = SURFACE_Y + 0.05;
    this.horizonGroup.add(outerPlane);

    const ridgePbr = generatePbrTextureSet('#4a5057', '#262b30', 'rock', aniso, 556, 128, 0.92);
    ridgePbr.map.repeat.set(64, 6);
    ridgePbr.normalMap.repeat.set(64, 6);

    const clampRidge01 = (v: number) => Math.max(0, Math.min(1, v));

    // Inner Alpine crag perimeter with sharp ridged multifractal peaks
    const radialSegs = 72;
    const heightSegs = 5;
    const ridgeGeo = new THREE.CylinderGeometry(126, 162, 46, radialSegs, heightSegs, true);
    const posAttr = ridgeGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const baseRock = new THREE.Color(0x474f56);
    const snowTint = new THREE.Color(0xbac6d1);
    const valleyTint = new THREE.Color(0x314030);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const t = clampRidge01((vy + 23) / 46);
      const ang = Math.atan2(vz, vx);
      const r1 = 1 - Math.abs(Math.sin(ang * 5 + 0.4));
      const r2 = 1 - Math.abs(Math.sin(ang * 13 + 1.9));
      const r3 = Math.cos(ang * 29 - 0.7) * 0.5 + 0.5;
      const ridgeH = (r1 * 0.52 + r2 * 0.34 + r3 * 0.14) * 38 + 8;
      const finalY = Math.pow(t, 1.15) * ridgeH;
      const radialJitter = 1 + (r2 - 0.5) * 0.14 * (1 - t);
      posAttr.setXYZ(i, vx * radialJitter, finalY - 1.5, vz * radialJitter);

      if (t > 0.7 && ridgeH > 27) {
        tmpCol.copy(baseRock).lerp(snowTint, clampRidge01((t - 0.7) * 3.4));
      } else {
        tmpCol.copy(valleyTint).lerp(baseRock, clampRidge01(t * 1.45));
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    ridgeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    ridgeGeo.computeVertexNormals();

    const ridgeMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: ridgePbr.map,
      normalMap: ridgePbr.normalMap,
      roughness: 0.94,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });
    const mountainRange = new THREE.Mesh(ridgeGeo, ridgeMat);
    mountainRange.position.y = SURFACE_Y;
    this.horizonGroup.add(mountainRange);

    const farRidgeGeo = new THREE.CylinderGeometry(208, 240, 62, 56, 3, true);
    const farPos = farRidgeGeo.attributes.position;
    for (let i = 0; i < farPos.count; i++) {
      const vx = farPos.getX(i);
      const vy = farPos.getY(i);
      const vz = farPos.getZ(i);
      const t = clampRidge01((vy + 31) / 62);
      const ang = Math.atan2(vz, vx);
      const h = (1 - Math.abs(Math.sin(ang * 4 + 1.2))) * 34 + (Math.sin(ang * 11) * 0.5 + 0.5) * 18 + 12;
      farPos.setXYZ(i, vx, Math.pow(t, 1.1) * h - 1.5, vz);
    }
    farRidgeGeo.computeVertexNormals();
    const farRidge = new THREE.Mesh(
      farRidgeGeo,
      new THREE.MeshStandardMaterial({ color: 0x3b4854, roughness: 0.96, side: THREE.DoubleSide }),
    );
    farRidge.position.y = SURFACE_Y;
    this.horizonGroup.add(farRidge);

    const pineCount = 96;
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.15, 0.28, 3.2, 5),
      new THREE.MeshStandardMaterial({ color: 0x332418, roughness: 0.92 }),
      pineCount,
    );
    const tierMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const tier1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.75, 3.0, 6), tierMat, pineCount);
    const tier2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.22, 2.8, 6), tierMat, pineCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < pineCount; i++) {
      const ang = (i / pineCount) * Math.PI * 2 + Math.sin(i * 7.3) * 0.08;
      const dist = 48 + ((i * 37) % 44);
      const s = 0.85 + ((i * 19) % 10) * 0.065;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;

      dummy.position.set(px, SURFACE_Y + 1.6 * s, pz);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, (i * 1.7) % Math.PI, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      const pineShade = 0.68 + ((i * 13) % 7) * 0.05;
      this._color.setRGB(0.13 * pineShade, 0.21 * pineShade, 0.12 * pineShade);

      dummy.position.set(px, SURFACE_Y + 3.2 * s, pz);
      dummy.rotation.y = (i * 2.1) % Math.PI;
      dummy.updateMatrix();
      tier1.setMatrixAt(i, dummy.matrix);
      tier1.setColorAt(i, this._color);

      dummy.position.set(px, SURFACE_Y + 5.0 * s, pz);
      dummy.rotation.y = (i * 3.4) % Math.PI;
      dummy.updateMatrix();
      tier2.setMatrixAt(i, dummy.matrix);
      tier2.setColorAt(i, this._color);
    }
    trunkMesh.instanceMatrix.needsUpdate = true;
    for (const tier of [tier1, tier2]) {
      tier.instanceMatrix.needsUpdate = true;
      if (tier.instanceColor) tier.instanceColor.needsUpdate = true;
    }
    this.horizonGroup.add(trunkMesh, tier1, tier2);

    this.scene.add(this.horizonGroup);
  }

  private scheduleNextFrame(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        let checks = 0;
        const poll = () => {
          if (this.destroyed) return;
          checks++;
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED && checks < 45) {
            this.syncTimerId = window.setTimeout(poll, 8);
            return;
          }
          gl.deleteSync(sync);
          const delayMs = status === gl.UNSIGNALED ? 320 : 120;
          this.syncTimerId = window.setTimeout(() => {
            if (!this.destroyed) {
              this.loop(performance.now());
            }
          }, delayMs);
        };
        this.syncTimerId = window.setTimeout(poll, 8);
      } else {
        this.syncTimerId = window.setTimeout(() => {
          if (!this.destroyed) {
            this.loop(performance.now());
          }
        }, 160);
      }
    } else {
      this.rafId = requestAnimationFrame((now) => this.loop(now));
    }
  }

  private resetWorld(seedInput: number | string = this.worldSeed, terrainStyle: TerrainStyle = this.terrainStyle): void {
    const normalized = normalizeSeed(seedInput);
    this.worldSeed = normalized;
    this.seedLabel = String(seedInput).trim() || String(normalized);
    this.terrainStyle = terrainStyle;
    this.world = generateWorld3D(normalized, terrainStyle);
    this.chunkExposureCache.clear();
    this.lastCenterChunk = [999, 999];

    this.rebuildWorldProps();
    this.rebuildVillagers();

    this.player.x = SPAWN_WORLD_X;
    this.player.y = SPAWN_WORLD_Y;
    this.player.z = SPAWN_WORLD_Z;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.onGround = true;
    this.playerYaw = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.34;
    this.cameraDist = 6.4;
    this.tacticalOtsMode = false;

    this.hp = 100;
    this.maxHp = 100;
    this.invulnTimer = 0;
    this.swiftTimer = 0;
    this.inventoryCounts = createInitialInventory();
    this.hotbarOrder = [...DEFAULT_HOTBAR_ORDER];
    this.selectedSlot = 0;
    this.discoveredEggs.clear();
    this.visitedBiomes = new Set<BiomeId>(['oakhaven']);
    this.metVillagers.clear();
    this.cosmetics = {
      rainbowTrail: false,
      duckHat: false,
      gnomeCap: false,
      devEspresso: false,
      moonBoots: false,
      windmillCharm: false,
    };
    this.sandboxModifiers = {
      moonGravity: false,
      superSpeed: false,
      turboMining: false,
      timeFreeze: false,
      godShield: false,
      infiniteBuild: false,
    };
    this.executedFunctionsCount = 0;
    this.lastFunctionId = null;
    this.lastFunctionName = null;
    this.blocksMined = 0;
    this.enemiesDefeated = 0;
    this.deepestDepth = 0;
    this.elapsedSeconds = 0;
    this.timeOfDay = 0.28;
    this.toastBanner = null;
    this.dialogueBanner = null;

    this.enemies = this.world.initialEnemies.map((e) => ({ ...e }));
    this.rebuildEnemies();
    this.pickups = [];
    this.rebuildPickups();
    for (const p of this.projectiles) p.active = false;
    for (const m of this.projMeshes) m.visible = false;

    this.syncActiveChunks(true);
    this.syncPlayerCosmetics();
    this.emitHud();
  }

  private getChunkExposed(cx: number, cz: number): number[] {
    const key = chunkKey(cx, cz);
    const cached = this.chunkExposureCache.get(key);
    if (cached) return cached;

    const chunk = getOrGenerateChunk(this.world, cx, cz);
    const exposed: number[] = [];
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    for (let gy = 0; gy < GRID_Y; gy++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wz = startZ + lz;
        if (wz < WORLD_MIN || wz > WORLD_MAX) continue;
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const wx = startX + lx;
          if (wx < WORLD_MIN || wx > WORLD_MAX) continue;
          const t = chunk[(gy * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as TileType;
          if (t === TileType.Air) continue;

          // Fast local neighbor check inside chunk; cross-chunk uses getTileWorld
          let isExp = gy === 0 || gy === GRID_Y - 1;
          if (!isExp) {
            if (lx > 0 && lx < CHUNK_SIZE - 1 && lz > 0 && lz < CHUNK_SIZE - 1) {
              const up = chunk[((gy + 1) * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as TileType;
              const dn = chunk[((gy - 1) * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as TileType;
              const xp = chunk[(gy * CHUNK_SIZE + lz) * CHUNK_SIZE + (lx + 1)] as TileType;
              const xm = chunk[(gy * CHUNK_SIZE + lz) * CHUNK_SIZE + (lx - 1)] as TileType;
              const zp = chunk[(gy * CHUNK_SIZE + (lz + 1)) * CHUNK_SIZE + lx] as TileType;
              const zm = chunk[(gy * CHUNK_SIZE + (lz - 1)) * CHUNK_SIZE + lx] as TileType;
              isExp =
                !isOpaqueTile(up) ||
                !isOpaqueTile(dn) ||
                !isOpaqueTile(xp) ||
                !isOpaqueTile(xm) ||
                !isOpaqueTile(zp) ||
                !isOpaqueTile(zm);
            } else {
              isExp =
                !isOpaqueTile(getTileWorld(this.world, wx + 1, gy, wz)) ||
                !isOpaqueTile(getTileWorld(this.world, wx - 1, gy, wz)) ||
                !isOpaqueTile(getTileWorld(this.world, wx, gy + 1, wz)) ||
                !isOpaqueTile(getTileWorld(this.world, wx, gy - 1, wz)) ||
                !isOpaqueTile(getTileWorld(this.world, wx, gy, wz + 1)) ||
                !isOpaqueTile(getTileWorld(this.world, wx, gy, wz - 1));
            }
          }
          if (isExp) {
            exposed.push(t, wx, gy, wz);
          }
        }
      }
    }

    this.chunkExposureCache.set(key, exposed);
    return exposed;
  }

  private syncActiveChunks(force = false): void {
    const [pcx, pcz] = worldToChunk(this.player.x, this.player.z);
    if (!force && pcx === this.lastCenterChunk[0] && pcz === this.lastCenterChunk[1]) {
      return;
    }
    this.lastCenterChunk = [pcx, pcz];
    this.horizonGroup.position.set(pcx * CHUNK_SIZE, 0, pcz * CHUNK_SIZE);

    for (const mesh of this.instancedByType.values()) {
      this.terrainGroup.remove(mesh);
      mesh.dispose();
    }
    this.instancedByType.clear();
    if (this.grassClutterMesh) {
      this.terrainGroup.remove(this.grassClutterMesh);
      this.grassClutterMesh.dispose();
      this.grassClutterMesh = null;
    }
    if (this.pebbleClutterMesh) {
      this.terrainGroup.remove(this.pebbleClutterMesh);
      this.pebbleClutterMesh.dispose();
      this.pebbleClutterMesh = null;
    }

    const radius = this.isSoftwareGl ? 2 : ACTIVE_CHUNK_RADIUS;
    const buckets = new Map<TileType, number[]>();
    const grassClutterCoords: number[] = [];
    const pebbleClutterCoords: number[] = [];

    for (let cx = pcx - radius; cx <= pcx + radius; cx++) {
      for (let cz = pcz - radius; cz <= pcz + radius; cz++) {
        const minWx = cx * CHUNK_SIZE;
        const maxWx = minWx + CHUNK_SIZE - 1;
        const minWz = cz * CHUNK_SIZE;
        const maxWz = minWz + CHUNK_SIZE - 1;
        if (maxWx < WORLD_MIN || minWx > WORLD_MAX || maxWz < WORLD_MIN || minWz > WORLD_MAX) {
          continue;
        }
        const exp = this.getChunkExposed(cx, cz);
        for (let i = 0; i < exp.length; i += 4) {
          const t = exp[i] as TileType;
          const wx = exp[i + 1];
          const gy = exp[i + 2];
          const wz = exp[i + 3];
          let arr = buckets.get(t);
          if (!arr) {
            arr = [];
            buckets.set(t, arr);
          }
          arr.push(wx, gy, wz);

          // Scatter lightweight local 3D grass tufts & pebbles near player (sparse for 60 FPS)
          const nearPlayer = Math.abs(wx - this.player.x) <= 15 && Math.abs(wz - this.player.z) <= 15;
          if (t === TileType.Grass && nearPlayer && ((wx * 13 + wz * 29) & 1) === 0 && grassClutterCoords.length < 720) {
            const above = getTileWorld(this.world, wx, gy + 1, wz);
            if (above === TileType.Air) {
              grassClutterCoords.push(wx, gy + 1, wz);
              if (((wx * 31 + wz * 17) & 7) === 0 && pebbleClutterCoords.length < 180) {
                pebbleClutterCoords.push(wx, gy + 1, wz);
              }
            }
          } else if (t === TileType.Dirt && nearPlayer && ((wx * 19 + wz * 23) & 3) === 0 && pebbleClutterCoords.length < 180) {
            const above = getTileWorld(this.world, wx, gy + 1, wz);
            if (above === TileType.Air) {
              pebbleClutterCoords.push(wx, gy + 1, wz);
            }
          }
        }
      }
    }

    for (const [tileType, coords] of buckets.entries()) {
      this.createInstancedMeshForType(tileType, coords);
    }

    // Populate lightweight instanced 3D grass tufts (1 tuft per selected grassy tile)
    if (grassClutterCoords.length > 0) {
      const tileCount = grassClutterCoords.length / 3;
      const gMesh = new THREE.InstancedMesh(this.grassTuftGeo, this.grassTuftMat, tileCount);
      gMesh.receiveShadow = false;
      gMesh.castShadow = false;
      for (let i = 0; i < tileCount; i++) {
        const bx = grassClutterCoords[i * 3];
        const by = grassClutterCoords[i * 3 + 1];
        const bz = grassClutterCoords[i * 3 + 2];
        const h = Math.abs(Math.sin(bx * 12.9898 + bz * 78.233)) * 43758.5453;
        const f1 = h - Math.floor(h);
        const f2 = h * 1.73 - Math.floor(h * 1.73);
        const ox = 0.22 + f1 * 0.56;
        const oz = 0.22 + f2 * 0.56;
        const sy = 0.72 + f1 * 0.5;
        const sx = 0.85 + f2 * 0.4;
        this._quat.setFromAxisAngle(this._v1.set(0, 1, 0), f1 * Math.PI * 2);
        this._mat4.compose(
          this._v2.set(bx + ox, by - 0.02, bz + oz),
          this._quat,
          this._scale.set(sx, sy, sx),
        );
        gMesh.setMatrixAt(i, this._mat4);
        const dryMix = 0.5 + 0.5 * Math.sin(bx * 0.19 + bz * 0.13);
        this._color.setRGB(0.052 + dryMix * 0.032, 0.098 + f2 * 0.038, 0.026 + (1 - dryMix) * 0.014);
        gMesh.setColorAt(i, this._color);
      }
      gMesh.instanceMatrix.needsUpdate = true;
      if (gMesh.instanceColor) gMesh.instanceColor.needsUpdate = true;
      gMesh.computeBoundingSphere();
      this.grassClutterMesh = gMesh;
      this.terrainGroup.add(gMesh);
    }

    if (pebbleClutterCoords.length > 0) {
      const pCount = pebbleClutterCoords.length / 3;
      const pMesh = new THREE.InstancedMesh(this.pebbleGeo, this.pebbleMat, pCount);
      pMesh.receiveShadow = false;
      pMesh.castShadow = false;
      for (let i = 0; i < pCount; i++) {
        const bx = pebbleClutterCoords[i * 3];
        const by = pebbleClutterCoords[i * 3 + 1];
        const bz = pebbleClutterCoords[i * 3 + 2];
        const s = 0.7 + ((Math.abs(bx * 7 + bz * 11)) % 5) * 0.15;
        this._quat.setFromAxisAngle(this._v1.set(0, 1, 0), (bx + bz) * 1.3);
        this._mat4.compose(
          this._v2.set(bx + 0.45, by + 0.03, bz + 0.52),
          this._quat,
          this._scale.set(s * 1.2, s * 0.65, s),
        );
        pMesh.setMatrixAt(i, this._mat4);
        const g = 0.78 + ((Math.abs(bx + bz)) % 4) * 0.08;
        this._color.setRGB(g, g, g * 1.02);
        pMesh.setColorAt(i, this._color);
      }
      pMesh.instanceMatrix.needsUpdate = true;
      if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
      pMesh.computeBoundingSphere();
      this.pebbleClutterMesh = pMesh;
      this.terrainGroup.add(pMesh);
    }
  }

  private createInstancedMeshForType(tileType: TileType, coords: number[]): void {
    const mat = this.terrainMats.get(tileType);
    if (!mat) return;
    const count = coords.length / 3;
    const capacity = Math.max(count + 32, 64);
    const geo =
      tileType === TileType.Torch
        ? this.torchGeo
        : tileType === TileType.Fence
          ? this.fenceGeo
          : tileType === TileType.BouncePad
            ? this.padGeo
            : tileType === TileType.Water
              ? this.waterGeo
              : this.boxGeo;

    const mesh = new THREE.InstancedMesh(geo, mat, capacity);
    mesh.count = count;
    mesh.castShadow = !this.isSoftwareGl && tileType !== TileType.Water && tileType !== TileType.Torch;
    mesh.receiveShadow = !this.isSoftwareGl && tileType !== TileType.Torch;

    for (let i = 0; i < count; i++) {
      const ix = coords[i * 3];
      const iy = coords[i * 3 + 1];
      const iz = coords[i * 3 + 2];
      const wx = ix + 0.5;
      const wy = iy + 0.5;
      const wz = iz + 0.5;
      const yOffset =
        tileType === TileType.BouncePad ? -0.33 : tileType === TileType.Torch ? -0.14 : tileType === TileType.Water ? -0.09 : 0;
      this._mat4.makeTranslation(wx, wy + yOffset, wz);
      mesh.setMatrixAt(i, this._mat4);

      const macro = 0.5 + 0.5 * Math.sin(ix * 0.21 + iz * 0.17) * Math.cos(ix * 0.11 - iz * 0.27);
      const micro = (((ix * 13 + iy * 7 + iz * 19) & 7) / 7) - 0.5;
      if (tileType === TileType.Grass) {
        const rMul = 0.86 + macro * 0.18 + micro * 0.08;
        const gMul = 0.88 + (1 - macro) * 0.14 + micro * 0.08;
        const bMul = 0.82 + macro * 0.12 + micro * 0.06;
        this._color.setRGB(rMul, gMul, bMul);
      } else if (tileType === TileType.Cobble || tileType === TileType.Stone || tileType === TileType.Brick || tileType === TileType.RoofTile) {
        const ao = iy <= SURFACE_Y ? 0.94 : 1.0;
        const v = (0.86 + macro * 0.16 + micro * 0.12) * ao;
        this._color.setRGB(v, v * 0.99, v * 0.97);
      } else {
        const v = 0.9 + macro * 0.12 + micro * 0.1;
        this._color.setRGB(v, v, v);
      }
      mesh.setColorAt(i, this._color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();

    this.instancedByType.set(tileType, mesh);
    this.terrainGroup.add(mesh);
  }

  private invalidateAround(wx: number, wz: number): void {
    const [cx, cz] = worldToChunk(wx, wz);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.chunkExposureCache.delete(chunkKey(cx + dx, cz + dz));
      }
    }
    this.syncActiveChunks(true);
  }

  private rebuildWorldProps(): void {
    for (const m of this.propMeshes.values()) this.propsGroup.remove(m);
    this.propMeshes.clear();

    for (const prop of this.world.props) {
      const rig = buildPropRig(prop.kind);
      rig.position.set(prop.x, prop.y, prop.z);
      if (prop.yaw !== undefined) rig.rotation.y = prop.yaw;
      this.propsGroup.add(rig);
      this.propMeshes.set(prop.id, rig);
    }
  }

  private rebuildVillagers(): void {
    for (const v of this.villagerMeshes.values()) this.villagersGroup.remove(v.root);
    this.villagerMeshes.clear();

    for (const npc of this.world.villagers) {
      const rig = buildVillagerRig(npc.role);
      rig.root.position.set(npc.x, npc.y, npc.z);
      rig.root.rotation.y = npc.yaw;
      this.villagersGroup.add(rig.root);
      this.villagerMeshes.set(npc.id, rig);
    }
  }

  private rebuildEnemies(): void {
    for (const m of this.enemyMeshes.values()) this.enemiesGroup.remove(m);
    this.enemyMeshes.clear();
    for (const e of this.enemies) {
      const rig = buildEnemyRig(e.kind, this.isSoftwareGl);
      rig.position.set(e.x, e.y, e.z);
      this.enemiesGroup.add(rig);
      this.enemyMeshes.set(e.id, rig);
    }
  }

  private rebuildPickups(): void {
    for (const m of this.pickupMeshes.values()) this.pickupsGroup.remove(m);
    this.pickupMeshes.clear();
  }

  private spawnPickup(itemId: ItemId, count: number, x: number, y: number, z: number): void {
    const id = this.nextEntityId++;
    this.pickups.push({
      id,
      itemId,
      count,
      x,
      y,
      z,
      vx: (Math.random() - 0.5) * 2.5,
      vy: 4.5,
      vz: (Math.random() - 0.5) * 2.5,
      bobPhase: Math.random() * Math.PI * 2,
      life: 45,
    });
    const mat =
      this.pickupMats.get(itemId) ??
      this.terrainMats.get(TileType.Dirt) ??
      new THREE.MeshStandardMaterial({ color: 0x9b683e, roughness: 0.7 });
    const mesh = new THREE.Mesh(this.pickupGeo, mat);
    mesh.position.set(x, y, z);
    this.pickupsGroup.add(mesh);
    this.pickupMeshes.set(id, mesh);
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count = 10,
    speed = 4.5,
    gravity = 12,
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * speed;
        p.vx = Math.cos(a) * r;
        p.vy = (0.4 + Math.random() * 0.9) * speed;
        p.vz = Math.sin(a) * r;
        p.maxLife = 0.45 + Math.random() * 0.45;
        p.life = p.maxLife;
        p.size = 0.1 + Math.random() * 0.12;
        p.color.setHex(colorHex);
        p.gravity = gravity;
        spawned++;
      }
    }
  }

  private syncPlayerCosmetics(): void {
    this.playerRig.duckHat.visible = this.cosmetics.duckHat;
    this.playerRig.gnomeCap.visible = this.cosmetics.gnomeCap && !this.cosmetics.duckHat;
    this.playerRig.moonBootGlowL.visible = this.cosmetics.moonBoots;
    this.playerRig.moonBootGlowR.visible = this.cosmetics.moonBoots;

    const slot = buildHotbarSlots(this.inventoryCounts, this.hotbarOrder)[this.selectedSlot];
    const activeId = slot?.id ?? 'pickaxe';
    let shownTool = false;
    for (const [id, mesh] of Object.entries(this.playerRig.handTools)) {
      if (!mesh) continue;
      const match = id === activeId;
      mesh.visible = match;
      if (match) shownTool = true;
    }
    if (!shownTool && this.playerRig.handTools.pickaxe) {
      this.playerRig.handTools.pickaxe.visible = true;
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private onResize = (): void => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer && !this.isSoftwareGl) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
    this.renderFrame();
  };

  private onWindowBlur = (): void => {
    this.heldKeys.clear();
    this.isDraggingCamera = false;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.isDraggingCamera = false;
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.screenState !== 'playing') return;
    this.cameraDist = Math.max(2.8, Math.min(14, this.cameraDist + e.deltaY * 0.006));
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.screenState !== 'playing') return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastDragPos = { x: e.clientX, y: e.clientY };
    this.isDraggingCamera = true;
    this.updateMouseNdc(e);

    if (e.button === 2) {
      this.handlePlaceAction();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    this.updateMouseNdc(e);
    if (this.screenState !== 'playing' || !this.isDraggingCamera) return;
    const dx = e.clientX - this.lastDragPos.x;
    const dy = e.clientY - this.lastDragPos.y;
    this.lastDragPos = { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 4) {
      this.cameraYaw -= dx * 0.0065;
      this.cameraPitch = Math.max(0.12, Math.min(1.05, this.cameraPitch + dy * 0.005));
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.screenState !== 'playing') {
      this.isDraggingCamera = false;
      return;
    }
    const dragMoved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    this.isDraggingCamera = false;
    if (e.button === 0 && dragMoved < 6) {
      this.handlePrimaryAction();
    }
  };

  private updateMouseNdc(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.hasMouseMoved = true;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    const k = e.key.toLowerCase();

    if (this.screenState === 'title') {
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (k === 'escape' || k === 'p') {
      if (k === 'escape' && document.querySelector('[role="dialog"]')) {
        return;
      }
      if (this.screenState === 'playing' || this.screenState === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.screenState !== 'playing') return;

    this.heldKeys.add(k);
    this.justPressedKeys.add(k);

    if (k === ' ') {
      this.jumpBufferTimer = 0.14;
    }

    this.keySeqBuffer = advanceKeyBuffer(this.keySeqBuffer, e.key, 12);
    if (matchesKonamiSequence(this.keySeqBuffer) && !this.discoveredEggs.has('konami_aurora')) {
      this.cosmetics.rainbowTrail = true;
      soundEngine.playKonamiFanfare();
      this.unlockEasterEgg('konami_aurora');
      this.spawnParticleBurst(this.player.x, this.player.y + 1.5, this.player.z, 0xffe066, 26, 7, 6);
    }
    if (matchesSecretWord(this.keySeqBuffer, 'cookie') && !this.discoveredEggs.has('baker_secret')) {
      this.inventoryCounts.honey_bread += 3;
      this.inventoryCounts.ruby += 1;
      soundEngine.playSecretFound();
      this.unlockEasterEgg('baker_secret');
    }

    if (k >= '1' && k <= '9') {
      this.selectSlot(Number(k) - 1);
    } else if (k === 'f') {
      this.interactNearby();
    } else if (k === 'b') {
      this.handlePlaceAction();
    } else if (k === 'v') {
      this.handlePrimaryAction();
    } else if (k === 't') {
      this.tacticalOtsMode = !this.tacticalOtsMode;
      this.cameraDist = this.tacticalOtsMode ? 3.8 : 6.4;
      this.cameraPitch = this.tacticalOtsMode ? 0.22 : 0.34;
      this.showToast(
        this.tacticalOtsMode ? 'Tactical Over-Shoulder Cam' : 'Standard Tactical Cam',
        'Press [T] to switch or scroll wheel to zoom',
      );
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    this.heldKeys.delete(k);
    if (k === ' ' && this.player.vy > 4.2) {
      this.player.vy *= 0.55;
    }
  };

  public startGame(options?: { seed?: string | number; terrainStyle?: TerrainStyle }): void {
    if (options && (options.seed !== undefined || options.terrainStyle !== undefined)) {
      const nextSeed = options.seed ?? this.seedLabel;
      const nextTerrain = options.terrainStyle ?? this.terrainStyle;
      const norm = normalizeSeed(nextSeed);
      if (norm !== this.worldSeed || nextTerrain !== this.terrainStyle) {
        this.resetWorld(nextSeed, nextTerrain);
      } else {
        this.seedLabel = String(nextSeed).trim() || String(norm);
      }
    }
    this.setScreenState('playing');
    this.emitHud();
  }

  public restartGame(options?: { seed?: string | number; terrainStyle?: TerrainStyle }): void {
    const nextSeed = options?.seed ?? this.seedLabel;
    const nextTerrain = options?.terrainStyle ?? this.terrainStyle;
    this.resetWorld(nextSeed, nextTerrain);
    this.setScreenState('playing');
    this.showToast(`World Generated`, `Seed "${this.seedLabel}" · ${this.terrainStyle}`);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screenState === 'playing') {
      this.heldKeys.clear();
      this.setScreenState('paused');
    } else if (this.screenState === 'paused') {
      this.setScreenState('playing');
    }
  }

  public setScreenState(next: GameScreenState): void {
    this.screenState = next;
    document.body.dataset.state = next === 'victory' ? 'gameover' : next;
    this.callbacks.onStateChange(next);
  }

  public selectSlot(idx: number): void {
    this.selectedSlot = Math.max(0, Math.min(8, idx));
    this.syncPlayerCosmetics();
    this.emitHud();
  }

  public equipItemToActiveSlot(itemId: ItemId): void {
    if ((this.inventoryCounts[itemId] ?? 0) <= 0 && itemId !== 'pickaxe' && itemId !== 'sword') {
      return;
    }
    const existingIdx = this.hotbarOrder.indexOf(itemId);
    if (existingIdx >= 0) {
      this.selectSlot(existingIdx);
      return;
    }
    // Never overwrite slot 0 (Pickaxe) if user has slot 0 selected unless explicitly desired; put into selectedSlot or slot 1..8
    const targetSlot = this.selectedSlot === 0 ? 1 : this.selectedSlot;
    this.hotbarOrder[targetSlot] = itemId;
    this.selectSlot(targetSlot);
    this.showToast(`Equipped ${ITEM_DEFINITIONS[itemId].name}`, `Bound to Hotbar Slot ${targetSlot + 1}`);
  }

  public fastTravelToBiome(biomeId: BiomeId): void {
    const meta = getBiomeMeta(biomeId);
    this.player.x = meta.waystone.x;
    this.player.y = meta.waystone.y;
    this.player.z = meta.waystone.z;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.visitedBiomes.add(biomeId);
    this.syncActiveChunks(true);

    // Clear solid block overlap safety around arrival
    if (biomeId !== 'crystal_caverns' && biomeId !== 'cloudspire') {
      const col = computeColumnInfo(
        Math.floor(this.player.x),
        Math.floor(this.player.z),
        this.world.seed,
        this.world.terrainStyle,
      );
      let safeY = Math.max(col.surfaceY + 1, Math.floor(meta.waystone.y));
      while (
        safeY < 18 &&
        (isSolidTile(getTileWorld(this.world, this.player.x, safeY + 0.3, this.player.z)) ||
          isSolidTile(getTileWorld(this.world, this.player.x, safeY + 1.3, this.player.z)))
      ) {
        safeY += 1;
      }
      this.player.y = safeY + 0.05;
    } else {
      this.player.y = meta.waystone.y;
    }

    // Snap camera & atmosphere cleanly to new biome waystone
    const offX = Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist;
    const offY = Math.sin(this.cameraPitch) * this.cameraDist;
    const offZ = Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist;
    this.camLook.set(this.player.x, this.player.y + 1.35, this.player.z);
    this.camPos.set(this.camLook.x + offX, this.camLook.y + offY, this.camLook.z + offZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.playerPointLight.position.set(this.player.x, this.player.y + 1.8, this.player.z);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(meta.skyColor);
    }
    this.fog.color.setHex(meta.skyColor);
    this.fog.density = meta.fogDensity;

    soundEngine.playBounce();
    this.spawnParticleBurst(this.player.x, this.player.y + 1, this.player.z, 0x73f0ff, 18, 5, 6);
    this.showToast(`Waystone: ${meta.name}`, meta.climate);
    this.emitHud();
  }

  public toggleCosmetic(key: keyof PlayerCosmetics): void {
    this.cosmetics[key] = !this.cosmetics[key];
    this.syncPlayerCosmetics();
    this.emitHud();
  }

  public repeatLastFunction(): boolean {
    if (!this.lastFunctionId) return false;
    return this.executeFunction(this.lastFunctionId);
  }

  public executeFunction(fnId: string): boolean {
    const fn = SANDBOX_FUNCTION_MAP.get(fnId);
    if (!fn) return false;

    this.executedFunctionsCount++;
    this.lastFunctionId = fn.id;
    this.lastFunctionName = fn.name;

    const act = fn.action;
    const { fx, fz } = getCardinalForward(this.playerYaw);

    switch (act.kind) {
      case 'build_structure': {
        const res = executeStructureBlueprint(
          this.world,
          this.player.x,
          this.player.y,
          this.player.z,
          this.playerYaw,
          act.tile,
          act.blueprint,
        );
        this.invalidateAround(res.centerX, res.centerZ);
        soundEngine.playPlace();
        this.spawnParticleBurst(res.centerX, this.player.y + 1.5, res.centerZ, 0xe4c36d, 16, 5, 7);
        this.showToast(`#${fn.index} ${fn.name}`, `Placed ${res.blocksChanged} ${act.materialLabel} blocks`);
        break;
      }
      case 'terraform_op': {
        const res = executeTerraformOp(
          this.world,
          this.player.x,
          this.player.y,
          this.player.z,
          this.playerYaw,
          act.op,
          act.param,
        );
        for (const d of res.drops) {
          this.spawnPickup(d.itemId, d.count, d.x, d.y, d.z);
        }
        this.invalidateAround(res.centerX, res.centerZ);
        if (act.op === 'quarry_blast') {
          soundEngine.playExplosion();
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
        } else {
          soundEngine.playDig(true);
        }
        this.spawnParticleBurst(res.centerX, this.player.y + 1.0, res.centerZ, 0x9de3bd, 14, 4.5, 8);
        this.showToast(`#${fn.index} ${fn.name}`, `Modified ${res.blocksChanged} terrain blocks`);
        break;
      }
      case 'plant_flora': {
        const res = executeFloraPlanting(
          this.world,
          this.player.x,
          this.player.y,
          this.player.z,
          this.playerYaw,
          act.species,
          act.pattern,
        );
        this.invalidateAround(res.centerX, res.centerZ);
        soundEngine.playPlace();
        this.spawnParticleBurst(res.centerX, this.player.y + 1.8, res.centerZ, 0x7be882, 16, 4.5, 6);
        this.showToast(`#${fn.index} ${fn.name}`, `Grew ${res.blocksChanged} flora & crystal blocks`);
        break;
      }
      case 'cast_spell': {
        const aimDx = -Math.sin(this.playerYaw);
        const aimDz = -Math.cos(this.playerYaw);
        const pKind = act.element === 'ice' ? 'ice' : act.element === 'fire' ? 'fireball' : 'bolt';
        const speed = 22 + act.tier * 3;
        const n = act.projectileCount;
        for (let i = 0; i < n; i++) {
          let ang = Math.atan2(aimDx, aimDz);
          if (act.pattern === 'nova') {
            ang = (i / n) * Math.PI * 2;
          } else if (n > 1) {
            ang += (i - (n - 1) / 2) * 0.24;
          }
          const dx = Math.sin(ang);
          const dz = Math.cos(ang);
          this.fireProjectile(
            true,
            pKind,
            this.player.x + dx * 0.7,
            this.player.y + 1.15,
            this.player.z + dz * 0.7,
            dx,
            0.05,
            dz,
            act.damage,
            act.color,
            speed,
            act.splashRadius,
            act.slowDuration,
          );
        }
        soundEngine.playSword();
        this.spawnParticleBurst(this.player.x, this.player.y + 1.2, this.player.z, act.color, 16, 5.5, 6);
        this.showToast(`#${fn.index} ${fn.name}`, `${act.damage} DMG · ${n} projectile(s)`);
        break;
      }
      case 'weapon_mastery': {
        this.inventoryCounts[act.weaponId] = Math.max(1, this.inventoryCounts[act.weaponId] ?? 0);
        this.equipItemToActiveSlot(act.weaponId);
        const stats = WEAPON_STATS[act.weaponId];
        const boostedDmg = Math.round(stats.damage * 1.4);
        if (stats.mode === 'ranged' && stats.projectileKind) {
          const dx = -Math.sin(this.playerYaw);
          const dz = -Math.cos(this.playerYaw);
          for (const offset of [-0.15, 0, 0.15]) {
            const ang = Math.atan2(dx, dz) + offset;
            this.fireProjectile(
              true,
              stats.projectileKind,
              this.player.x + Math.sin(ang) * 0.7,
              this.player.y + 1.15,
              this.player.z + Math.cos(ang) * 0.7,
              Math.sin(ang),
              0.05,
              Math.cos(ang),
              boostedDmg,
              stats.sparkColor,
              stats.projectileSpeed ?? 26,
              stats.splashRadius ?? 0,
              stats.slowDuration ?? 0,
            );
          }
        } else {
          for (const enemy of this.enemies) {
            if (enemy.state === 'ko') continue;
            if (Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y, enemy.z - this.player.z) <= stats.range + 1.5) {
              this.damageEnemy(enemy, boostedDmg, stats.sparkColor, 8.5, stats.slowDuration ?? 0);
            }
          }
        }
        soundEngine.playSword();
        this.spawnParticleBurst(this.player.x, this.player.y + 1.0, this.player.z, stats.sparkColor, 18, 6, 8);
        this.showToast(`#${fn.index} ${fn.name}`, `Equipped & unleashed ${boostedDmg} DMG art!`);
        break;
      }
      case 'summon_enemy': {
        for (let i = 0; i < act.count; i++) {
          const id = this.nextEntityId++;
          const sx = this.player.x + fx * (5 + i * 1.5) + (i - (act.count - 1) / 2) * 1.8;
          const sz = this.player.z + fz * (5 + i * 1.5);
          const baseHp = act.enemyKind === 'golem' ? 95 : act.enemyKind === 'beetle' ? 55 : 38;
          const maxHp = act.elite ? Math.round(baseHp * 1.6) : baseHp;
          const enemy: Enemy3D = {
            id,
            kind: act.enemyKind,
            x: sx,
            y: this.player.y + 1.2,
            z: sz,
            vx: 0,
            vy: 0,
            vz: 0,
            radius: act.enemyKind === 'golem' ? 0.65 : 0.45,
            height: act.enemyKind === 'golem' ? 1.8 : 1.0,
            hp: maxHp,
            maxHp,
            yaw: this.playerYaw + Math.PI,
            state: 'patrol',
            stateTimer: 1.0,
            hitFlash: 0,
            slowTimer: 0,
            koTimer: 0,
            onGround: false,
            homeX: sx,
            homeZ: sz,
          };
          this.enemies.push(enemy);
          const rig = buildEnemyRig(enemy.kind, this.isSoftwareGl);
          rig.position.set(enemy.x, enemy.y, enemy.z);
          this.enemiesGroup.add(rig);
          this.enemyMeshes.set(id, rig);
        }
        soundEngine.playBounce();
        this.showToast(`#${fn.index} ${fn.name}`, `Summoned ${act.count} foe(s) ahead`);
        break;
      }
      case 'tactical_art': {
        let affected = 0;
        if (act.art === 'dash') {
          this.player.x += -Math.sin(this.playerYaw) * act.value;
          this.player.z += -Math.cos(this.playerYaw) * act.value;
          this.invulnTimer = Math.max(this.invulnTimer, 1.5);
          this.syncActiveChunks(false);
          soundEngine.playBounce();
        } else if (act.art === 'healing_wind') {
          this.hp = Math.min(this.maxHp, this.hp + act.value);
          soundEngine.playSecretFound();
        } else if (act.art === 'guard_aura') {
          this.invulnTimer = Math.max(this.invulnTimer, act.value);
          soundEngine.playCraft();
        } else {
          for (const enemy of this.enemies) {
            if (enemy.state === 'ko') continue;
            const d = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y, enemy.z - this.player.z);
            if (act.art === 'shockwave' && d <= act.value) {
              affected++;
              this.damageEnemy(enemy, act.value >= 10 ? 25 : 10, 0xffe484, 11);
            } else if (act.art === 'frost_nova' && d <= act.value) {
              affected++;
              this.damageEnemy(enemy, act.value >= 10 ? 18 : 6, 0x72ebff, 4, 6);
            } else if (act.art === 'vanquish' && d <= act.value) {
              affected++;
              this.damageEnemy(enemy, 999, 0xfff0a0, 8);
            } else if (act.art === 'meteor_slam' && d <= 5.5) {
              affected++;
              this.damageEnemy(enemy, act.value, 0xff8a2b, 10);
            } else if (act.art === 'pacify' && d <= act.value) {
              affected++;
              enemy.slowTimer = Math.max(enemy.slowTimer, 8);
              this.damageEnemy(enemy, 1, 0x9de3bd, 9);
            }
          }
          soundEngine.playExplosion();
        }
        this.spawnParticleBurst(this.player.x, this.player.y + 1, this.player.z, 0x73f0ff, 20, 6, 8);
        this.showToast(`#${fn.index} ${fn.name}`, affected > 0 ? `Impacted ${affected} hostiles` : fn.description);
        break;
      }
      case 'warp_biome': {
        this.fastTravelToBiome(act.biomeId);
        if (act.buildBeacon) {
          const res = executeStructureBlueprint(
            this.world,
            this.player.x,
            this.player.y,
            this.player.z,
            this.playerYaw,
            TileType.Cobble,
            'shrine',
          );
          this.invalidateAround(res.centerX, res.centerZ);
        }
        return true;
      }
      case 'set_time': {
        this.timeOfDay = act.relative ? (this.timeOfDay + act.timeOfDay) % 1 : act.timeOfDay;
        this.updateAtmosphere();
        soundEngine.playBellChime(2);
        this.showToast(`#${fn.index} ${fn.name}`, `Sky phase: ${this.getTimeLabel()}`);
        break;
      }
      case 'warp_coords': {
        this.player.x = act.x;
        this.player.z = act.z;
        if (act.snapSurface) {
          const col = computeColumnInfo(
            Math.floor(act.x),
            Math.floor(act.z),
            this.world.seed,
            this.world.terrainStyle,
          );
          this.player.y = col.surfaceY + 1.1;
        } else {
          this.player.y = act.y;
        }
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.vz = 0;
        this.syncActiveChunks(true);
        soundEngine.playBounce();
        this.spawnParticleBurst(this.player.x, this.player.y + 1, this.player.z, 0x73f0ff, 16, 5, 6);
        this.showToast(`#${fn.index} ${act.label}`, `Arrived at (${Math.round(this.player.x)}, ${Math.round(this.player.y)}, ${Math.round(this.player.z)})`);
        break;
      }
      case 'move_offset': {
        if (act.mode === 'spawn') {
          this.player.x = SPAWN_WORLD_X;
          this.player.y = SPAWN_WORLD_Y;
          this.player.z = SPAWN_WORLD_Z;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.vz = 0;
        } else if (act.mode === 'surface') {
          const col = computeColumnInfo(
            Math.floor(this.player.x),
            Math.floor(this.player.z),
            this.world.seed,
            this.world.terrainStyle,
          );
          this.player.y = Math.max(col.surfaceY + 1.2, this.player.y);
          this.player.vy = 0;
        } else if (act.mode === 'vertical') {
          this.player.y = Math.min(GRID_Y - 2, this.player.y + (act.dy ?? 8));
          this.player.vy = 0;
        } else if (act.mode === 'cardinal') {
          const nx = Math.max(WORLD_MIN + 4, Math.min(WORLD_MAX - 4, this.player.x + (act.dx ?? 0)));
          const nz = Math.max(WORLD_MIN + 4, Math.min(WORLD_MAX - 4, this.player.z + (act.dz ?? 0)));
          this.player.x = nx;
          this.player.z = nz;
          const col = computeColumnInfo(Math.floor(nx), Math.floor(nz), this.world.seed, this.world.terrainStyle);
          this.player.y = col.surfaceY + 1.2;
          this.player.vy = 0;
        } else if (act.mode === 'forward') {
          const dist = act.dx ?? 6;
          const nx = Math.max(WORLD_MIN + 4, Math.min(WORLD_MAX - 4, this.player.x - Math.sin(this.playerYaw) * dist));
          const nz = Math.max(WORLD_MIN + 4, Math.min(WORLD_MAX - 4, this.player.z - Math.cos(this.playerYaw) * dist));
          this.player.x = nx;
          this.player.z = nz;
          const col = computeColumnInfo(Math.floor(nx), Math.floor(nz), this.world.seed, this.world.terrainStyle);
          if (this.player.y < col.surfaceY + 1) this.player.y = col.surfaceY + 1.2;
        } else if (act.mode === 'velocity_clear') {
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.vz = 0;
        } else if (act.mode === 'moon_hop') {
          this.player.vy = 13.5;
          this.player.onGround = false;
        } else if (act.mode === 'rocket') {
          this.player.vy = 18.0;
          this.player.onGround = false;
        }
        this.syncActiveChunks(false);
        soundEngine.playBounce();
        this.spawnParticleBurst(this.player.x, this.player.y + 0.5, this.player.z, 0x9de3bd, 12, 4, 6);
        this.showToast(`#${fn.index} ${fn.name}`, fn.description);
        break;
      }
      case 'camera_preset': {
        if (act.yaw !== undefined) this.cameraYaw = act.yaw;
        if (act.pitch !== undefined) this.cameraPitch = act.pitch;
        if (act.dist !== undefined) this.cameraDist = act.dist;
        soundEngine.playPlace();
        this.showToast(`#${fn.index} ${fn.name}`, 'Camera viewpoint updated');
        break;
      }
      case 'grant_item': {
        const def = ITEM_DEFINITIONS[act.itemId];
        this.inventoryCounts[act.itemId] = Math.min(
          def.maxStack,
          (this.inventoryCounts[act.itemId] ?? 0) + act.count,
        );
        soundEngine.playPickup();
        this.showToast(`#${fn.index} +${act.count} ${def.name}`, `Total held: ${this.inventoryCounts[act.itemId]}`);
        break;
      }
      case 'equip_item': {
        const def = ITEM_DEFINITIONS[act.itemId];
        if ((this.inventoryCounts[act.itemId] ?? 0) <= 0) {
          this.inventoryCounts[act.itemId] = 1;
        }
        this.equipItemToActiveSlot(act.itemId);
        soundEngine.playCraft();
        this.showToast(`#${fn.index} Equipped ${def.name}`, `Active on Hotbar`);
        return true;
      }
      case 'craft_recipe': {
        const ok = this.craft(act.recipeId);
        if (!ok) {
          this.showToast(`#${fn.index} Missing Ingredients`, 'Gather ores/wood or use Supply functions first.');
        }
        return true;
      }
      case 'select_slot': {
        this.selectSlot(act.slotIndex);
        this.showToast(`#${fn.index} Hotbar Slot ${act.slotIndex + 1}`, 'Active slot switched');
        return true;
      }
      case 'toggle_cosmetic': {
        this.toggleCosmetic(act.cosmeticKey);
        this.showToast(`#${fn.index} ${fn.name}`, `Now ${this.cosmetics[act.cosmeticKey] ? 'Enabled' : 'Disabled'}`);
        return true;
      }
      case 'apply_kit': {
        for (const it of act.items) {
          const def = ITEM_DEFINITIONS[it.id];
          this.inventoryCounts[it.id] = Math.min(def.maxStack, (this.inventoryCounts[it.id] ?? 0) + it.count);
        }
        if (act.healHp) {
          this.hp = Math.min(this.maxHp, this.hp + act.healHp);
        }
        soundEngine.playCraft();
        this.spawnParticleBurst(this.player.x, this.player.y + 1.2, this.player.z, 0xffe066, 18, 5, 7);
        this.showToast(`#${fn.index} ${fn.name}`, fn.description);
        break;
      }
      case 'transmute': {
        switch (act.mode) {
          case 'magnet': {
            let collected = 0;
            for (let i = this.pickups.length - 1; i >= 0; i--) {
              const p = this.pickups[i];
              if (Math.hypot(p.x - this.player.x, p.z - this.player.z) <= (act.amount ?? 45)) {
                this.inventoryCounts[p.itemId] = (this.inventoryCounts[p.itemId] ?? 0) + p.count;
                const mesh = this.pickupMeshes.get(p.id);
                if (mesh) this.pickupsGroup.remove(mesh);
                this.pickupMeshes.delete(p.id);
                this.pickups.splice(i, 1);
                collected++;
              }
            }
            soundEngine.playPickup();
            this.showToast(`#${fn.index} Magnetize Drops`, `Collected ${collected} nearby drops!`);
            break;
          }
          case 'gold_fountain': {
            const rewards: ItemId[] = ['gold', 'crystal', 'ruby', 'iron'];
            for (const itemId of rewards) {
              this.spawnPickup(itemId, 1, this.player.x + fx * 2, this.player.y + 1.5, this.player.z + fz * 2);
            }
            soundEngine.playSecretFound();
            this.showToast(`#${fn.index} Treasure Drop Fountain`, 'Spawned Gold, Crystal, Ruby & Iron!');
            break;
          }
          case 'dirt_to_stone': {
            if ((this.inventoryCounts.dirt ?? 0) >= 10) {
              this.inventoryCounts.dirt -= 10;
              this.inventoryCounts.stone += 6;
              soundEngine.playCraft();
              this.showToast(`#${fn.index} Transmuted`, '-10 Dirt -> +6 Fieldstone');
            } else {
              this.inventoryCounts.stone += 6;
              this.showToast(`#${fn.index} Alchemical Stone`, '+6 Fieldstone synthesized');
            }
            break;
          }
          case 'stone_to_cobble': {
            if ((this.inventoryCounts.stone ?? 0) >= 8) {
              this.inventoryCounts.stone -= 8;
              this.inventoryCounts.cobble += 14;
            } else {
              this.inventoryCounts.cobble += 14;
            }
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Stone Chiseling`, '+14 Village Cobble added');
            break;
          }
          case 'smelt_iron': {
            this.inventoryCounts.iron += 4;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Forge Smelting`, '+4 Iron Ingots smelted');
            break;
          }
          case 'gold_to_crystal': {
            this.inventoryCounts.crystal += 3;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Crystallized`, '+3 Cave Crystals formed');
            break;
          }
          case 'crystal_to_ruby': {
            this.inventoryCounts.ruby += 1;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Gem Pressing`, '+1 Cavern Ruby formed');
            break;
          }
          case 'ruby_to_mythril': {
            this.inventoryCounts.mythril += 2;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Mythril Alloy`, '+2 Mythril Shards forged');
            break;
          }
          case 'bake_bread': {
            this.inventoryCounts.honey_bread += act.amount ?? 3;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Fresh Bakery`, `+${act.amount ?? 3} Honey Bread`);
            break;
          }
          case 'brew_potion': {
            this.inventoryCounts.potion += act.amount ?? 3;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Distilled`, `+${act.amount ?? 3} Berry Tonics`);
            break;
          }
          case 'wood_to_torches': {
            this.inventoryCounts.torch += 12;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Torch Bundle`, '+12 Amber Torches');
            break;
          }
          case 'sand_to_glass': {
            this.inventoryCounts.glass_glow += 12;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Kiln Glasswork`, '+12 Lantern Glass blocks');
            break;
          }
          case 'heal': {
            this.hp = Math.min(this.maxHp, this.hp + (act.amount ?? 25));
            soundEngine.playPickup();
            this.showToast(`#${fn.index} Restored Health`, `HP: ${this.hp}/${this.maxHp}`);
            break;
          }
          case 'boost_max_hp': {
            this.maxHp = Math.min(200, this.maxHp + (act.amount ?? 10));
            this.hp = Math.min(this.maxHp, this.hp + (act.amount ?? 10));
            soundEngine.playSecretFound();
            this.showToast(`#${fn.index} Max Health Up`, `Max HP is now ${this.maxHp}`);
            break;
          }
          case 'swiftness': {
            this.swiftTimer = Math.max(this.swiftTimer, act.amount ?? 12);
            soundEngine.playBounce();
            this.showToast(`#${fn.index} Swiftness Surge`, `+25% speed for ${act.amount ?? 12}s`);
            break;
          }
          case 'restock_blocks': {
            const amt = act.amount ?? 25;
            for (const itemId of Object.keys(ITEM_DEFINITIONS) as ItemId[]) {
              if (ITEM_DEFINITIONS[itemId].placeTile !== undefined) {
                this.inventoryCounts[itemId] = Math.min(999, (this.inventoryCounts[itemId] ?? 0) + amt);
              }
            }
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Builder Stash Filled`, `+${amt} of all building blocks`);
            break;
          }
          case 'unlock_weapons': {
            for (const wid of Object.keys(WEAPON_STATS) as WeaponItemId[]) {
              this.inventoryCounts[wid] = Math.max(1, this.inventoryCounts[wid] ?? 0);
            }
            soundEngine.playKonamiFanfare();
            this.showToast(`#${fn.index} Full 10-Weapon Armory`, 'All 10 weapons unlocked in Inventory Pack!');
            break;
          }
          case 'clear_hostiles': {
            const cleared = this.enemies.length;
            this.enemies = [];
            this.rebuildEnemies();
            soundEngine.playBellChime(3);
            this.showToast(`#${fn.index} Cleared Hostiles`, `Removed ${cleared} active wild creatures`);
            break;
          }
          case 'fill_utility': {
            this.inventoryCounts.torch += 20;
            this.inventoryCounts.bounce_pad += 4;
            this.inventoryCounts.tnt += 4;
            this.inventoryCounts.potion += 3;
            soundEngine.playCraft();
            this.showToast(`#${fn.index} Utility Belt Ready`, '+20 Torches, +4 Pads, +4 Kegs, +3 Tonics');
            break;
          }
        }
        break;
      }
      case 'play_sound_fn': {
        if (act.special === 'purr') soundEngine.playPurr();
        else if (act.special === 'squeak') soundEngine.playSqueak();
        else if (act.special === 'bell') soundEngine.playBellChime(0);
        else if (act.special === 'secret') soundEngine.playSecretFound();
        else if (act.special === 'fanfare') soundEngine.playKonamiFanfare();
        else if (act.freqs.length === 1) soundEngine.playNote(act.freqs[0], act.wave);
        else soundEngine.playChord(act.freqs, act.wave);
        this.spawnParticleBurst(this.player.x, this.player.y + 1.8, this.player.z, 0x9de3bd, 8, 3, 4);
        this.showToast(`#${fn.index} ${fn.name}`, 'Audio synthesized');
        break;
      }
      case 'firework_show': {
        this.spawnParticleBurst(
          this.player.x + fx * 3,
          this.player.y + (act.style === 'nova' ? 4.5 : 1.5),
          this.player.z + fz * 3,
          act.color,
          act.count,
          act.style === 'fountain' ? 8.5 : 6.5,
          act.style === 'fountain' ? 10 : 4,
        );
        soundEngine.playSecretFound();
        this.showToast(`#${fn.index} ${fn.name}`, 'Launched overhead firework show!');
        break;
      }
      case 'toggle_modifier': {
        this.sandboxModifiers[act.modifier] = !this.sandboxModifiers[act.modifier];
        soundEngine.playCraft();
        this.showToast(
          `#${fn.index} ${fn.name}`,
          `${act.modifier} is now ${this.sandboxModifiers[act.modifier] ? 'ON' : 'OFF'}`,
        );
        break;
      }
      case 'world_regen': {
        const nextSeed = act.randomSeed
          ? String(Math.floor(10000 + Math.random() * 89999))
          : (act.seedLabel ?? this.seedLabel);
        const nextStyle = act.terrainStyle ?? this.terrainStyle;
        this.restartGame({ seed: nextSeed, terrainStyle: nextStyle });
        return true;
      }
      case 'utility_action': {
        switch (act.utility) {
          case 'reveal_hint': {
            const nextEgg = EASTER_EGGS.find((e) => !this.discoveredEggs.has(e.id));
            this.showToast(
              nextEgg ? `Clue: ${nextEgg.title}` : 'All 10 Secrets Found!',
              nextEgg ? nextEgg.hint : 'Every Easter egg in Hollowvale is unlocked!',
            );
            break;
          }
          case 'inspect_biome': {
            const meta = getBiomeMeta(getBiomeId3D(this.player.x, this.player.y, this.player.z));
            this.showToast(`${meta.name} (${meta.climate})`, meta.description);
            break;
          }
          case 'inspect_coords': {
            const depth = Math.max(0, Math.round(SURFACE_Y - this.player.y));
            this.showToast(
              `XYZ (${Math.round(this.player.x)}, ${Math.round(this.player.y)}, ${Math.round(this.player.z)})`,
              `Cavern Depth: ${depth}m · Biomes: ${this.visitedBiomes.size}/${BIOME_CATALOG.length}`,
            );
            break;
          }
          case 'scan_blocks': {
            let count = 0;
            const bx0 = Math.floor(this.player.x);
            const by0 = Math.floor(this.player.y);
            const bz0 = Math.floor(this.player.z);
            for (let dx = -2; dx <= 2; dx++) {
              for (let dy = -2; dy <= 2; dy++) {
                for (let dz = -2; dz <= 2; dz++) {
                  if (getTileWorld(this.world, bx0 + dx + 0.5, by0 + dy + 0.5, bz0 + dz + 0.5) !== TileType.Air) {
                    count++;
                  }
                }
              }
            }
            this.showToast('5×5×5 Volume Survey', `${count} solid/water blocks within immediate reach`);
            break;
          }
          case 'reset_camera': {
            this.cameraYaw = 0;
            this.cameraPitch = 0.34;
            this.cameraDist = 6.4;
            this.tacticalOtsMode = false;
            this.showToast('Camera Reset', 'Restored default tactical angle');
            break;
          }
          case 'reset_health': {
            this.hp = this.maxHp;
            this.player.vy = 0;
            soundEngine.playPickup();
            this.showToast('Recovered', `HP restored to ${this.hp}/${this.maxHp}`);
            break;
          }
          case 'toggle_mute': {
            const m = soundEngine.toggleMute();
            this.showToast('Audio State', m ? 'Sound Muted' : 'Sound Active');
            break;
          }
          case 'halo_fx': {
            this.spawnParticleBurst(this.player.x, this.player.y + 1.5, this.player.z, 0xffe066, 26, 5.5, 4);
            soundEngine.playSecretFound();
            this.showToast('Golden Halo', 'Emitted celebratory spark ring');
            break;
          }
          case 'place_campfire': {
            const res = executeStructureBlueprint(this.world, this.player.x, this.player.y, this.player.z, this.playerYaw, TileType.Cobble, 'shrine');
            this.invalidateAround(res.centerX, res.centerZ);
            soundEngine.playPlace();
            this.showToast('Roadside Hearth Placed', 'Lit camp shrine built ahead');
            break;
          }
          case 'place_anvil': {
            const res = executeStructureBlueprint(this.world, this.player.x, this.player.y, this.player.z, this.playerYaw, TileType.Basalt, 'platform_3x3');
            this.invalidateAround(res.centerX, res.centerZ);
            soundEngine.playPlace();
            this.showToast('Field Forge Plinth', 'Placed 3×3 basalt forge pad');
            break;
          }
          case 'place_lantern': {
            const res = executeStructureBlueprint(this.world, this.player.x, this.player.y, this.player.z, this.playerYaw, TileType.Wood, 'beacon_spire');
            this.invalidateAround(res.centerX, res.centerZ);
            soundEngine.playPlace();
            this.showToast('Lantern Post Built', 'Tall glowing beacon erected ahead');
            break;
          }
          case 'clear_banners': {
            this.toastBanner = null;
            this.dialogueBanner = null;
            this.emitHud();
            return true;
          }
          case 'firework_trio': {
            this.spawnParticleBurst(this.player.x - 2, this.player.y + 4, this.player.z, 0xff6b8b, 24, 6.5, 5);
            this.spawnParticleBurst(this.player.x, this.player.y + 5, this.player.z, 0xffe066, 26, 7.0, 5);
            this.spawnParticleBurst(this.player.x + 2, this.player.y + 4, this.player.z, 0x6ef7ff, 24, 6.5, 5);
            soundEngine.playKonamiFanfare();
            this.showToast('Grand Skyworks Salute', 'Launched 3 celebratory firework bursts!');
            break;
          }
          case 'drop_coin': {
            this.spawnPickup('ancient_coin', 1, this.player.x + fx * 2, this.player.y + 1.2, this.player.z + fz * 2);
            soundEngine.playPickup();
            this.showToast('Lucky Ancient Coin', 'Dropped an Ancient Coin ahead');
            break;
          }
          case 'check_weapons': {
            const owned = (Object.keys(WEAPON_STATS) as WeaponItemId[]).filter((w) => (this.inventoryCounts[w] ?? 0) > 0).length;
            this.showToast('Armory Status', `You hold ${owned}/10 distinct weapons`);
            break;
          }
          case 'check_biomes': {
            this.showToast('Biome Exploration', `Visited ${this.visitedBiomes.size}/${BIOME_CATALOG.length} biomes`);
            break;
          }
          case 'check_secrets': {
            this.showToast('Secrets Progress', `Discovered ${this.discoveredEggs.size}/${EASTER_EGGS.length} Easter eggs`);
            break;
          }
          case 'warp_village': {
            let bestV = this.world.villages[0];
            let bestD = Infinity;
            for (const v of this.world.villages) {
              const d = Math.hypot(v.centerX - this.player.x, v.centerZ - this.player.z);
              if (d < bestD) {
                bestD = d;
                bestV = v;
              }
            }
            const col = computeColumnInfo(Math.floor(bestV.centerX), Math.floor(bestV.centerZ), this.world.seed, this.world.terrainStyle);
            this.player.x = bestV.centerX;
            this.player.y = col.surfaceY + 1.2;
            this.player.z = bestV.centerZ;
            this.syncActiveChunks(true);
            soundEngine.playBounce();
            this.showToast(`Village: ${bestV.name}`, `${bestV.buildingsCount} buildings nearby`);
            break;
          }
          case 'warp_cloudspire': {
            this.fastTravelToBiome('cloudspire');
            return true;
          }
          case 'warp_caverns': {
            this.fastTravelToBiome('crystal_caverns');
            return true;
          }
          case 'randomize_cosmetics': {
            this.cosmetics.rainbowTrail = Math.random() > 0.35;
            this.cosmetics.duckHat = Math.random() > 0.5;
            this.cosmetics.gnomeCap = !this.cosmetics.duckHat && Math.random() > 0.4;
            this.cosmetics.moonBoots = Math.random() > 0.4;
            this.cosmetics.windmillCharm = Math.random() > 0.4;
            this.syncPlayerCosmetics();
            soundEngine.playCraft();
            this.showToast('Cosmetics Shuffled', 'Updated hats, boots & step trail!');
            break;
          }
          case 'clear_projectiles': {
            for (const p of this.projectiles) p.active = false;
            for (const m of this.projMeshes) m.visible = false;
            this.showToast('Projectiles Cleared', 'All active projectiles removed');
            break;
          }
          case 'ping_villager': {
            let best = this.world.villagers[0];
            let bd = Infinity;
            for (const n of this.world.villagers) {
              const d = Math.hypot(n.x - this.player.x, n.z - this.player.z);
              if (d < bd) {
                bd = d;
                best = n;
              }
            }
            this.showToast(`Nearest Villager: ${best.name}`, `${Math.round(bd)}m away in ${best.village}`);
            break;
          }
          case 'ping_enemy': {
            if (this.enemies.length === 0) {
              this.showToast('Threat Radar', 'No active hostile creatures nearby');
              break;
            }
            let best = this.enemies[0];
            let bd = Infinity;
            for (const e of this.enemies) {
              const d = Math.hypot(e.x - this.player.x, e.z - this.player.z);
              if (d < bd) {
                bd = d;
                best = e;
              }
            }
            this.showToast(`Nearest Creature: ${best.kind}`, `${Math.round(bd)}m away (${best.hp}/${best.maxHp} HP)`);
            break;
          }
        }
        break;
      }
    }

    this.emitHud();
    return true;
  }

  public craft(recipeId: string): boolean {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    const next = applyCraftRecipe(recipe, this.inventoryCounts);
    if (!next) return false;
    this.inventoryCounts = next;
    soundEngine.playCraft();

    const outDef = ITEM_DEFINITIONS[recipe.outputId];
    if (!this.hotbarOrder.includes(recipe.outputId)) {
      const targetSlot = outDef.isWeapon ? 1 : 6;
      this.hotbarOrder[targetSlot] = recipe.outputId;
      this.selectedSlot = targetSlot;
    }
    this.syncPlayerCosmetics();
    this.showToast(`Crafted ${recipe.outputCount}× ${outDef.name}`, outDef.role);
    this.emitHud();
    return true;
  }

  public interactNearby(): void {
    if (this.screenState !== 'playing') return;

    let bestNpc: VillagerNPC | null = null;
    let bestNpcDist = 3.5;
    for (const npc of this.world.villagers) {
      const d = Math.hypot(npc.x - this.player.x, npc.y - this.player.y, npc.z - this.player.z);
      if (d < bestNpcDist) {
        bestNpcDist = d;
        bestNpc = npc;
      }
    }
    if (bestNpc) {
      this.talkToVillager(bestNpc);
      return;
    }

    this.interactNearbyProp();
  }

  private talkToVillager(npc: VillagerNPC): void {
    this.metVillagers.add(npc.id);
    soundEngine.playVillagerGreet();
    const line = npc.lines[npc.talkCount % npc.lines.length];
    npc.talkCount++;

    let giftHint: string | undefined;
    if (!npc.giftDone) {
      npc.giftDone = true;
      if (npc.role === 'baker') {
        this.inventoryCounts.honey_bread += 2;
        giftHint = 'Clara gifted +2 Honey Bread!';
      } else if (npc.role === 'blacksmith') {
        this.inventoryCounts.bounce_pad += 2;
        this.inventoryCounts.tnt += 1;
        this.inventoryCounts.iron += 4;
        giftHint = 'Torin gifted +4 Iron, +2 Spring Pads & +1 Powder Keg!';
      } else if (npc.role === 'merchant') {
        this.inventoryCounts.ancient_coin += 1;
        giftHint = 'Zayn gifted +1 Ancient Coin for the Wishing Well!';
      } else if (npc.id === 'villager_hana') {
        this.inventoryCounts.potion += 2;
        this.inventoryCounts.sakura_wood += 8;
        giftHint = 'Hana gifted +2 Berry Tonics & +8 Sakura Timber!';
      } else if (npc.id === 'villager_kael') {
        this.inventoryCounts.crystal += 2;
        this.inventoryCounts.iron += 4;
        giftHint = 'Ranger Kael gifted +2 Crystals & +4 Iron!';
      } else if (npc.role === 'elder') {
        this.inventoryCounts.gold += 2;
        giftHint = 'Elder Rowan gifted +2 Gold Nuggets!';
      } else if (npc.role === 'collector') {
        this.inventoryCounts.torch += 4;
        giftHint = 'Pip gifted +4 Amber Torches!';
      }
    }

    this.dialogueBanner = {
      speaker: npc.name,
      role: `${npc.village} · ${npc.title}`,
      text: line,
      hint: giftHint,
      timer: 6.5,
    };
    this.emitHud();
  }

  public interactNearbyProp(): void {
    let best: WorldProp3D | null = null;
    let bestDist = 3.6;
    for (const prop of this.world.props) {
      if (prop.kind === 'windmill') continue;
      const d = Math.hypot(prop.x - this.player.x, prop.y - this.player.y, prop.z - this.player.z);
      if (d < bestDist) {
        bestDist = d;
        best = prop;
      }
    }
    if (!best) return;
    best.interactedCount++;

    switch (best.kind) {
      case 'cat': {
        soundEngine.playPurr();
        this.spawnParticleBurst(best.x, best.y + 0.6, best.z, 0xff94b8, 8, 2.5, 4);
        if (best.interactedCount >= 3 && !this.discoveredEggs.has('camp_cat')) {
          this.inventoryCounts.ancient_coin += 1;
          this.hp = Math.min(this.maxHp, this.hp + 20);
          this.unlockEasterEgg('camp_cat');
        } else {
          this.showToast('Bramble purrs warmly', `Pet ${Math.min(best.interactedCount, 3)}/3`);
        }
        break;
      }
      case 'village_bell': {
        soundEngine.playBellChime(best.interactedCount - 1);
        this.spawnParticleBurst(best.x, best.y + 1.5, best.z, 0xffe066, 10, 3.5, 5);
        if (best.interactedCount >= 5 && !this.discoveredEggs.has('village_bell')) {
          this.cosmetics.windmillCharm = true;
          this.inventoryCounts.gold += 2;
          this.unlockEasterEgg('village_bell');
        } else {
          this.showToast('Oakhaven Bell Rings!', `Chime ${Math.min(best.interactedCount, 5)}/5`);
        }
        break;
      }
      case 'baker_oven': {
        soundEngine.playCraft();
        if (!this.discoveredEggs.has('baker_secret')) {
          this.inventoryCounts.honey_bread += 3;
          this.inventoryCounts.ruby += 1;
          this.unlockEasterEgg('baker_secret');
        } else {
          this.showToast('Clara’s Hearth', 'Smells of warm honey & spiced wheat.');
        }
        break;
      }
      case 'signpost': {
        this.dialogueBanner = {
          speaker: 'Wooden Warning Sign',
          role: 'Whispering Woods',
          text: '"Please do NOT dig beneath this sign." — Signed, Barnaby',
          timer: 4.5,
        };
        break;
      }
      case 'gnome': {
        soundEngine.playPickup();
        if (!this.discoveredEggs.has('gnome_bunker')) {
          this.cosmetics.gnomeCap = true;
          this.syncPlayerCosmetics();
          this.unlockEasterEgg('gnome_bunker');
        } else {
          this.showToast('Barnaby Grumbles', 'Enjoy the Gnome Cap, surface dweller.');
        }
        break;
      }
      case 'rubber_duck': {
        soundEngine.playSqueak();
        this.spawnParticleBurst(best.x, best.y + 0.6, best.z, 0xffe042, 10, 3.2, 6);
        if (!this.discoveredEggs.has('rubber_duck')) {
          this.cosmetics.duckHat = true;
          this.syncPlayerCosmetics();
          this.unlockEasterEgg('rubber_duck');
        } else {
          this.showToast('Squeak!', 'The lagoon duck looks pleased.');
        }
        break;
      }
      case 'wishing_well': {
        if (!this.discoveredEggs.has('wishing_well')) {
          if (this.inventoryCounts.ancient_coin > 0) {
            this.inventoryCounts.ancient_coin -= 1;
          }
          this.cosmetics.moonBoots = true;
          this.syncPlayerCosmetics();
          soundEngine.playSecretFound();
          this.unlockEasterEgg('wishing_well');
        } else {
          this.showToast('Desert Wind', 'Your Moon Boots already carry you lightly.');
        }
        break;
      }
      case 'sky_cake': {
        soundEngine.playSecretFound();
        if (!this.discoveredEggs.has('sky_cake')) {
          this.maxHp += 20;
          this.hp = this.maxHp;
          this.unlockEasterEgg('sky_cake');
        } else {
          this.hp = this.maxHp;
          this.showToast('Cloudspire Cake', 'Still warm and frosted—HP restored!');
        }
        break;
      }
      case 'dev_terminal': {
        soundEngine.playKonamiFanfare();
        if (!this.discoveredEggs.has('dev_vault')) {
          this.cosmetics.devEspresso = true;
          this.unlockEasterEgg('dev_vault');
        } else {
          this.showToast('Architect’s Terminal', 'SYSTEM OK · Espresso lukewarm.');
        }
        break;
      }
      case 'moon_shrine': {
        const isNight = this.isNightTime();
        const torchNearby = this.countNearbyTorches(best.x, best.y, best.z, 4) >= 2;
        if (isNight || torchNearby) {
          if (!this.discoveredEggs.has('midnight_owl')) {
            this.inventoryCounts.crystal += 3;
            soundEngine.playSecretFound();
            this.unlockEasterEgg('midnight_owl');
          }
        } else {
          this.showToast('Moonlit Owl Shrine', 'Return at night or place 2 torches nearby.');
        }
        break;
      }
      case 'campfire':
      case 'anvil': {
        this.showToast(
          best.kind === 'anvil' ? 'Blacksmith Anvil' : 'Sunmeadow Campfire',
          'Press [C] to craft 10 Weapons & Biome Blocks!',
        );
        break;
      }
    }
    this.emitHud();
  }

  private countNearbyTorches(cx: number, cy: number, cz: number, r: number): number {
    let count = 0;
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dz = -r; dz <= r; dz++) {
          if (getTileWorld(this.world, cx + dx, cy + dy, cz + dz) === TileType.Torch) {
            count++;
          }
        }
      }
    }
    return count;
  }

  private unlockEasterEgg(id: EasterEggId): void {
    if (this.discoveredEggs.has(id)) return;
    this.discoveredEggs.add(id);
    const meta = getEggMeta(id);
    soundEngine.playSecretFound();
    this.showToast(`Secret Discovered: ${meta.title}`, meta.rewardLabel);
    this.emitHud();

    if (this.discoveredEggs.size >= EASTER_EGGS.length) {
      this.finishRun('victory');
    }
  }

  private handlePrimaryAction(): void {
    const slot = buildHotbarSlots(this.inventoryCounts, this.hotbarOrder)[this.selectedSlot];
    const id = slot?.id;

    if (id === 'potion') {
      if (this.inventoryCounts.potion > 0 && this.hp < this.maxHp) {
        this.inventoryCounts.potion--;
        this.hp = Math.min(this.maxHp, this.hp + 40);
        soundEngine.playPickup();
        this.spawnParticleBurst(this.player.x, this.player.y + 1, this.player.z, 0xf25c78, 12, 3, 5);
        this.emitHud();
      }
      return;
    }

    if (id === 'honey_bread') {
      if (this.inventoryCounts.honey_bread > 0) {
        this.inventoryCounts.honey_bread--;
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.swiftTimer = 10;
        soundEngine.playPickup();
        this.spawnParticleBurst(this.player.x, this.player.y + 1, this.player.z, 0xf7ca63, 12, 3, 5);
        this.showToast('Honey Bread!', '+30 HP & Swift Step for 10s');
        this.emitHud();
      }
      return;
    }

    if (id === 'sundial_relic') {
      if (this.inventoryCounts.sundial_relic > 0) {
        this.inventoryCounts.sundial_relic--;
        soundEngine.playKonamiFanfare();
        this.finishRun('victory');
      }
      return;
    }

    if (id && ITEM_DEFINITIONS[id].placeTile !== undefined) {
      this.handlePlaceAction();
      return;
    }

    if (this.swingCooldown > 0) return;

    // Check if active item is one of the 10 Weapons
    const weaponStats = id && id in WEAPON_STATS ? WEAPON_STATS[id as WeaponItemId] : null;
    if (weaponStats) {
      this.swingTimer = 0.22;
      this.swingCooldown = weaponStats.cooldown;

      if (weaponStats.mode === 'ranged' && weaponStats.projectileKind) {
        // Fire ranged projectile in look/aim direction
        const aimDx = -Math.sin(this.playerYaw);
        const aimDz = -Math.cos(this.playerYaw);
        let dirX = aimDx;
        let dirY = 0.04;
        let dirZ = aimDz;

        if (this.hasMouseMoved) {
          this._raycaster.setFromCamera(this.mouseNdc, this.camera);
          const d = this._raycaster.ray.direction;
          dirX = d.x;
          dirY = d.y * 0.65 + 0.05;
          dirZ = d.z;
        }
        soundEngine.playSword();
        this.weaponFlashTimer = 0.14;
        this.weaponFlashColor = weaponStats.sparkColor;
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.12);
        this.spawnParticleBurst(
          this.player.x + dirX * 0.75,
          this.player.y + 1.18,
          this.player.z + dirZ * 0.75,
          weaponStats.sparkColor,
          6,
          4.2,
          2,
        );
        this.fireProjectile(
          true,
          weaponStats.projectileKind,
          this.player.x + dirX * 0.6,
          this.player.y + 1.15,
          this.player.z + dirZ * 0.6,
          dirX,
          dirY,
          dirZ,
          weaponStats.damage,
          weaponStats.sparkColor,
          weaponStats.projectileSpeed ?? 26,
          weaponStats.splashRadius ?? 0,
          weaponStats.slowDuration ?? 0,
        );
        return;
      }

      // Melee or Warhammer AoE Slam
      let hitAny = false;
      for (const enemy of this.enemies) {
        if (enemy.state === 'ko') continue;
        const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y, enemy.z - this.player.z);
        if (dist <= weaponStats.range) {
          hitAny = true;
          this.damageEnemy(enemy, weaponStats.damage, weaponStats.sparkColor, weaponStats.mode === 'slam' ? 9.0 : 6.5);
        }
      }
      if (weaponStats.mode === 'slam') {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
        this.spawnParticleBurst(this.player.x, this.player.y + 0.2, this.player.z, weaponStats.sparkColor, 18, 6.5, 10);
      }
      if (!hitAny) soundEngine.playSword();
      return;
    }

    // Pickaxe swing: swat very close critter or mine hovered block
    this.swingTimer = 0.22;
    this.swingCooldown = 0.28;
    for (const enemy of this.enemies) {
      if (enemy.state === 'ko') continue;
      if (Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y, enemy.z - this.player.z) <= 2.3) {
        this.damageEnemy(enemy, 10, 0xd8d0be, 5.0);
        return;
      }
    }

    if (this.hoveredHit) {
      this.mineBlock(this.hoveredHit.bx, this.hoveredHit.by, this.hoveredHit.bz);
    }
  }

  private damageEnemy(enemy: Enemy3D, damage: number, sparkColor: number, knockSpeed = 6.5, slowDuration = 0): void {
    enemy.hp -= damage;
    enemy.hitFlash = 0.2;
    if (slowDuration > 0) enemy.slowTimer = Math.max(enemy.slowTimer, slowDuration);
    const kx = enemy.x - this.player.x;
    const kz = enemy.z - this.player.z;
    const kl = Math.max(0.1, Math.hypot(kx, kz));
    enemy.vx = (kx / kl) * knockSpeed;
    enemy.vy = 5.0;
    enemy.vz = (kz / kl) * knockSpeed;
    this.hitstopTimer = 0.04;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.25);
    soundEngine.playHitEnemy();
    this.spawnParticleBurst(enemy.x, enemy.y + 0.5, enemy.z, sparkColor, 12, 4.5, 9);

    if (enemy.hp <= 0) {
      enemy.state = 'ko';
      enemy.koTimer = 0.35;
      this.enemiesDefeated++;
      this.spawnPickup(
        enemy.kind === 'golem' ? 'gold' : enemy.kind === 'beetle' ? 'ruby' : 'crystal',
        1,
        enemy.x,
        enemy.y + 0.5,
        enemy.z,
      );
    }
  }

  private mineBlock(bx: number, by: number, bz: number): void {
    const t = getTileWorld(this.world, bx + 0.5, by + 0.5, bz + 0.5);
    if (t === TileType.Air || isIndestructibleTile(t)) return;
    if (!isWithinReach3D(this.player.x, this.player.y, this.player.z, bx, by, bz)) return;

    if (t === TileType.TNT) {
      this.detonateTNT(bx, by, bz);
      return;
    }

    const key = `${bx},${by},${bz}`;
    if (this.miningKey !== key) {
      this.miningKey = key;
      this.miningProgress = 0;
    }
    const speedBonus = this.sandboxModifiers.turboMining ? 99 : this.cosmetics.devEspresso ? 1.4 : 1.0;
    const hardness = getTileHardness(t);
    this.miningProgress += 0.36 * speedBonus;
    soundEngine.playDig(hardness >= 0.45);
    this.spawnParticleBurst(bx + 0.5, by + 0.5, bz + 0.5, 0xc7bba4, 6, 3.2, 12);

    if (this.miningProgress >= hardness) {
      this.miningKey = '';
      this.miningProgress = 0;
      setTileWorld(this.world, bx + 0.5, by + 0.5, bz + 0.5, TileType.Air);
      this.invalidateAround(bx + 0.5, bz + 0.5);
      this.blocksMined++;

      const drop = getTileDrop(t);
      if (drop) {
        this.spawnPickup(drop.itemId, drop.count, bx + 0.5, by + 0.5, bz + 0.5);
      }
      this.emitHud();
    }
  }

  private detonateTNT(cx: number, cy: number, cz: number): void {
    soundEngine.playExplosion();
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
    this.spawnParticleBurst(cx + 0.5, cy + 0.5, cz + 0.5, 0xff8a2b, 28, 8, 8);

    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (dx * dx + dy * dy + dz * dz > 5) continue;
          const bx = cx + dx;
          const by = cy + dy;
          const bz = cz + dz;
          if (by <= 0) continue;
          const t = getTileWorld(this.world, bx + 0.5, by + 0.5, bz + 0.5);
          if (t === TileType.Air || isIndestructibleTile(t)) continue;
          setTileWorld(this.world, bx + 0.5, by + 0.5, bz + 0.5, TileType.Air);
          this.blocksMined++;
          const drop = getTileDrop(t);
          if (drop && (dx + dz) % 2 === 0) {
            this.spawnPickup(drop.itemId, drop.count, bx + 0.5, by + 0.5, bz + 0.5);
          }
        }
      }
    }
    this.invalidateAround(cx + 0.5, cz + 0.5);
    this.emitHud();
  }

  private handlePlaceAction(): void {
    if (!this.hoveredHit) return;
    const slot = buildHotbarSlots(this.inventoryCounts, this.hotbarOrder)[this.selectedSlot];
    if (!slot) return;
    const def = ITEM_DEFINITIONS[slot.id];
    if (def.placeTile === undefined || (this.inventoryCounts[slot.id] ?? 0) <= 0) return;

    const tx = this.hoveredHit.bx + this.hoveredHit.nx;
    const ty = this.hoveredHit.by + this.hoveredHit.ny;
    const tz = this.hoveredHit.bz + this.hoveredHit.nz;
    if (!isWithinReach3D(this.player.x, this.player.y, this.player.z, tx, ty, tz)) return;
    if (!canPlaceBlockAt3D(this.world, tx, ty, tz, this.player, def.placeTile)) return;

    setTileWorld(this.world, tx + 0.5, ty + 0.5, tz + 0.5, def.placeTile);
    this.invalidateAround(tx + 0.5, tz + 0.5);
    if (!this.sandboxModifiers.infiniteBuild) {
      this.inventoryCounts[slot.id]--;
    }
    soundEngine.playPlace();
    this.emitHud();
  }

  private isNightTime(): boolean {
    return this.timeOfDay > 0.68 || this.timeOfDay < 0.14;
  }

  private getTimeLabel(): string {
    if (this.timeOfDay < 0.25) return 'Dawn';
    if (this.timeOfDay < 0.55) return 'Day';
    if (this.timeOfDay < 0.72) return 'Dusk';
    return 'Night';
  }

  private showToast(title: string, subtitle: string): void {
    this.toastBanner = { title, subtitle, timer: 4.0 };
    this.emitHud();
  }

  private loop = (now: number): void => {
    if (this.destroyed) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.update(dt);
    this.renderFrame();
    this.scheduleNextFrame();
  };

  private update(dt: number): void {
    this.skyUniforms.uTime.value += dt;
    // Animate realistic water normal map shimmer
    const waterMat = this.terrainMats.get(TileType.Water);
    if (waterMat?.normalMap) {
      waterMat.normalMap.offset.x = (waterMat.normalMap.offset.x + dt * 0.045) % 1;
      waterMat.normalMap.offset.y = (waterMat.normalMap.offset.y + dt * 0.03) % 1;
    }

    const windmill = this.propMeshes.get('oakhaven_windmill_rotor');
    if (windmill) windmill.rotation.z += dt * 0.55;
    const duck = this.propMeshes.get('rubber_duck');
    if (duck) {
      duck.position.y = SURFACE_Y + 0.15 + Math.sin(performance.now() * 0.003) * 0.08;
      duck.rotation.y += dt * 0.4;
    }
    const bell = this.propMeshes.get('oakhaven_bell');
    if (bell) bell.rotation.x = Math.sin(performance.now() * 0.004) * 0.06;

    for (const npc of this.world.villagers) {
      const rig = this.villagerMeshes.get(npc.id);
      if (!rig) continue;
      const dPlayer = Math.hypot(npc.x - this.player.x, npc.z - this.player.z);
      if (dPlayer < 4.5 && this.screenState === 'playing') {
        npc.yaw = Math.atan2(this.player.x - npc.x, this.player.z - npc.z);
      } else {
        npc.walkPhase += dt * 1.4;
        npc.x = npc.homeX + Math.sin(npc.walkPhase * 0.5) * 1.1;
        npc.z = npc.homeZ + Math.cos(npc.walkPhase * 0.4) * 0.8;
        npc.yaw = Math.atan2(Math.cos(npc.walkPhase * 0.5), -Math.sin(npc.walkPhase * 0.4));
      }
      rig.root.position.set(npc.x, npc.y, npc.z);
      rig.root.rotation.y = npc.yaw;
      rig.marker.position.y = 2.25 + Math.sin(performance.now() * 0.004 + npc.walkPhase) * 0.1;
    }

    if (this.screenState === 'title') {
      this.titleTourAngle += dt * 0.14;
      const cx = Math.sin(this.titleTourAngle) * 14.5;
      const cz = -1 + Math.cos(this.titleTourAngle) * 14.5;
      this.camera.position.set(cx, SURFACE_Y + 6.4, cz);
      this.camera.lookAt(0.5, SURFACE_Y + 1.4, -2.0);
      this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
      this.playerRig.root.rotation.y = this.playerYaw;
      return;
    }

    if (this.screenState !== 'playing') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.elapsedSeconds += dt;
    if (!this.sandboxModifiers.timeFreeze) {
      this.timeOfDay = (this.timeOfDay + dt * 0.0055) % 1;
    }
    this.updateAtmosphere();

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.swiftTimer > 0) this.swiftTimer -= dt;
    if (this.swingCooldown > 0) this.swingCooldown -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.weaponFlashTimer > 0) this.weaponFlashTimer = Math.max(0, this.weaponFlashTimer - dt);

    if (this.toastBanner) {
      this.toastBanner.timer -= dt;
      if (this.toastBanner.timer <= 0) this.toastBanner = null;
    }
    if (this.dialogueBanner) {
      this.dialogueBanner.timer -= dt;
      if (this.dialogueBanner.timer <= 0) this.dialogueBanner = null;
    }

    if (this.heldKeys.has('q')) this.cameraYaw += dt * 2.1;
    if (this.heldKeys.has('e')) this.cameraYaw -= dt * 2.1;

    let moveRight = 0;
    let moveForward = 0;
    if (this.heldKeys.has('a') || this.heldKeys.has('arrowleft')) moveRight -= 1;
    if (this.heldKeys.has('d') || this.heldKeys.has('arrowright')) moveRight += 1;
    if (this.heldKeys.has('w') || this.heldKeys.has('arrowup')) moveForward += 1;
    if (this.heldKeys.has('s') || this.heldKeys.has('arrowdown')) moveForward -= 1;

    const moveLen = Math.hypot(moveRight, moveForward);
    let targetVx = 0;
    let targetVz = 0;
    if (moveLen > 0) {
      const nr = moveRight / moveLen;
      const nf = moveForward / moveLen;
      const fx = -Math.sin(this.cameraYaw);
      const fz = -Math.cos(this.cameraYaw);
      const rx = Math.cos(this.cameraYaw);
      const rz = -Math.sin(this.cameraYaw);
      const speedMult =
        (this.heldKeys.has('shift') ? 1.38 : 1.0) *
        (this.cosmetics.windmillCharm ? 1.2 : 1.0) *
        (this.swiftTimer > 0 ? 1.25 : 1.0) *
        (this.sandboxModifiers.superSpeed ? 1.55 : 1.0);
      const baseSpeed = 6.5 * speedMult;
      targetVx = (fx * nf + rx * nr) * baseSpeed;
      targetVz = (fz * nf + rz * nr) * baseSpeed;
      this.playerYaw = Math.atan2(-targetVx, -targetVz);
    }

    const accel = 1 - Math.exp(-16 * dt);
    this.player.vx += (targetVx - this.player.vx) * accel;
    this.player.vz += (targetVz - this.player.vz) * accel;

    if (this.player.onGround) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    const lowGrav = this.cosmetics.moonBoots || this.sandboxModifiers.moonGravity;
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.player.vy = lowGrav ? 10.6 : 9.4;
      this.player.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      soundEngine.playJump();
    }

    const gravity = lowGrav ? 15.5 : 24.0;
    const stepRes = stepBodyPhysics3D(this.player, this.world, dt, gravity, 15.8);
    if (stepRes.hitBouncePad) {
      soundEngine.playBounce();
      this.spawnParticleBurst(this.player.x, this.player.y, this.player.z, 0x45d87e, 10, 4, 8);
    } else if (stepRes.landedSpeed > 5) {
      soundEngine.playLand();
      const fallDmg = computeFallDamage3D(stepRes.landedSpeed, lowGrav);
      if (fallDmg > 0) this.damagePlayer(fallDmg);
    }

    // Stream chunks around player across 500x500 world
    this.syncActiveChunks(false);

    // Track Biome discovery
    const curBiome = getBiomeId3D(this.player.x, this.player.y, this.player.z);
    if (!this.visitedBiomes.has(curBiome)) {
      this.visitedBiomes.add(curBiome);
      const bMeta = getBiomeMeta(curBiome);
      this.showToast(`Discovered: ${bMeta.name}`, `${this.visitedBiomes.size}/${BIOME_CATALOG.length} Biomes Charted`);
    }

    const depth = Math.max(0, Math.round(SURFACE_Y - this.player.y));
    if (depth > this.deepestDepth) this.deepestDepth = depth;

    if (this.player.onGround && moveLen > 0) {
      this.walkAnimPhase += dt * 11;
      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = 0.34;
        soundEngine.playStep();
      }
      if (this.cosmetics.rainbowTrail && Math.random() < 0.45) {
        const hues = [0xff5e7e, 0xffbe4d, 0x62f295, 0x5ce8ff, 0xc37bff];
        this.spawnParticleBurst(
          this.player.x,
          this.player.y + 0.25,
          this.player.z,
          hues[Math.floor(Math.random() * hues.length)],
          1,
          1.2,
          1,
        );
      }
    } else {
      this.walkAnimPhase = 0;
    }

    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.playerRig.root.rotation.y = this.playerYaw;
    const legSwing = Math.sin(this.walkAnimPhase) * 0.55;
    this.playerRig.leftLeg.rotation.x = legSwing;
    this.playerRig.rightLeg.rotation.x = -legSwing;
    this.playerRig.rightArmPivot.rotation.x =
      this.swingTimer > 0 ? -1.4 + Math.sin((1 - this.swingTimer / 0.22) * Math.PI) * 2.2 : -legSwing * 0.5;
    this.playerPointLight.position.set(this.player.x, this.player.y + 1.8, this.player.z);

    const desiredDist = this.cameraDist;
    const offX = Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * desiredDist;
    const offY = Math.sin(this.cameraPitch) * desiredDist + 1.4;
    const offZ = Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * desiredDist;

    // Subtle Call-of-Duty-style over-the-shoulder right offset when zoomed close
    const otsBlend = this.tacticalOtsMode || desiredDist < 5.2 ? 0.52 : 0.18;
    const shoulderRightX = Math.cos(this.cameraYaw) * otsBlend;
    const shoulderRightZ = -Math.sin(this.cameraYaw) * otsBlend;

    const anchorX = this.player.x + shoulderRightX;
    const anchorY = this.player.y + 1.42;
    const anchorZ = this.player.z + shoulderRightZ;

    const pullHit = raycastVoxel(this.world, anchorX, anchorY, anchorZ, offX, offY - 1.35, offZ, desiredDist);
    const safeDistRatio = pullHit ? Math.max(0.28, (pullHit.dist - 0.5) / desiredDist) : 1.0;

    const targetCamX = anchorX + offX * safeDistRatio;
    const targetCamY = anchorY + (offY - 1.35) * safeDistRatio;
    const targetCamZ = anchorZ + offZ * safeDistRatio;

    const camLerp = 1 - Math.exp(-10 * dt);
    this.camPos.x += (targetCamX - this.camPos.x) * camLerp;
    this.camPos.y += (targetCamY - this.camPos.y) * camLerp;
    this.camPos.z += (targetCamZ - this.camPos.z) * camLerp;

    this.camLook.x += (anchorX - this.camLook.x) * camLerp;
    this.camLook.y += (anchorY - this.camLook.y) * camLerp;
    this.camLook.z += (anchorZ - this.camLook.z) * camLerp;

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraTrauma > 0) {
      const mag = this.cameraTrauma * this.cameraTrauma * 0.25;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.8);
    }

    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camLook);

    this.sunLight.position.set(
      this.player.x + this.sunDir.x * 46,
      this.player.y + Math.max(16, this.sunDir.y * 55),
      this.player.z + this.sunDir.z * 46,
    );
    this.sunLight.target.position.set(this.player.x, this.player.y, this.player.z);
    this.sunLight.target.updateMatrixWorld();
    this.fillLight.position.set(this.player.x - 24, this.player.y + 18, this.player.z - 20);

    this.updateHoveredVoxel();
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);

    if (
      !this.discoveredEggs.has('gnome_bunker') &&
      Math.hypot(this.player.x - 18.5, this.player.y - 6, this.player.z + 16.5) < 3.0
    ) {
      this.cosmetics.gnomeCap = true;
      this.syncPlayerCosmetics();
      this.unlockEasterEgg('gnome_bunker');
    }

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = this.isSoftwareGl ? 0.45 : 0.12;
      this.emitHud();
    }
    this.justPressedKeys.clear();
  }

  private updateAtmosphere(): void {
    const biome = getBiomeMeta(getBiomeId3D(this.player.x, this.player.y, this.player.z));
    const night = this.isNightTime();

    // Position sun smoothly across atmospheric sky dome from timeOfDay
    const phi = THREE.MathUtils.degToRad(night ? 84 : this.timeOfDay > 0.56 ? 76 : 64);
    const theta = THREE.MathUtils.degToRad(142 + this.timeOfDay * 55);
    this.sunDir.setFromSphericalCoords(1, phi, theta).normalize();
    this.skyUniforms.uSunDir.value.copy(this.sunDir);
    this.skyDome.position.set(this.player.x, 0, this.player.z);

    if (night) {
      this._targetSkyColor.setHex(0x101928);
      this.skyUniforms.uTopColor.value.setHex(0x080f1a);
      this.skyUniforms.uMidColor.value.setHex(0x111c2d);
      this.skyUniforms.uHorizonColor.value.setHex(0x1e2d45);
      this.skyUniforms.uSunColor.value.setHex(0x84a8d9);
      this.skyUniforms.uNightMix.value = 1.0;
      this.sunLight.intensity = 0.55;
      this.sunLight.color.setHex(0x8bb0e8);
      this.fillLight.intensity = 0.28;
      this.hemiLight.intensity = 0.38;
      this.playerPointLight.intensity = 1.35;
      this.skyDome.visible = true;
    } else if (this.timeOfDay > 0.56) {
      this.skyDome.visible = true;
      this._targetSkyColor.setHex(0xa87656);
      this.skyUniforms.uTopColor.value.setHex(0x1c324f);
      this.skyUniforms.uMidColor.value.setHex(0x575868);
      this.skyUniforms.uHorizonColor.value.setHex(0xb8815d);
      this.skyUniforms.uSunColor.value.setHex(0xf2ba79);
      this.skyUniforms.uNightMix.value = 0.15;
      this.sunLight.intensity = 1.38;
      this.sunLight.color.setHex(0xffb473);
      this.fillLight.intensity = 0.34;
      this.hemiLight.intensity = 0.5;
      this.playerPointLight.intensity = 0.65;
    } else {
      const isCavern = biome.id === 'crystal_caverns';
      this.skyDome.visible = !isCavern;
      this._targetSkyColor.setHex(isCavern ? 0x161a2e : biome.skyColor);
      this.skyUniforms.uTopColor.value.setHex(0x284769);
      this.skyUniforms.uMidColor.value.setHex(0x5e7d99);
      this.skyUniforms.uHorizonColor.value.copy(this._targetSkyColor).lerp(new THREE.Color(0xbfb09b), 0.42);
      this.skyUniforms.uSunColor.value.setHex(0xf5d6a6);
      this.skyUniforms.uNightMix.value = 0.0;
      this.sunLight.intensity = isCavern ? 0.55 : 1.52;
      this.sunLight.color.setHex(0xffe4bf);
      this.fillLight.intensity = isCavern ? 0.3 : 0.36;
      this.hemiLight.intensity = 0.54;
      this.playerPointLight.intensity = isCavern ? 1.25 : 0.42;
    }

    // Dynamic muzzle/weapon flash burst light
    if (this.weaponFlashTimer > 0) {
      this.playerPointLight.color.setHex(this.weaponFlashColor);
      this.playerPointLight.intensity += (this.weaponFlashTimer / 0.14) * 3.8;
    } else {
      this.playerPointLight.color.setHex(0xffcf88);
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this._targetSkyColor, 0.08);
    }
    this.fog.color.copy(this.skyUniforms.uHorizonColor.value);
    this.fog.density += (Math.min(0.014, biome.fogDensity * 0.85) - this.fog.density) * 0.06;
  }

  private updateHoveredVoxel(): void {
    if (this.hasMouseMoved) {
      this._raycaster.setFromCamera(this.mouseNdc, this.camera);
    } else {
      this._raycaster.setFromCamera(this._v2.set(0, 0) as unknown as THREE.Vector2, this.camera);
    }
    const origin = this._raycaster.ray.origin;
    const dir = this._raycaster.ray.direction;
    const hit = raycastVoxel(this.world, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 18);

    if (hit && isWithinReach3D(this.player.x, this.player.y, this.player.z, hit.bx, hit.by, hit.bz)) {
      this.hoveredHit = hit;
      this.targetHighlight.visible = true;
      this.targetHighlight.position.set(hit.bx + 0.5, hit.by + 0.5, hit.bz + 0.5);
    } else {
      this.hoveredHit = null;
      this.targetHighlight.visible = false;
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const rig = this.enemyMeshes.get(e.id);
      if (!rig) continue;

      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.state === 'ko') {
        e.koTimer -= dt;
        rig.scale.setScalar(Math.max(0.05, e.koTimer / 0.35));
        if (e.koTimer <= 0) {
          this.enemiesGroup.remove(rig);
          this.enemyMeshes.delete(e.id);
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dz = this.player.z - e.z;
      const dist = Math.hypot(dx, dy, dz);
      // Skip physics for far-away biome enemies outside active loaded chunk radius
      if (dist > 44) continue;

      e.stateTimer -= dt;
      const slowMult = e.slowTimer > 0 ? 0.45 : 1.0;

      if (e.kind === 'wisp') {
        const targetY = SURFACE_Y + 2.2 + Math.sin(performance.now() * 0.003 + e.id) * 0.4;
        e.y += (targetY - e.y) * Math.min(1, dt * 3);
        if (dist < 14 && dist > 3) {
          e.yaw = Math.atan2(dx, dz);
          if (e.stateTimer <= 0) {
            e.stateTimer = 2.6;
            this.fireProjectile(false, 'spore', e.x, e.y + 0.6, e.z, dx, dy + 0.8, dz, 10, 0xc28cff, 9, 0, 0);
          }
        }
      } else {
        if (dist < 12) {
          e.yaw = Math.atan2(dx, dz);
          const spd = (e.kind === 'beetle' ? 3.8 : e.kind === 'golem' ? 2.2 : 2.8) * slowMult;
          e.vx = (dx / Math.max(0.1, dist)) * spd;
          e.vz = (dz / Math.max(0.1, dist)) * spd;
          if (e.kind === 'slime' && e.onGround && e.stateTimer <= 0) {
            e.vy = 6.8;
            e.stateTimer = 1.25;
          }
        } else {
          const hx = e.homeX - e.x;
          const hz = e.homeZ - e.z;
          const hd = Math.hypot(hx, hz);
          if (hd > 3) {
            e.vx = (hx / hd) * 1.6 * slowMult;
            e.vz = (hz / hd) * 1.6 * slowMult;
            e.yaw = Math.atan2(hx, hz);
          } else {
            e.vx *= 0.85;
            e.vz *= 0.85;
          }
        }
        stepBodyPhysics3D(e, this.world, dt, 22, 12);
      }

      if (dist < e.radius + this.player.radius + 0.25 && Math.abs(dy) < 1.5) {
        this.damagePlayer(e.kind === 'golem' ? 16 : e.kind === 'beetle' ? 12 : 8);
      }

      rig.position.set(e.x, e.y, e.z);
      rig.rotation.y = e.yaw;
      const flashScale = e.hitFlash > 0 ? 1.16 : 1.0;
      rig.scale.set(flashScale, flashScale, flashScale);
    }
  }

  private fireProjectile(
    fromPlayer: boolean,
    kind: Projectile3D['kind'],
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    damage: number,
    color: number,
    speed: number,
    splashRadius: number,
    slowDuration: number,
  ): void {
    const len = Math.max(0.1, Math.hypot(dx, dy, dz));
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) {
        p.active = true;
        p.fromPlayer = fromPlayer;
        p.kind = kind;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = (dx / len) * speed;
        p.vy = (dy / len) * speed;
        p.vz = (dz / len) * speed;
        p.damage = damage;
        p.splashRadius = splashRadius;
        p.slowDuration = slowDuration;
        p.life = fromPlayer ? 1.8 : 2.6;
        p.color = color;
        const m = this.projMeshes[i];
        (m.material as THREE.MeshBasicMaterial).color.setHex(color);
        m.scale.setScalar(kind === 'fireball' ? 1.4 : kind === 'arrow' || kind === 'bolt' ? 0.95 : 1.0);
        m.position.set(x, y, z);
        m.lookAt(x + p.vx, y + p.vy, z + p.vz);
        m.visible = true;
        return;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.kind === 'arrow') p.vy -= 5.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      this.projMeshes[i].position.set(p.x, p.y, p.z);
      this.projMeshes[i].lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);

      if (p.fromPlayer) {
        let hitEnemy: Enemy3D | null = null;
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          if (Math.hypot(p.x - e.x, p.y - (e.y + 0.55), p.z - e.z) < e.radius + 0.45) {
            hitEnemy = e;
            break;
          }
        }
        if (hitEnemy) {
          if (p.splashRadius > 0) {
            for (const e of this.enemies) {
              if (e.state !== 'ko' && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) <= p.splashRadius) {
                this.damageEnemy(e, p.damage, p.color, 7.5, p.slowDuration);
              }
            }
            this.spawnParticleBurst(p.x, p.y, p.z, p.color, 18, 6, 8);
          } else {
            this.damageEnemy(hitEnemy, p.damage, p.color, 5.5, p.slowDuration);
          }
          p.active = false;
          this.projMeshes[i].visible = false;
          continue;
        }
      } else {
        const dPlayer = Math.hypot(p.x - this.player.x, p.y - (this.player.y + 0.9), p.z - this.player.z);
        if (dPlayer < 0.7) {
          this.damagePlayer(p.damage);
          p.active = false;
          this.projMeshes[i].visible = false;
          continue;
        }
      }

      if (p.life <= 0 || getTileWorld(this.world, p.x, p.y, p.z) !== TileType.Air) {
        if (p.fromPlayer && p.splashRadius > 0) {
          this.spawnParticleBurst(p.x, p.y, p.z, p.color, 14, 5, 8);
        }
        p.active = false;
        this.projMeshes[i].visible = false;
      }
    }
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      const mesh = this.pickupMeshes.get(p.id);
      p.life -= dt;
      p.vy -= 14 * dt;
      const ny = p.y + p.vy * dt;
      if (getTileWorld(this.world, p.x, ny - 0.15, p.z) !== TileType.Air) {
        p.vy = 0;
        p.vx *= 0.8;
        p.vz *= 0.8;
      } else {
        p.x += p.vx * dt;
        p.y = ny;
        p.z += p.vz * dt;
      }

      const d = Math.hypot(p.x - this.player.x, p.y - (this.player.y + 0.8), p.z - this.player.z);
      if (d < 2.2) {
        p.x += (this.player.x - p.x) * Math.min(1, dt * 8);
        p.y += (this.player.y + 0.8 - p.y) * Math.min(1, dt * 8);
        p.z += (this.player.z - p.z) * Math.min(1, dt * 8);
      }
      if (d < 0.85) {
        this.inventoryCounts[p.itemId] = (this.inventoryCounts[p.itemId] ?? 0) + p.count;
        soundEngine.playPickup();
        if (mesh) this.pickupsGroup.remove(mesh);
        this.pickupMeshes.delete(p.id);
        this.pickups.splice(i, 1);
        this.emitHud();
        continue;
      }
      if (p.life <= 0) {
        if (mesh) this.pickupsGroup.remove(mesh);
        this.pickupMeshes.delete(p.id);
        this.pickups.splice(i, 1);
        continue;
      }
      if (mesh) {
        p.bobPhase += dt * 3;
        mesh.position.set(p.x, p.y + Math.sin(p.bobPhase) * 0.08, p.z);
        mesh.rotation.y += dt * 1.8;
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.particleInstanced.setMatrixAt(i, this._mat4);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.size * (p.life / p.maxLife);
      this._v1.set(p.x, p.y, p.z);
      this._scale.set(s, s, s);
      this._mat4.compose(this._v1, this._quat, this._scale);
      this.particleInstanced.setMatrixAt(i, this._mat4);
      this.particleInstanced.setColorAt(i, p.color);
    }
    if (anyActive) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private damagePlayer(amount: number): void {
    if (this.invulnTimer > 0 || this.screenState !== 'playing' || this.sandboxModifiers.godShield) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.85;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
    soundEngine.playPlayerHurt();
    this.emitHud();
    if (this.hp <= 0) {
      soundEngine.playDefeat();
      this.finishRun('gameover');
    }
  }

  private finishRun(outcome: 'victory' | 'gameover'): void {
    this.setScreenState(outcome);
    this.callbacks.onRunEnd({
      outcome,
      secretsFound: this.discoveredEggs.size,
      totalSecrets: EASTER_EGGS.length,
      biomesVisited: this.visitedBiomes.size,
      totalBiomes: BIOME_CATALOG.length,
      blocksMined: this.blocksMined,
      enemiesDefeated: this.enemiesDefeated,
      deepestDepth: this.deepestDepth,
      villagersMet: this.metVillagers.size,
      elapsedSeconds: Math.round(this.elapsedSeconds),
    });
  }

  private findNearbyPrompt(): string | null {
    for (const npc of this.world.villagers) {
      if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y, npc.z - this.player.z) < 3.5) {
        return `Talk to ${npc.name} [F]`;
      }
    }
    for (const prop of this.world.props) {
      if (prop.kind === 'windmill') continue;
      if (Math.hypot(prop.x - this.player.x, prop.y - this.player.y, prop.z - this.player.z) < 3.5) {
        return prop.label;
      }
    }
    return null;
  }

  private emitHud(): void {
    const biomeId = getBiomeId3D(this.player.x, this.player.y, this.player.z);
    this.callbacks.onHudUpdate({
      hp: this.hp,
      maxHp: this.maxHp,
      seed: this.worldSeed,
      seedLabel: this.seedLabel,
      terrainStyle: this.terrainStyle,
      biome: getBiomeName3D(this.player.x, this.player.y, this.player.z),
      biomeId,
      biomesVisited: Array.from(this.visitedBiomes),
      totalBiomes: BIOME_CATALOG.length,
      playerPos: {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        z: Math.round(this.player.z),
      },
      timeLabel: this.getTimeLabel(),
      isNight: this.isNightTime(),
      secretsFound: this.discoveredEggs.size,
      totalSecrets: EASTER_EGGS.length,
      villagersMet: this.metVillagers.size,
      totalVillagers: this.world.villagers.length,
      selectedSlot: this.selectedSlot,
      hotbar: buildHotbarSlots(this.inventoryCounts, this.hotbarOrder),
      inventoryCounts: { ...this.inventoryCounts },
      discoveredEggs: Array.from(this.discoveredEggs),
      cosmetics: { ...this.cosmetics },
      sandboxModifiers: { ...this.sandboxModifiers },
      executedFunctionsCount: this.executedFunctionsCount,
      lastFunctionId: this.lastFunctionId,
      lastFunctionName: this.lastFunctionName,
      blocksMined: this.blocksMined,
      enemiesDefeated: this.enemiesDefeated,
      deepestDepth: this.deepestDepth,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      nearbyPrompt: this.findNearbyPrompt(),
      toastBanner: this.toastBanner
        ? { title: this.toastBanner.title, subtitle: this.toastBanner.subtitle }
        : null,
      dialogue: this.dialogueBanner
        ? {
            speaker: this.dialogueBanner.speaker,
            role: this.dialogueBanner.role,
            text: this.dialogueBanner.text,
            hint: this.dialogueBanner.hint,
          }
        : null,
    });
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.syncTimerId !== null) clearTimeout(this.syncTimerId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);

    this.composer?.dispose();
    this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
  }
}
