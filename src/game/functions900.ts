import { BIOME_CATALOG } from './world3d';
import { CRAFTING_RECIPES, ITEM_DEFINITIONS, WEAPON_STATS } from './recipes';
import { EASTER_EGGS } from './secrets';
import {
  TileType,
  type BiomeId,
  type EnemyKind,
  type ItemId,
  type PlayerCosmetics,
  type SandboxModifiers,
  type TerrainStyle,
  type WeaponItemId,
} from './types';

export type FunctionCategory =
  | 'builders'
  | 'terraform'
  | 'combat'
  | 'navigation'
  | 'inventory'
  | 'sandbox';

export type StructureBlueprintId =
  | 'platform_3x3'
  | 'plaza_5x5'
  | 'bunker_5x4'
  | 'watchtower_9m'
  | 'staircase_6'
  | 'arch_bridge'
  | 'gazebo'
  | 'wall_7x3'
  | 'pyramid_5x5'
  | 'beacon_spire'
  | 'dome_shelter'
  | 'balcony'
  | 'battlement'
  | 'shrine'
  | 'mine_brace'
  | 'sky_pad';

export type TerraformOpId =
  | 'clear_sphere'
  | 'carve_tunnel'
  | 'drill_shaft'
  | 'flatten_pad'
  | 'raise_mound'
  | 'carve_room'
  | 'stairs_down'
  | 'stairs_up'
  | 'fill_pool'
  | 'drain_water'
  | 'freeze_water'
  | 'thaw_ice'
  | 'torch_ring'
  | 'bounce_track'
  | 'quarry_blast'
  | 'cobble_road';

export type FloraSpeciesId =
  | 'oak_tree'
  | 'sakura_tree'
  | 'pine_tree'
  | 'bamboo_clump'
  | 'shroomlight'
  | 'cactus_pillar'
  | 'crystal_spire'
  | 'amethyst_cluster';

export type FloraPatternId =
  | 'single'
  | 'twin'
  | 'grove'
  | 'avenue'
  | 'ring'
  | 'tall'
  | 'canopy'
  | 'arch';

export type SandboxFunctionAction =
  | {
      kind: 'build_structure';
      tile: TileType;
      blueprint: StructureBlueprintId;
      materialLabel: string;
    }
  | {
      kind: 'terraform_op';
      op: TerraformOpId;
      param: number;
    }
  | {
      kind: 'plant_flora';
      species: FloraSpeciesId;
      pattern: FloraPatternId;
    }
  | {
      kind: 'cast_spell';
      element: 'fire' | 'ice' | 'storm' | 'arcane' | 'shadow';
      pattern: 'bolt' | 'fan' | 'nova' | 'barrage';
      tier: 1 | 2 | 3 | 4;
      color: number;
      damage: number;
      projectileCount: number;
      splashRadius: number;
      slowDuration: number;
    }
  | {
      kind: 'weapon_mastery';
      weaponId: WeaponItemId;
    }
  | {
      kind: 'summon_enemy';
      enemyKind: EnemyKind;
      count: number;
      elite: boolean;
    }
  | {
      kind: 'tactical_art';
      art:
        | 'shockwave'
        | 'frost_nova'
        | 'vanquish'
        | 'dash'
        | 'meteor_slam'
        | 'healing_wind'
        | 'guard_aura'
        | 'pacify';
      value: number;
    }
  | {
      kind: 'warp_biome';
      biomeId: BiomeId;
      buildBeacon: boolean;
    }
  | {
      kind: 'set_time';
      timeOfDay: number;
      relative?: boolean;
    }
  | {
      kind: 'warp_coords';
      x: number;
      y: number;
      z: number;
      label: string;
      snapSurface?: boolean;
    }
  | {
      kind: 'move_offset';
      mode: 'cardinal' | 'forward' | 'vertical' | 'spawn' | 'surface' | 'velocity_clear' | 'moon_hop' | 'rocket';
      dx?: number;
      dy?: number;
      dz?: number;
    }
  | {
      kind: 'camera_preset';
      yaw?: number;
      pitch?: number;
      dist?: number;
    }
  | {
      kind: 'grant_item';
      itemId: ItemId;
      count: number;
      equip?: boolean;
    }
  | {
      kind: 'equip_item';
      itemId: ItemId;
    }
  | {
      kind: 'craft_recipe';
      recipeId: string;
    }
  | {
      kind: 'select_slot';
      slotIndex: number;
    }
  | {
      kind: 'toggle_cosmetic';
      cosmeticKey: keyof PlayerCosmetics;
    }
  | {
      kind: 'apply_kit';
      items: { id: ItemId; count: number }[];
      healHp?: number;
    }
  | {
      kind: 'transmute';
      mode:
        | 'magnet'
        | 'gold_fountain'
        | 'dirt_to_stone'
        | 'stone_to_cobble'
        | 'smelt_iron'
        | 'gold_to_crystal'
        | 'crystal_to_ruby'
        | 'ruby_to_mythril'
        | 'bake_bread'
        | 'brew_potion'
        | 'wood_to_torches'
        | 'sand_to_glass'
        | 'heal'
        | 'boost_max_hp'
        | 'swiftness'
        | 'restock_blocks'
        | 'unlock_weapons'
        | 'clear_hostiles'
        | 'fill_utility';
      amount?: number;
    }
  | {
      kind: 'play_sound_fn';
      freqs: number[];
      wave: 'sine' | 'triangle' | 'square' | 'sawtooth';
      special?: 'purr' | 'squeak' | 'bell' | 'secret' | 'fanfare';
    }
  | {
      kind: 'firework_show';
      color: number;
      style: 'fountain' | 'nova';
      count: number;
    }
  | {
      kind: 'toggle_modifier';
      modifier: keyof SandboxModifiers;
    }
  | {
      kind: 'world_regen';
      terrainStyle?: TerrainStyle;
      seedLabel?: string;
      randomSeed?: boolean;
    }
  | {
      kind: 'utility_action';
      utility:
        | 'reveal_hint'
        | 'inspect_biome'
        | 'inspect_coords'
        | 'scan_blocks'
        | 'reset_camera'
        | 'reset_health'
        | 'toggle_mute'
        | 'halo_fx'
        | 'place_campfire'
        | 'place_anvil'
        | 'place_lantern'
        | 'clear_banners'
        | 'firework_trio'
        | 'drop_coin'
        | 'check_weapons'
        | 'check_biomes'
        | 'check_secrets'
        | 'warp_village'
        | 'warp_cloudspire'
        | 'warp_caverns'
        | 'randomize_cosmetics'
        | 'clear_projectiles'
        | 'ping_villager'
        | 'ping_enemy';
    };

export interface SandboxFunctionDef {
  index: number;
  id: string;
  name: string;
  category: FunctionCategory;
  subcategory: string;
  description: string;
  action: SandboxFunctionAction;
}

export const FUNCTION_CATEGORY_LABELS: Record<FunctionCategory, string> = {
  builders: 'Builders',
  terraform: 'Terraform',
  combat: 'Combat & Magic',
  navigation: 'World & Warp',
  inventory: 'Inventory & Craft',
  sandbox: 'Audio, FX & Rules',
};

const BUILDER_MATERIALS: { id: string; label: string; tile: TileType }[] = [
  { id: 'stone', label: 'Stone', tile: TileType.Stone },
  { id: 'cobble', label: 'Cobble', tile: TileType.Cobble },
  { id: 'wood', label: 'Timber', tile: TileType.Wood },
  { id: 'sandstone', label: 'Sandstone', tile: TileType.Sandstone },
  { id: 'brick', label: 'Kiln Brick', tile: TileType.Brick },
  { id: 'roof', label: 'Terracotta Roof', tile: TileType.RoofTile },
  { id: 'glowglass', label: 'Lantern Glass', tile: TileType.GlassGlow },
  { id: 'snow', label: 'Snow', tile: TileType.Snow },
  { id: 'ice', label: 'Glacier Ice', tile: TileType.Ice },
  { id: 'basalt', label: 'Basalt', tile: TileType.Basalt },
  { id: 'ember', label: 'Ember Stone', tile: TileType.EmberStone },
  { id: 'sakura', label: 'Sakura Timber', tile: TileType.SakuraWood },
  { id: 'bamboo', label: 'Jade Bamboo', tile: TileType.Bamboo },
  { id: 'amethyst', label: 'Amethyst', tile: TileType.Amethyst },
  { id: 'mossy', label: 'Mossy Stone', tile: TileType.MossyStone },
  { id: 'terracotta', label: 'Red Clay', tile: TileType.Terracotta },
];

const BUILDER_BLUEPRINTS: {
  id: StructureBlueprintId;
  label: string;
  subcat: string;
  desc: string;
}[] = [
  { id: 'platform_3x3', label: '3×3 Platform', subcat: 'Platforms', desc: 'Builds a 3×3 walkable deck ahead of you.' },
  { id: 'plaza_5x5', label: '5×5 Plaza', subcat: 'Platforms', desc: 'Builds a wide 5×5 courtyard floor ahead.' },
  { id: 'bunker_5x4', label: 'Enclosed Shelter', subcat: 'Shelters', desc: 'Constructs a 5×4×5 shelter with doorway & torch.' },
  { id: 'watchtower_9m', label: '9m Watchtower', subcat: 'Towers', desc: 'Erects a 9-block lookout tower with top deck.' },
  { id: 'staircase_6', label: '6-Step Stairway', subcat: 'Stairs & Bridges', desc: 'Raises a 6-step ascending staircase forward.' },
  { id: 'arch_bridge', label: '7m Arch Bridge', subcat: 'Stairs & Bridges', desc: 'Spans a 7-block arched bridge across gaps.' },
  { id: 'gazebo', label: 'Corner Gazebo', subcat: 'Pavilion', desc: 'Builds a 4-pillar shaded garden pavilion.' },
  { id: 'wall_7x3', label: '7×3 Rampart Wall', subcat: 'Fortress', desc: 'Raises a 7-wide by 3-high defensive wall.' },
  { id: 'pyramid_5x5', label: '5×5 Step Pyramid', subcat: 'Monuments', desc: 'Constructs a stepped 3-tier pyramid monument.' },
  { id: 'beacon_spire', label: 'Lantern Spire', subcat: 'Towers', desc: 'Builds a slender spire crowned with an amber torch.' },
  { id: 'dome_shelter', label: 'Protective Dome', subcat: 'Shelters', desc: 'Encloses you inside a quick protective vault.' },
  { id: 'balcony', label: 'Cliff Balcony', subcat: 'Platforms', desc: 'Extends an observation deck with safety rails.' },
  { id: 'battlement', label: 'Crenelated Battlement', subcat: 'Fortress', desc: 'Builds notched castle battlements in front.' },
  { id: 'shrine', label: 'Waystone Shrine', subcat: 'Monuments', desc: 'Constructs a 3×3 sacred altar pedestal.' },
  { id: 'mine_brace', label: 'Mine Tunnel Brace', subcat: 'Infrastructure', desc: 'Frames a reinforced 3-arch mining gallery.' },
  { id: 'sky_pad', label: 'Sky Pad (+6m)', subcat: 'Platforms', desc: 'Places a floating 3×3 sky landing pad 6m above.' },
];

function createAllFunctions(): SandboxFunctionDef[] {
  const list: SandboxFunctionDef[] = [];
  let idx = 1;
  const push = (
    id: string,
    name: string,
    category: FunctionCategory,
    subcategory: string,
    description: string,
    action: SandboxFunctionAction,
  ) => {
    list.push({ index: idx++, id, name, category, subcategory, description, action });
  };

  // =========================================================================
  // 1. BUILDERS: 16 Materials × 16 Blueprints = 256 Functions
  // =========================================================================
  for (const mat of BUILDER_MATERIALS) {
    for (const bp of BUILDER_BLUEPRINTS) {
      push(
        `build_${mat.id}_${bp.id}`,
        `Build ${mat.label} ${bp.label}`,
        'builders',
        bp.subcat,
        `${bp.desc} Material: ${mat.label}.`,
        {
          kind: 'build_structure',
          tile: mat.tile,
          blueprint: bp.id,
          materialLabel: mat.label,
        },
      );
    }
  }

  // =========================================================================
  // 2. TERRAFORM: 32 Excavation + 32 Utility/Liquid + 64 Flora = 128 Functions
  // =========================================================================
  const terraformSpecs: {
    op: TerraformOpId;
    title: string;
    subcat: string;
    params: { val: number; label: string; desc: string }[];
  }[] = [
    {
      op: 'clear_sphere',
      title: 'Excavate Sphere',
      subcat: 'Excavation',
      params: [
        { val: 2, label: '2m Radius', desc: 'Carves a clean 2m spherical pocket ahead.' },
        { val: 3, label: '3m Radius', desc: 'Carves a 3m clearing ahead of player.' },
        { val: 4, label: '4m Radius', desc: 'Carves a wide 4m cavern chamber.' },
        { val: 5, label: '5m Radius', desc: 'Carves a huge 5m excavation cavern.' },
      ],
    },
    {
      op: 'carve_tunnel',
      title: 'Bore Forward Tunnel',
      subcat: 'Tunneling',
      params: [
        { val: 4, label: '4m', desc: 'Bores a 3×3 walkable tunnel 4 blocks ahead.' },
        { val: 8, label: '8m', desc: 'Bores a 3×3 walkable tunnel 8 blocks ahead.' },
        { val: 12, label: '12m', desc: 'Bores a 3×3 walkable tunnel 12 blocks ahead.' },
        { val: 16, label: '16m', desc: 'Bores a deep 16-block forward drift.' },
      ],
    },
    {
      op: 'drill_shaft',
      title: 'Drill Vertical Shaft',
      subcat: 'Mining',
      params: [
        { val: 4, label: '4m Deep', desc: 'Drills a laddered 4-block vertical bore ahead.' },
        { val: 8, label: '8m Deep', desc: 'Drills an 8-block mine shaft down into ore layers.' },
        { val: 12, label: '12m Deep', desc: 'Drills a 12-block deep exploration shaft.' },
        { val: 16, label: '16m Deep', desc: 'Drills a 16-block abyssal shaft.' },
      ],
    },
    {
      op: 'flatten_pad',
      title: 'Level Ground Pad',
      subcat: 'Grading',
      params: [
        { val: 3, label: '3×3', desc: 'Levels and clears a flat 3×3 plot around you.' },
        { val: 5, label: '5×5', desc: 'Levels and clears a flat 5×5 foundation.' },
        { val: 7, label: '7×7', desc: 'Levels and clears a 7×7 village building lot.' },
        { val: 9, label: '9×9', desc: 'Levels a broad 9×9 plaza around player.' },
      ],
    },
    {
      op: 'raise_mound',
      title: 'Raise Earth Mound',
      subcat: 'Landscaping',
      params: [
        { val: 2, label: 'Small (2m)', desc: 'Raises a grassy 2m hillock ahead.' },
        { val: 3, label: 'Medium (3m)', desc: 'Raises a rounded 3m grassy knoll ahead.' },
        { val: 4, label: 'Large (4m)', desc: 'Raises a wide 4m hillside contour.' },
        { val: 5, label: 'Highland (5m)', desc: 'Raises a tall 5m highland ridge.' },
      ],
    },
    {
      op: 'carve_room',
      title: 'Hollow Underground Hall',
      subcat: 'Excavation',
      params: [
        { val: 3, label: '3×3 Hall', desc: 'Hollows out a lit 3×3×3 chamber ahead.' },
        { val: 5, label: '5×5 Hall', desc: 'Hollows out a lit 5×5×4 underground room.' },
        { val: 7, label: '7×7 Vault', desc: 'Hollows out a 7×7×4 subterranean vault.' },
        { val: 9, label: '9×9 Cavern', desc: 'Hollows out a grand 9×9×5 hall with torches.' },
      ],
    },
    {
      op: 'stairs_down',
      title: 'Carve Mine Stairway Down',
      subcat: 'Tunneling',
      params: [
        { val: 4, label: '4 Steps', desc: 'Carves a clean 4-step descent into the earth.' },
        { val: 6, label: '6 Steps', desc: 'Carves a 6-step mining staircase downward.' },
        { val: 8, label: '8 Steps', desc: 'Carves an 8-step deep cavern descent.' },
        { val: 10, label: '10 Steps', desc: 'Carves a 10-step descent toward Crystal Caverns.' },
      ],
    },
    {
      op: 'stairs_up',
      title: 'Carve Terrace Steps Up',
      subcat: 'Tunneling',
      params: [
        { val: 4, label: '4 Steps', desc: 'Builds 4 terraced stone steps ascending ahead.' },
        { val: 6, label: '6 Steps', desc: 'Builds 6 terraced stone steps upward.' },
        { val: 8, label: '8 Steps', desc: 'Builds an 8-step grand stone staircase.' },
        { val: 10, label: '10 Steps', desc: 'Builds a 10-step skyward stone ascent.' },
      ],
    },
    {
      op: 'fill_pool',
      title: 'Create Water Basin',
      subcat: 'Hydrology',
      params: [
        { val: 3, label: '3×3 Pond', desc: 'Carves and fills a 3×3 reflecting pool ahead.' },
        { val: 5, label: '5×5 Oasis', desc: 'Creates a 5×5 stone-lined water basin.' },
        { val: 7, label: '7×7 Lagoon', desc: 'Excavates and fills a 7×7 lagoon ahead.' },
        { val: 9, label: '9×9 Lake', desc: 'Carves a 9×9 tranquil lake ahead.' },
      ],
    },
    {
      op: 'drain_water',
      title: 'Evaporate Nearby Water',
      subcat: 'Hydrology',
      params: [
        { val: 3, label: '3m', desc: 'Drains standing water within 3 blocks.' },
        { val: 5, label: '5m', desc: 'Drains standing water within 5 blocks.' },
        { val: 7, label: '7m', desc: 'Drains flooded pools within 7 blocks.' },
        { val: 9, label: '9m', desc: 'Pumps dry all water within 9 blocks.' },
      ],
    },
    {
      op: 'freeze_water',
      title: 'Flash-Freeze Water to Ice',
      subcat: 'Climate Shaper',
      params: [
        { val: 3, label: '3m', desc: 'Freezes water into solid glacier ice within 3m.' },
        { val: 5, label: '5m', desc: 'Freezes water into solid ice bridge within 5m.' },
        { val: 7, label: '7m', desc: 'Freezes water across a 7m radius.' },
        { val: 9, label: '9m', desc: 'Turns water to traversable ice across 9m.' },
      ],
    },
    {
      op: 'thaw_ice',
      title: 'Melt Snow & Ice',
      subcat: 'Climate Shaper',
      params: [
        { val: 3, label: '3m', desc: 'Thaws snow & glacier ice within 3m radius.' },
        { val: 5, label: '5m', desc: 'Thaws snow & ice within 5m radius.' },
        { val: 7, label: '7m', desc: 'Clears winter frost in a 7m radius.' },
        { val: 9, label: '9m', desc: 'Thaws all snow and ice within 9m.' },
      ],
    },
    {
      op: 'torch_ring',
      title: 'Deploy Amber Torch Perimeter',
      subcat: 'Lighting',
      params: [
        { val: 2, label: '2m Ring', desc: 'Places 4 torches cleanly around your position.' },
        { val: 3, label: '3m Ring', desc: 'Places 6 perimeter torches at 3m.' },
        { val: 5, label: '5m Ring', desc: 'Lights an 8-torch camp circle at 5m.' },
        { val: 7, label: '7m Ring', desc: 'Deploys a 12-torch frontier beacon ring.' },
      ],
    },
    {
      op: 'bounce_track',
      title: 'Lay Spring Pad Runway',
      subcat: 'Traversal',
      params: [
        { val: 2, label: '2 Pads', desc: 'Places 2 Spring Pads in sequence ahead.' },
        { val: 3, label: '3 Pads', desc: 'Places 3 Spring Pads forward for chain jumps.' },
        { val: 4, label: '4 Pads', desc: 'Lays a 4-pad sky launch course ahead.' },
        { val: 5, label: '5 Pads', desc: 'Constructs a 5-pad long kinetic bounce track.' },
      ],
    },
    {
      op: 'quarry_blast',
      title: 'Controlled Quarry Charge',
      subcat: 'Demolition',
      params: [
        { val: 2, label: 'Light (2m)', desc: 'Blasts a 2m pocket ahead & drops mined blocks.' },
        { val: 3, label: 'Standard (3m)', desc: 'Blasts a 3m quarry cut with safe shockwave.' },
        { val: 4, label: 'Heavy (4m)', desc: 'Charges a 4m rock-breaking blast ahead.' },
        { val: 5, label: 'Mega (5m)', desc: 'Clears a 5m mining crater with block drops.' },
      ],
    },
    {
      op: 'cobble_road',
      title: 'Pave Cobblestone Road',
      subcat: 'Infrastructure',
      params: [
        { val: 6, label: '6m', desc: 'Paves a 3-wide cobblestone road 6m forward.' },
        { val: 10, label: '10m', desc: 'Paves a 3-wide cobblestone road 10m forward.' },
        { val: 14, label: '14m', desc: 'Paves a 3-wide cobblestone road 14m forward.' },
        { val: 18, label: '18m', desc: 'Builds an 18m village highway ahead.' },
      ],
    },
  ];

  for (const spec of terraformSpecs) {
    for (const p of spec.params) {
      push(
        `terra_${spec.op}_${p.val}`,
        `${spec.title} (${p.label})`,
        'terraform',
        spec.subcat,
        p.desc,
        { kind: 'terraform_op', op: spec.op, param: p.val },
      );
    }
  }

  const floraSpecies: { id: FloraSpeciesId; label: string }[] = [
    { id: 'oak_tree', label: 'Oak Tree' },
    { id: 'sakura_tree', label: 'Sakura Blossom' },
    { id: 'pine_tree', label: 'Snow Pine' },
    { id: 'bamboo_clump', label: 'Jade Bamboo' },
    { id: 'shroomlight', label: 'Giant Shroomlight' },
    { id: 'cactus_pillar', label: 'Desert Pillar' },
    { id: 'crystal_spire', label: 'Crystal Spire' },
    { id: 'amethyst_cluster', label: 'Amethyst Geode' },
  ];
  const floraPatterns: { id: FloraPatternId; label: string; desc: string }[] = [
    { id: 'single', label: 'Single Specimen', desc: 'Plants one grounded specimen ahead.' },
    { id: 'twin', label: 'Twin Pair', desc: 'Plants two flanking specimens ahead.' },
    { id: 'grove', label: 'Triangle Grove', desc: 'Grows a 3-point mini grove in front.' },
    { id: 'avenue', label: 'Avenue Row', desc: 'Lines 4 specimens down a scenic row.' },
    { id: 'ring', label: 'Sacred Circle', desc: 'Surrounds the clearing with a 6-point ring.' },
    { id: 'tall', label: 'Giant Variant', desc: 'Grows an extra-tall towering specimen ahead.' },
    { id: 'canopy', label: 'Lush Overgrowth', desc: 'Spreads rich foliage clusters nearby.' },
    { id: 'arch', label: 'Gatehouse Arch', desc: 'Shapes a natural twin-pillar arch ahead.' },
  ];

  for (const sp of floraSpecies) {
    for (const pat of floraPatterns) {
      push(
        `flora_${sp.id}_${pat.id}`,
        `Grow ${sp.label}: ${pat.label}`,
        'terraform',
        'Botany & Crystal Growth',
        pat.desc,
        { kind: 'plant_flora', species: sp.id, pattern: pat.id },
      );
    }
  }

  // =========================================================================
  // 3. COMBAT & MAGIC: 80 Spells + 10 Weapon Mastery + 16 Summons + 14 Arts = 120
  // =========================================================================
  const elements: {
    id: 'fire' | 'ice' | 'storm' | 'arcane' | 'shadow';
    label: string;
    color: number;
    baseDmg: number;
    splash: number;
    slow: number;
  }[] = [
    { id: 'fire', label: 'Solar Fire', color: 0xff6b2b, baseDmg: 24, splash: 2.5, slow: 0 },
    { id: 'ice', label: 'Glacial Ice', color: 0x72ebff, baseDmg: 20, splash: 1.4, slow: 3.5 },
    { id: 'storm', label: 'Storm Volt', color: 0xffe26a, baseDmg: 26, splash: 1.8, slow: 1.0 },
    { id: 'arcane', label: 'Arcane Prism', color: 0xb97dff, baseDmg: 25, splash: 2.0, slow: 1.5 },
    { id: 'shadow', label: 'Shadow Void', color: 0xd94dff, baseDmg: 30, splash: 1.6, slow: 2.0 },
  ];
  const spellPatterns: {
    id: 'bolt' | 'fan' | 'nova' | 'barrage';
    label: string;
    count: number;
    desc: string;
  }[] = [
    { id: 'bolt', label: 'Lance', count: 1, desc: 'Fires a focused directional energy bolt.' },
    { id: 'fan', label: 'Triple Volley', count: 3, desc: 'Launches a 3-projectile spread forward.' },
    { id: 'nova', label: '8-Way Nova', count: 8, desc: 'Radiates an 8-directional spell ring around you.' },
    { id: 'barrage', label: 'Star Barrage', count: 5, desc: 'Fires a rapid 5-arc fan across the battlefield.' },
  ];
  const tiers: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];
  const numerals = ['I', 'II', 'III', 'IV'];

  for (const el of elements) {
    for (const pat of spellPatterns) {
      for (const tier of tiers) {
        const dmg = el.baseDmg + (tier - 1) * 10;
        const splash = pat.id === 'bolt' ? el.splash : el.splash * 0.8 + tier * 0.3;
        push(
          `spell_${el.id}_${pat.id}_t${tier}`,
          `Cast ${el.label} ${pat.label} ${numerals[tier - 1]}`,
          'combat',
          `${el.label} Magic`,
          `${pat.desc} (${dmg} DMG${el.slow > 0 ? ', chills foes' : ''})`,
          {
            kind: 'cast_spell',
            element: el.id,
            pattern: pat.id,
            tier,
            color: el.color,
            damage: dmg,
            projectileCount: pat.count,
            splashRadius: Number(splash.toFixed(1)),
            slowDuration: el.slow,
          },
        );
      }
    }
  }

  for (const weaponId of Object.keys(WEAPON_STATS) as WeaponItemId[]) {
    const def = ITEM_DEFINITIONS[weaponId];
    const stats = WEAPON_STATS[weaponId];
    push(
      `mastery_${weaponId}`,
      `Weapon Art: ${def.name}`,
      'combat',
      'Weapon Mastery',
      `Equips & unleashes a boosted ${def.name} strike (${Math.round(stats.damage * 1.4)} DMG).`,
      { kind: 'weapon_mastery', weaponId },
    );
  }

  const enemyKinds: { kind: EnemyKind; label: string }[] = [
    { kind: 'slime', label: 'Moss Slime' },
    { kind: 'wisp', label: 'Spore Wisp' },
    { kind: 'beetle', label: 'Cinder Beetle' },
    { kind: 'golem', label: 'Stone Golem' },
  ];
  const summonForms: { id: string; label: string; count: number; elite: boolean }[] = [
    { id: '1x', label: 'Scout (×1)', count: 1, elite: false },
    { id: '2x', label: 'Pair (×2)', count: 2, elite: false },
    { id: '3x', label: 'Pack (×3)', count: 3, elite: false },
    { id: 'elite', label: 'Champion Duo', count: 2, elite: true },
  ];
  for (const ek of enemyKinds) {
    for (const sf of summonForms) {
      push(
        `summon_${ek.kind}_${sf.id}`,
        `Summon ${ek.label} ${sf.label}`,
        'combat',
        'Arena Spawner',
        `Spawns ${sf.count} ${sf.elite ? 'empowered ' : ''}${ek.label} ahead for combat practice & drops.`,
        { kind: 'summon_enemy', enemyKind: ek.kind, count: sf.count, elite: sf.elite },
      );
    }
  }

  const tacticalArts: {
    id: string;
    name: string;
    desc: string;
    art:
      | 'shockwave'
      | 'frost_nova'
      | 'vanquish'
      | 'dash'
      | 'meteor_slam'
      | 'healing_wind'
      | 'guard_aura'
      | 'pacify';
    value: number;
  }[] = [
    { id: 'art_shock_4', name: 'Repulse Wave (4m)', desc: 'Knocks back nearby enemies within 4m.', art: 'shockwave', value: 4 },
    { id: 'art_shock_7', name: 'Repulse Wave (7m)', desc: 'Hurls enemies backward across 7m.', art: 'shockwave', value: 7 },
    { id: 'art_shock_10', name: 'Titanic Shockwave (10m)', desc: 'Massive 10m knockback & 25 DMG.', art: 'shockwave', value: 10 },
    { id: 'art_frost_4', name: 'Chilling Pulse (4m)', desc: 'Slows enemies inside 4m for 5s.', art: 'frost_nova', value: 4 },
    { id: 'art_frost_7', name: 'Deep Freeze Aura (7m)', desc: 'Slows enemies inside 7m for 7s.', art: 'frost_nova', value: 7 },
    { id: 'art_frost_10', name: 'Blizzard Field (10m)', desc: 'Freezes enemies in 10m & deals 18 DMG.', art: 'frost_nova', value: 10 },
    { id: 'art_vanquish_8', name: 'Smite Threats (8m)', desc: 'Defeats foes within 8m for instant loot.', art: 'vanquish', value: 8 },
    { id: 'art_vanquish_16', name: 'Radiant Purge (16m)', desc: 'Clears all hostile creatures within 16m.', art: 'vanquish', value: 16 },
    { id: 'art_dash_5', name: 'Windstep Dash (5m)', desc: 'Launches forward 5m with brief invulnerability.', art: 'dash', value: 5 },
    { id: 'art_dash_10', name: 'Shadow Blink (10m)', desc: 'Surges 10m ahead cleanly.', art: 'dash', value: 10 },
    { id: 'art_meteor_slam', name: 'Meteor Ground Slam', desc: 'Deals 48 AoE slam damage around player.', art: 'meteor_slam', value: 48 },
    { id: 'art_healing_wind', name: 'Sanctuary Healing Wind', desc: 'Restores +45 HP and pushes enemies back.', art: 'healing_wind', value: 45 },
    { id: 'art_guard_aura', name: 'Aegis Ward (6s)', desc: 'Grants 6 seconds of damage immunity.', art: 'guard_aura', value: 6 },
    { id: 'art_pacify', name: 'Peace Bell Pulse', desc: 'Stuns and pushes back all foes within 12m.', art: 'pacify', value: 12 },
  ];
  for (const a of tacticalArts) {
    push(a.id, a.name, 'combat', 'Tactical Combat Arts', a.desc, {
      kind: 'tactical_art',
      art: a.art,
      value: a.value,
    });
  }

  // =========================================================================
  // 4. WORLD & WARP (NAVIGATION): 20 Warps + 20 Beacons + 16 Clocks + 14 Landmarks + 50 Moves/Cams = 120
  // =========================================================================
  for (const biome of BIOME_CATALOG) {
    push(
      `warp_biome_${biome.id}`,
      `Warp: ${biome.name}`,
      'navigation',
      '20-Biome Waystones',
      `Teleports instantly to ${biome.name} (${biome.climate}).`,
      { kind: 'warp_biome', biomeId: biome.id, buildBeacon: false },
    );
  }
  for (const biome of BIOME_CATALOG) {
    push(
      `beacon_biome_${biome.id}`,
      `Expedition Camp: ${biome.name}`,
      'navigation',
      'Outpost Landings',
      `Warps to ${biome.name} and places a lit cobblestone camp beacon.`,
      { kind: 'warp_biome', biomeId: biome.id, buildBeacon: true },
    );
  }

  const timePresets: { id: string; label: string; tod: number; relative?: boolean }[] = [
    { id: 'dawn_530', label: '05:30 First Dawn', tod: 0.16 },
    { id: 'sunrise_630', label: '06:30 Golden Sunrise', tod: 0.21 },
    { id: 'morning_830', label: '08:30 Crisp Morning', tod: 0.28 },
    { id: 'midmorning_10', label: '10:00 High Sun', tod: 0.34 },
    { id: 'noon_12', label: '12:00 Bright Noon', tod: 0.41 },
    { id: 'afternoon_1430', label: '14:30 Warm Afternoon', tod: 0.49 },
    { id: 'golden_1630', label: '16:30 Golden Hour', tod: 0.56 },
    { id: 'sunset_18', label: '18:00 Amber Sunset', tod: 0.62 },
    { id: 'dusk_19', label: '19:00 Violet Dusk', tod: 0.67 },
    { id: 'twilight_20', label: '20:00 Starlight Twilight', tod: 0.71 },
    { id: 'evening_21', label: '21:00 Moonrise', tod: 0.76 },
    { id: 'nightfall_2230', label: '22:30 Nightfall', tod: 0.82 },
    { id: 'midnight_00', label: '00:00 Midnight Owl Hour', tod: 0.9 },
    { id: 'deepnight_02', label: '02:00 Deep Starlight', tod: 0.96 },
    { id: 'predawn_04', label: '04:00 Pre-Dawn Mist', tod: 0.08 },
    { id: 'advance_3h', label: 'Advance Clock +3 Hours', tod: 0.125, relative: true },
  ];
  for (const tp of timePresets) {
    push(
      `time_${tp.id}`,
      `Set Time: ${tp.label}`,
      'navigation',
      'Solar Clock',
      tp.relative ? 'Advances the sky cycle forward by 3 hours.' : `Sets sky lighting to ${tp.label}.`,
      { kind: 'set_time', timeOfDay: tp.tod, relative: tp.relative },
    );
  }

  const waypoints: { id: string; name: string; x: number; y: number; z: number; sub: string }[] = [
    { id: 'npc_rowan', name: 'Visit Elder Rowan (Oakhaven)', x: 2.5, y: 12, z: -2.5, sub: 'Villagers' },
    { id: 'npc_clara', name: 'Visit Baker Clara (Bakery)', x: -8.5, y: 12, z: -5.5, sub: 'Villagers' },
    { id: 'npc_torin', name: 'Visit Blacksmith Torin (Forge)', x: 9.5, y: 12, z: -5.5, sub: 'Villagers' },
    { id: 'npc_pip', name: 'Visit Collector Pip (Well)', x: 5.5, y: 12, z: 3.5, sub: 'Villagers' },
    { id: 'npc_zayn', name: 'Visit Merchant Zayn (Duneside)', x: -46.5, y: 13, z: 3.5, sub: 'Villagers' },
    { id: 'npc_hana', name: 'Visit Scholar Hana (Sakura)', x: 84.5, y: 13, z: -90.5, sub: 'Villagers' },
    { id: 'npc_kael', name: 'Visit Ranger Kael (Frosthaven)', x: 3.5, y: 14, z: -102.5, sub: 'Villagers' },
    { id: 'loc_campfire', name: 'Go to Sunmeadow Campfire', x: -3.5, y: 12, z: 12.5, sub: 'Secret Landmarks' },
    { id: 'loc_signpost', name: 'Go to Whispering Woods Sign', x: 18.5, y: 12, z: -15.5, sub: 'Secret Landmarks' },
    { id: 'loc_duck', name: 'Go to Oasis Rubber Duck', x: -53.5, y: 12, z: 4.5, sub: 'Secret Landmarks' },
    { id: 'loc_well', name: 'Go to Desert Wishing Well', x: -48.5, y: 12, z: -3.5, sub: 'Secret Landmarks' },
    { id: 'loc_cloud', name: 'Go to Cloudspire Summit', x: 0.5, y: 24, z: -2.5, sub: 'Secret Landmarks' },
    { id: 'loc_dev', name: 'Go to Dev Vault Entrance', x: 31.5, y: 5, z: -14.5, sub: 'Secret Landmarks' },
    { id: 'loc_owl', name: 'Go to Midnight Owl Shrine', x: 14.5, y: 12, z: 18.5, sub: 'Secret Landmarks' },
  ];
  for (const wp of waypoints) {
    push(
      `locate_${wp.id}`,
      wp.name,
      'navigation',
      wp.sub,
      `Teleports safely to (${Math.round(wp.x)}, ${Math.round(wp.y)}, ${Math.round(wp.z)}).`,
      { kind: 'warp_coords', x: wp.x, y: wp.y, z: wp.z, label: wp.name, snapSurface: wp.id !== 'loc_dev' && wp.id !== 'loc_cloud' },
    );
  }

  // 50 Spatial Movement, Surface Recall & Camera Presets
  push('move_spawn_recall', 'Recall to Oakhaven Spawn', 'navigation', 'Recall & Rescue', 'Returns safely to the Sunmeadow spawn clearing.', {
    kind: 'move_offset',
    mode: 'spawn',
  });
  push('move_surface_snap', 'Surface Emergency Rescue', 'navigation', 'Recall & Rescue', 'Lifts you cleanly onto open terrain above ground.', {
    kind: 'move_offset',
    mode: 'surface',
  });
  for (const h of [5, 10, 20, 35]) {
    push(`move_ascend_${h}`, `Ascend Skyward (+${h}m)`, 'navigation', 'Vertical Boost', `Lifts you ${h} blocks straight up.`, {
      kind: 'move_offset',
      mode: 'vertical',
      dy: h,
    });
  }
  const cardinals: { id: string; label: string; dx: number; dz: number }[] = [
    { id: 'north', label: 'North', dx: 0, dz: -1 },
    { id: 'south', label: 'South', dx: 0, dz: 1 },
    { id: 'east', label: 'East', dx: 1, dz: 0 },
    { id: 'west', label: 'West', dx: -1, dz: 0 },
  ];
  for (const c of cardinals) {
    for (const d of [10, 25, 50, 100]) {
      push(
        `leap_${c.id}_${d}`,
        `Blink ${c.label} (${d}m)`,
        'navigation',
        'Cardinal Traversal',
        `Teleports ${d} blocks ${c.label} onto safe surface.`,
        { kind: 'move_offset', mode: 'cardinal', dx: c.dx * d, dz: c.dz * d },
      );
    }
  }
  for (const d of [4, 8, 15, 30]) {
    push(`step_forward_${d}`, `Blink Forward (${d}m)`, 'navigation', 'Directional Stride', `Moves ${d}m in your facing direction.`, {
      kind: 'move_offset',
      mode: 'forward',
      dx: d,
    });
  }
  const faceDirs: { id: string; label: string; yaw: number }[] = [
    { id: 'n', label: 'North', yaw: 0 },
    { id: 'ne', label: 'Northeast', yaw: -Math.PI * 0.25 },
    { id: 'e', label: 'East', yaw: -Math.PI * 0.5 },
    { id: 'se', label: 'Southeast', yaw: -Math.PI * 0.75 },
    { id: 's', label: 'South', yaw: Math.PI },
    { id: 'sw', label: 'Southwest', yaw: Math.PI * 0.75 },
    { id: 'w', label: 'West', yaw: Math.PI * 0.5 },
    { id: 'nw', label: 'Northwest', yaw: Math.PI * 0.25 },
  ];
  for (const fd of faceDirs) {
    push(`cam_face_${fd.id}`, `Align Camera: ${fd.label}`, 'navigation', 'Camera Angles', `Rotates camera to face ${fd.label}.`, {
      kind: 'camera_preset',
      yaw: fd.yaw,
    });
  }
  const pitches: { id: string; label: string; pitch: number }[] = [
    { id: 'low', label: 'Low Horizon View', pitch: 0.18 },
    { id: 'std', label: 'Standard Adventure View', pitch: 0.42 },
    { id: 'high', label: 'High Isometric View', pitch: 0.72 },
    { id: 'top', label: 'Top-Down Survey View', pitch: 1.02 },
  ];
  for (const p of pitches) {
    push(`cam_pitch_${p.id}`, `Camera Pitch: ${p.label}`, 'navigation', 'Camera Angles', `Tilts camera to ${p.label}.`, {
      kind: 'camera_preset',
      pitch: p.pitch,
    });
  }
  const zooms: { id: string; label: string; dist: number }[] = [
    { id: 'close', label: 'Close Focus (5m)', dist: 5.0 },
    { id: 'med', label: 'Standard (8.5m)', dist: 8.5 },
    { id: 'wide', label: 'Wide Field (11.5m)', dist: 11.5 },
    { id: 'vista', label: 'Panoramic Vista (14m)', dist: 14.0 },
  ];
  for (const z of zooms) {
    push(`cam_zoom_${z.id}`, `Camera Zoom: ${z.label}`, 'navigation', 'Camera Angles', `Sets orbit camera distance to ${z.label}.`, {
      kind: 'camera_preset',
      dist: z.dist,
    });
  }
  push('move_vel_clear', 'Zero Fall Momentum', 'navigation', 'Flight & Physics', 'Stops vertical fall speed mid-air.', {
    kind: 'move_offset',
    mode: 'velocity_clear',
  });
  push('move_moon_hop', 'High Kinetic Jump', 'navigation', 'Flight & Physics', 'Launches player into a high arc.', {
    kind: 'move_offset',
    mode: 'moon_hop',
  });
  push('move_rocket_launch', 'Skyward Geyser Launch', 'navigation', 'Flight & Physics', 'Propel upward with a burst of air particles.', {
    kind: 'move_offset',
    mode: 'rocket',
  });
  push('util_ping_villager_nav', 'Locate Nearest Villager', 'navigation', 'Scanners', 'Displays direction & distance to closest villager.', {
    kind: 'utility_action',
    utility: 'ping_villager',
  });
  push('util_ping_enemy_nav', 'Radar: Scan Nearest Threat', 'navigation', 'Scanners', 'Finds distance & direction to nearest creature.', {
    kind: 'utility_action',
    utility: 'ping_enemy',
  });
  push('util_inspect_biome_nav', 'Survey Current Biome', 'navigation', 'Scanners', 'Reports current biome climate and waystone coords.', {
    kind: 'utility_action',
    utility: 'inspect_biome',
  });
  push('util_inspect_coords_nav', 'Check World Coordinates', 'navigation', 'Scanners', 'Displays exact X / Y / Z coordinates and depth.', {
    kind: 'utility_action',
    utility: 'inspect_coords',
  });
  push('util_warp_nearest_village', 'Return to Nearest Village', 'navigation', 'Recall & Rescue', 'Teleports to the closest of the 3 settled villages.', {
    kind: 'utility_action',
    utility: 'warp_village',
  });

  // =========================================================================
  // 5. INVENTORY & CRAFT: 43 Grants + 43 Equips + 21 Recipes + 9 Slots + 6 Cosmetics + 12 Kits + 22 Transmute = 156
  // =========================================================================
  const allItemIds = Object.keys(ITEM_DEFINITIONS) as ItemId[];
  for (const itemId of allItemIds) {
    const def = ITEM_DEFINITIONS[itemId];
    const grantCount =
      def.isWeapon || itemId === 'pickaxe' || itemId === 'sundial_relic'
        ? 1
        : def.placeTile !== undefined
          ? 25
          : 5;
    push(
      `grant_${itemId}`,
      `Supply +${grantCount} ${def.name}`,
      'inventory',
      'Supply Chest',
      `Adds +${grantCount} ${def.name} to your Inventory Pack.`,
      { kind: 'grant_item', itemId, count: grantCount },
    );
  }
  for (const itemId of allItemIds) {
    const def = ITEM_DEFINITIONS[itemId];
    push(
      `equip_${itemId}`,
      `Quick-Equip: ${def.name}`,
      'inventory',
      'Hotbar Bindings',
      `Equips ${def.name} directly onto your active hotbar slot.`,
      { kind: 'equip_item', itemId },
    );
  }
  for (const recipe of CRAFTING_RECIPES) {
    const out = ITEM_DEFINITIONS[recipe.outputId];
    push(
      `autocraft_${recipe.id}`,
      `Forge Recipe: ${recipe.outputCount}× ${out.name}`,
      'inventory',
      'Instant Workbench',
      `Crafts ${recipe.outputCount}× ${out.name} using your stored materials.`,
      { kind: 'craft_recipe', recipeId: recipe.id },
    );
  }
  for (let s = 0; s < 9; s++) {
    push(
      `slot_select_${s + 1}`,
      `Select Hotbar Slot ${s + 1}`,
      'inventory',
      'Hotbar Controls',
      `Switches active hand to Hotbar Slot ${s + 1}.`,
      { kind: 'select_slot', slotIndex: s },
    );
  }
  const cosmeticList: { key: keyof PlayerCosmetics; label: string; desc: string }[] = [
    { key: 'rainbowTrail', label: 'Rainbow Step Trail', desc: 'Toggles prismatic footsteps behind player.' },
    { key: 'duckHat', label: 'Golden Duck Hat', desc: 'Toggles the lagoon rubber duck crown.' },
    { key: 'gnomeCap', label: 'Barnaby Gnome Cap', desc: 'Toggles the subterranean red gnome cap.' },
    { key: 'devEspresso', label: 'Dev Espresso Aura', desc: 'Toggles 40% faster pickaxe mining speed.' },
    { key: 'moonBoots', label: 'Moonlight Boots', desc: 'Toggles low-gravity leap & fall shield.' },
    { key: 'windmillCharm', label: 'Windmill Gale Charm', desc: 'Toggles +20% running sprint boost.' },
  ];
  for (const c of cosmeticList) {
    push(
      `cosmetic_${c.key}`,
      `Toggle ${c.label}`,
      'inventory',
      'Costumes & Perks',
      c.desc,
      { kind: 'toggle_cosmetic', cosmeticKey: c.key },
    );
  }

  const kits: { id: string; name: string; desc: string; items: { id: ItemId; count: number }[]; healHp?: number }[] = [
    {
      id: 'kit_cottage',
      name: 'Cottage Mason Kit',
      desc: 'Grants Timber, Cobble, Brick, Terracotta Roof & Lantern Glass.',
      items: [
        { id: 'wood', count: 40 },
        { id: 'cobble', count: 40 },
        { id: 'roof_tile', count: 30 },
        { id: 'glass_glow', count: 16 },
      ],
    },
    {
      id: 'kit_sakura',
      name: 'Sakura Shrine Kit',
      desc: 'Grants Sakura Timber, Blossom Canopy, Bamboo & Torches.',
      items: [
        { id: 'sakura_wood', count: 40 },
        { id: 'sakura_leaves', count: 30 },
        { id: 'bamboo', count: 24 },
        { id: 'torch', count: 8 },
      ],
    },
    {
      id: 'kit_desert',
      name: 'Desert Citadel Kit',
      desc: 'Grants Carved Sandstone, Dune Sand, Red Terracotta & Gold.',
      items: [
        { id: 'sandstone', count: 45 },
        { id: 'terracotta', count: 35 },
        { id: 'sand', count: 30 },
        { id: 'gold', count: 4 },
      ],
    },
    {
      id: 'kit_arctic',
      name: 'Glacier Outpost Kit',
      desc: 'Grants Powder Snow, Glacier Ice, Frostbite Wand & Torches.',
      items: [
        { id: 'snow', count: 40 },
        { id: 'ice', count: 35 },
        { id: 'frost_wand', count: 1 },
        { id: 'torch', count: 10 },
      ],
    },
    {
      id: 'kit_volcano',
      name: 'Caldera Forge Kit',
      desc: 'Grants Volcanic Basalt, Ember Stone, Pyre Firestaff & Iron.',
      items: [
        { id: 'basalt', count: 40 },
        { id: 'ember_stone', count: 30 },
        { id: 'fire_staff', count: 1 },
        { id: 'iron', count: 6 },
      ],
    },
    {
      id: 'kit_wizard',
      name: 'Amethyst Arcane Kit',
      desc: 'Grants Amethyst Blocks, Crystal Greatsword, Crystals & Tonics.',
      items: [
        { id: 'amethyst', count: 35 },
        { id: 'crystal_blade', count: 1 },
        { id: 'crystal', count: 8 },
        { id: 'potion', count: 3 },
      ],
    },
    {
      id: 'kit_miner',
      name: 'Deep Miner Kit',
      desc: 'Grants Torches, Spring Pads, Powder Kegs & Coal.',
      items: [
        { id: 'torch', count: 24 },
        { id: 'bounce_pad', count: 4 },
        { id: 'tnt', count: 4 },
        { id: 'coal', count: 12 },
      ],
    },
    {
      id: 'kit_baker',
      name: 'Oakhaven Feast Kit',
      desc: 'Grants Honey Bread, Berry Tonics & heals +35 HP.',
      items: [
        { id: 'honey_bread', count: 5 },
        { id: 'potion', count: 4 },
      ],
      healHp: 35,
    },
    {
      id: 'kit_demo',
      name: 'Demolition Crew Kit',
      desc: 'Grants 8 Powder Kegs, 10 Sand & 10 Coal for blasting.',
      items: [
        { id: 'tnt', count: 8 },
        { id: 'sand', count: 10 },
        { id: 'coal', count: 10 },
      ],
    },
    {
      id: 'kit_ruins',
      name: 'Ancient Ruins Kit',
      desc: 'Grants Mossy Stone, Fieldstone, Lantern Glass & Ancient Coin.',
      items: [
        { id: 'mossy_stone', count: 40 },
        { id: 'stone', count: 40 },
        { id: 'glass_glow', count: 12 },
        { id: 'ancient_coin', count: 1 },
      ],
    },
    {
      id: 'kit_ranger',
      name: 'Highland Ranger Kit',
      desc: 'Grants Runic Crossbow, Stormcaller Spear & Swift Honey Bread.',
      items: [
        { id: 'crossbow', count: 1 },
        { id: 'storm_spear', count: 1 },
        { id: 'honey_bread', count: 4 },
      ],
    },
    {
      id: 'kit_master',
      name: 'Shadow Champion Kit',
      desc: 'Grants Shadow Katana, Mythril Shards, Rubies & Berry Tonics.',
      items: [
        { id: 'shadow_katana', count: 1 },
        { id: 'mythril', count: 4 },
        { id: 'ruby', count: 3 },
        { id: 'potion', count: 3 },
      ],
    },
  ];
  for (const k of kits) {
    push(k.id, k.name, 'inventory', 'Themed Loadout Kits', k.desc, {
      kind: 'apply_kit',
      items: k.items,
      healHp: k.healHp,
    });
  }

  const transmutes: {
    id: string;
    name: string;
    desc: string;
    mode: Extract<SandboxFunctionAction, { kind: 'transmute' }>['mode'];
    amount?: number;
  }[] = [
    { id: 'tr_magnet', name: 'Magnetize All Drops', desc: 'Collects all loose pickups within 45m straight into your pack.', mode: 'magnet', amount: 45 },
    { id: 'tr_gold_fountain', name: 'Treasure Drop Fountain', desc: 'Drops Gold, Crystals & Gems around you to collect.', mode: 'gold_fountain' },
    { id: 'tr_dirt_stone', name: 'Compress 10 Dirt -> 6 Stone', desc: 'Transmutes Loam Dirt into Fieldstone.', mode: 'dirt_to_stone' },
    { id: 'tr_stone_cobble', name: 'Chisel 8 Stone -> 14 Cobble', desc: 'Cuts Fieldstone into Village Cobble.', mode: 'stone_to_cobble' },
    { id: 'tr_smelt_iron', name: 'Smelt 2 Coal + Stone -> 4 Iron', desc: 'Refines ore fuel into forged Iron Ingots.', mode: 'smelt_iron' },
    { id: 'tr_gold_crystal', name: 'Crystallize 2 Gold -> 3 Crystal', desc: 'Converts Gold Nuggets into Cave Crystals.', mode: 'gold_to_crystal' },
    { id: 'tr_crystal_ruby', name: 'Press 3 Crystal -> 1 Ruby', desc: 'Condenses arcane crystals into a Cavern Ruby.', mode: 'crystal_to_ruby' },
    { id: 'tr_ruby_mythril', name: 'Alloy 1 Ruby + 2 Iron -> 2 Mythril', desc: 'Forges rare Mythril Shards.', mode: 'ruby_to_mythril' },
    { id: 'tr_bake_bread', name: 'Bake Fresh Honey Bread (×3)', desc: 'Adds 3 warm loaves of Honey Bread.', mode: 'bake_bread', amount: 3 },
    { id: 'tr_brew_potion', name: 'Brew Berry Tonic (×3)', desc: 'Distills 3 healing Berry Tonics.', mode: 'brew_potion', amount: 3 },
    { id: 'tr_wood_torches', name: 'Carve Wood -> 12 Torches', desc: 'Bundles Amber Torches for cavern exploration.', mode: 'wood_to_torches' },
    { id: 'tr_sand_glass', name: 'Melt Sand -> 12 Lantern Glass', desc: 'Fuses Dune Sand into glowing window blocks.', mode: 'sand_to_glass' },
    { id: 'tr_heal_25', name: 'First Aid (+25 HP)', desc: 'Restores 25 Health immediately.', mode: 'heal', amount: 25 },
    { id: 'tr_heal_50', name: 'Major Mend (+50 HP)', desc: 'Restores 50 Health immediately.', mode: 'heal', amount: 50 },
    { id: 'tr_heal_full', name: 'Full Vitality Restore', desc: 'Refills Health to 100%.', mode: 'heal', amount: 999 },
    { id: 'tr_maxhp_10', name: 'Vitality Blessing (+10 Max HP)', desc: 'Raises Max Health by 10 (up to 200).', mode: 'boost_max_hp', amount: 10 },
    { id: 'tr_maxhp_20', name: 'Titan Heart (+20 Max HP)', desc: 'Raises Max Health by 20 (up to 200).', mode: 'boost_max_hp', amount: 20 },
    { id: 'tr_swift_12', name: 'Swiftness Surge (12s)', desc: 'Grants +25% movement speed for 12s.', mode: 'swiftness', amount: 12 },
    { id: 'tr_swift_25', name: 'Gale Stride (25s)', desc: 'Grants +25% movement speed for 25s.', mode: 'swiftness', amount: 25 },
    { id: 'tr_restock_blocks', name: 'Restock +25 of All 19 Blocks', desc: 'Adds +25 to every building block material.', mode: 'restock_blocks', amount: 25 },
    { id: 'tr_unlock_weapons', name: 'Armory Master: All 10 Weapons', desc: 'Unlocks all 10 melee, ranged & magic weapons.', mode: 'unlock_weapons' },
    { id: 'tr_fill_utility', name: 'Refill Adventure Utility Belt', desc: 'Stocks Torches, Spring Pads, Kegs & Tonics.', mode: 'fill_utility' },
  ];
  for (const t of transmutes) {
    push(t.id, t.name, 'inventory', 'Alchemy & Upgrades', t.desc, {
      kind: 'transmute',
      mode: t.mode,
      amount: t.amount,
    });
  }

  // =========================================================================
  // 6. SANDBOX, AUDIO & FX: 36 Music + 36 Fireworks + 24 Rules/World + 24 Diagnostics = 120
  // =========================================================================
  const notes: { id: string; label: string; freq: number }[] = [
    { id: 'c4', label: 'C4', freq: 261.63 },
    { id: 'cs4', label: 'C#4', freq: 277.18 },
    { id: 'd4', label: 'D4', freq: 293.66 },
    { id: 'ds4', label: 'D#4', freq: 311.13 },
    { id: 'e4', label: 'E4', freq: 329.63 },
    { id: 'f4', label: 'F4', freq: 349.23 },
    { id: 'fs4', label: 'F#4', freq: 369.99 },
    { id: 'g4', label: 'G4', freq: 392.0 },
    { id: 'gs4', label: 'G#4', freq: 415.3 },
    { id: 'a4', label: 'A4', freq: 440.0 },
    { id: 'as4', label: 'A#4', freq: 466.16 },
    { id: 'b4', label: 'B4', freq: 493.88 },
    { id: 'c5', label: 'C5', freq: 523.25 },
    { id: 'cs5', label: 'C#5', freq: 554.37 },
    { id: 'd5', label: 'D5', freq: 587.33 },
    { id: 'ds5', label: 'D#5', freq: 622.25 },
    { id: 'e5', label: 'E5', freq: 659.25 },
    { id: 'f5', label: 'F5', freq: 698.46 },
    { id: 'fs5', label: 'F#5', freq: 739.99 },
    { id: 'g5', label: 'G5', freq: 783.99 },
    { id: 'gs5', label: 'G#5', freq: 830.61 },
    { id: 'a5', label: 'A5', freq: 880.0 },
    { id: 'as5', label: 'A#5', freq: 932.33 },
    { id: 'b5', label: 'B5', freq: 987.77 },
  ];
  for (const n of notes) {
    push(
      `sfx_note_${n.id}`,
      `Synth Tone: ${n.label} (${Math.round(n.freq)}Hz)`,
      'sandbox',
      'Musical Synthesizer',
      `Plays tuned ${n.label} synth chime with spark FX.`,
      { kind: 'play_sound_fn', freqs: [n.freq], wave: 'triangle' },
    );
  }
  const chords: {
    id: string;
    name: string;
    freqs: number[];
    wave: 'sine' | 'triangle' | 'square' | 'sawtooth';
    special?: 'purr' | 'squeak' | 'bell' | 'secret' | 'fanfare';
  }[] = [
    { id: 'chord_cmaj', name: 'Chord: C Major Dawn', freqs: [261.63, 329.63, 392.0, 523.25], wave: 'triangle' },
    { id: 'chord_gmaj', name: 'Chord: G Major Horizon', freqs: [392.0, 493.88, 587.33, 783.99], wave: 'triangle' },
    { id: 'chord_dmin', name: 'Chord: D Minor Cavern', freqs: [293.66, 349.23, 440.0, 587.33], wave: 'sine' },
    { id: 'chord_amin', name: 'Chord: A Minor Twilight', freqs: [220.0, 261.63, 329.63, 440.0], wave: 'sine' },
    { id: 'chord_fmaj7', name: 'Chord: F Maj7 Sakura', freqs: [349.23, 440.0, 523.25, 659.25], wave: 'triangle' },
    { id: 'chord_pent', name: 'Arpeggio: Jade Pentatonic', freqs: [523.25, 587.33, 659.25, 783.99, 880.0], wave: 'sine' },
    { id: 'chord_aurora', name: 'Arpeggio: Aurora Shimmer', freqs: [440.0, 554.37, 659.25, 880.0, 1108.73], wave: 'triangle' },
    { id: 'sfx_bell', name: 'Chime: Oakhaven Tower Bell', freqs: [587.33], wave: 'sine', special: 'bell' },
    { id: 'sfx_fanfare', name: 'Sound: Heroic Victory Fanfare', freqs: [523.25, 659.25, 783.99, 1046.5], wave: 'square', special: 'fanfare' },
    { id: 'sfx_secret', name: 'Sound: Discovery Jingle', freqs: [523.25, 659.25, 783.99, 1046.5], wave: 'triangle', special: 'secret' },
    { id: 'sfx_purr', name: 'Sound: Bramble Cat Purr', freqs: [110], wave: 'triangle', special: 'purr' },
    { id: 'sfx_squeak', name: 'Sound: Oasis Duck Squeak', freqs: [980], wave: 'sine', special: 'squeak' },
  ];
  for (const ch of chords) {
    push(ch.id, ch.name, 'sandbox', 'Chords & Soundboard', 'Plays multi-voice procedural Web Audio synthesis.', {
      kind: 'play_sound_fn',
      freqs: ch.freqs,
      wave: ch.wave,
      special: ch.special,
    });
  }

  const fireworkPalettes: { id: string; label: string; color: number }[] = [
    { id: 'gold', label: 'Sunburst Gold', color: 0xffe066 },
    { id: 'crimson', label: 'Crimson Ember', color: 0xff5555 },
    { id: 'emerald', label: 'Emerald Leaf', color: 0x55ee88 },
    { id: 'cyan', label: 'Glacier Cyan', color: 0x6ef7ff },
    { id: 'violet', label: 'Amethyst Violet', color: 0xc27bff },
    { id: 'sakura', label: 'Sakura Rose', color: 0xff94c2 },
    { id: 'amber', label: 'Honey Amber', color: 0xffa938 },
    { id: 'cobalt', label: 'Sapphire Blue', color: 0x4b8cff },
    { id: 'lime', label: 'Shroomlight Lime', color: 0xaaff44 },
    { id: 'coral', label: 'Reef Coral', color: 0xff7b66 },
    { id: 'lavender', label: 'Lavender Mist', color: 0xd4a6ff },
    { id: 'frost', label: 'Polar Frost', color: 0xd8f8ff },
    { id: 'magma', label: 'Caldera Magma', color: 0xff621a },
    { id: 'jade', label: 'Bamboo Jade', color: 0x45d896 },
    { id: 'pearl', label: 'Cloud Pearl', color: 0xfff8e6 },
    { id: 'ruby', label: 'Cavern Ruby', color: 0xff3366 },
    { id: 'teal', label: 'Lagoon Teal', color: 0x2de0c4 },
    { id: 'ochre', label: 'Savanna Ochre', color: 0xe6b85c },
  ];
  for (const fp of fireworkPalettes) {
    push(
      `fx_fountain_${fp.id}`,
      `Firework Fountain: ${fp.label}`,
      'sandbox',
      'Particle Shows',
      `Launches a tall ${fp.label} particle fountain overhead.`,
      { kind: 'firework_show', color: fp.color, style: 'fountain', count: 28 },
    );
    push(
      `fx_nova_${fp.id}`,
      `Skyburst Ring: ${fp.label}`,
      'sandbox',
      'Particle Shows',
      `Detonates a bright ${fp.label} star ring in the sky.`,
      { kind: 'firework_show', color: fp.color, style: 'nova', count: 32 },
    );
  }

  const ruleToggles: {
    id: string;
    name: string;
    desc: string;
    modifier: keyof SandboxModifiers;
  }[] = [
    { id: 'rule_moon_gravity', name: 'Rule: Moon Gravity Toggle', desc: 'Toggles reduced gravity and higher jumps.', modifier: 'moonGravity' },
    { id: 'rule_super_speed', name: 'Rule: Super Sprint Toggle', desc: 'Toggles 1.55× movement speed multiplier.', modifier: 'superSpeed' },
    { id: 'rule_turbo_mine', name: 'Rule: Instant Pickaxe Toggle', desc: 'Toggles single-swing instant block mining.', modifier: 'turboMining' },
    { id: 'rule_time_freeze', name: 'Rule: Freeze Sky Clock Toggle', desc: 'Locks the sun/moon cycle at current hour.', modifier: 'timeFreeze' },
    { id: 'rule_god_shield', name: 'Rule: Sanctuary Shield Toggle', desc: 'Prevents enemy & fall damage while exploring.', modifier: 'godShield' },
    { id: 'rule_infinite_build', name: 'Rule: Infinite Blocks Toggle', desc: 'Places blocks without consuming inventory counts.', modifier: 'infiniteBuild' },
  ];
  for (const rt of ruleToggles) {
    push(rt.id, rt.name, 'sandbox', 'Sandbox Rules', rt.desc, {
      kind: 'toggle_modifier',
      modifier: rt.modifier,
    });
  }

  const terrainPresets: { style: TerrainStyle; label: string }[] = [
    { style: 'valley', label: 'Rolling Valley' },
    { style: 'highlands', label: 'Highland Peaks' },
    { style: 'archipelago', label: 'Island Archipelago' },
    { style: 'mesas', label: 'Terraced Mesas' },
  ];
  for (const tp of terrainPresets) {
    push(
      `world_style_${tp.style}`,
      `Regenerate Terrain: ${tp.label}`,
      'sandbox',
      'World Generator',
      `Rebuilds world with ${tp.label} elevation profile.`,
      { kind: 'world_regen', terrainStyle: tp.style },
    );
  }

  const namedSeeds = [
    'Hollowvale',
    '4207',
    'Aurora',
    'SakuraMist',
    'Frostbite',
    'EmberPeak',
    'EmeraldIsle',
    'CrystalDeep',
    'SkyHaven',
    'Starlight',
  ];
  for (const ns of namedSeeds) {
    push(
      `world_seed_${ns.toLowerCase()}`,
      `Load World Seed "${ns}"`,
      'sandbox',
      'Seed Presets',
      `Generates the 600×600 realm using seed "${ns}".`,
      { kind: 'world_regen', seedLabel: ns },
    );
  }
  push('world_seed_random', 'Generate Random Seed World', 'sandbox', 'Seed Presets', 'Creates a brand-new random 600×600 seed.', {
    kind: 'world_regen',
    randomSeed: true,
  });
  push('rule_clear_enemies_pack', 'Clear All Active Hostiles', 'sandbox', 'World Cleanup', 'Banishes nearby enemies without combat.', {
    kind: 'transmute',
    mode: 'clear_hostiles',
  });
  push('rule_clear_proj', 'Clear Active Projectiles', 'sandbox', 'World Cleanup', 'Clears all mid-air projectiles & spores.', {
    kind: 'utility_action',
    utility: 'clear_projectiles',
  });
  push('rule_firework_trio', 'Launch Festival Firework Trio', 'sandbox', 'Particle Shows', 'Fires three synchronized sky bursts.', {
    kind: 'utility_action',
    utility: 'firework_trio',
  });

  const utilities: {
    id: string;
    name: string;
    sub: string;
    desc: string;
    utility: Extract<SandboxFunctionAction, { kind: 'utility_action' }>['utility'];
  }[] = [
    { id: 'util_hint', name: 'Oracle: Next Secret Clue', sub: 'Journal Helper', desc: 'Shows a clue for the next undiscovered Easter egg.', utility: 'reveal_hint' },
    { id: 'util_biome', name: 'Atlas: Current Biome Report', sub: 'Journal Helper', desc: 'Displays biome name, climate & waystone.', utility: 'inspect_biome' },
    { id: 'util_coords', name: 'Compass: Read Position & Depth', sub: 'Diagnostics', desc: 'Prints exact player XYZ and cavern depth.', utility: 'inspect_coords' },
    { id: 'util_scan', name: 'Survey Nearby Solid Blocks', sub: 'Diagnostics', desc: 'Counts blocks in a 5×5×5 region around player.', utility: 'scan_blocks' },
    { id: 'util_cam_reset', name: 'Reset Orbit Camera', sub: 'Camera & UI', desc: 'Restores default camera yaw, pitch & zoom.', utility: 'reset_camera' },
    { id: 'util_hp_reset', name: 'Restore Health & Halt Fall', sub: 'Recovery', desc: 'Restores full HP and clears downward momentum.', utility: 'reset_health' },
    { id: 'util_mute', name: 'Toggle Audio Mute [M]', sub: 'Audio Control', desc: 'Mutes or unmutes procedural Web Audio SFX.', utility: 'toggle_mute' },
    { id: 'util_halo', name: 'Summon Golden Halo Burst', sub: 'Visual Flair', desc: 'Emits a bright celebratory gold aura around player.', utility: 'halo_fx' },
    { id: 'util_campfire', name: 'Place Roadside Hearth Ahead', sub: 'Camp Props', desc: 'Sets down a stone plinth with two glowing torches.', utility: 'place_campfire' },
    { id: 'util_anvil', name: 'Set Field Forge Plinth', sub: 'Camp Props', desc: 'Places a basalt forge pedestal ahead of player.', utility: 'place_anvil' },
    { id: 'util_lantern', name: 'Erect Tall Lantern Post', sub: 'Camp Props', desc: 'Builds a 3m timber post topped with Lantern Glass.', utility: 'place_lantern' },
    { id: 'util_clear_banners', name: 'Dismiss HUD Banners', sub: 'Camera & UI', desc: 'Clears active toast & dialogue notifications.', utility: 'clear_banners' },
    { id: 'util_drop_coin', name: 'Mint Lucky Ancient Coin', sub: 'Rewards', desc: 'Spawns an Ancient Coin pickup right in front.', utility: 'drop_coin' },
    { id: 'util_weapons_chk', name: 'Audit 10-Weapon Armory', sub: 'Journal Helper', desc: 'Summarizes how many of the 10 weapons you hold.', utility: 'check_weapons' },
    { id: 'util_biomes_chk', name: 'Audit 20-Biome Progress', sub: 'Journal Helper', desc: 'Reports how many of the 20 biomes you charted.', utility: 'check_biomes' },
    { id: 'util_secrets_chk', name: 'Audit 10-Secret Progress', sub: 'Journal Helper', desc: 'Reports discovered Easter eggs count.', utility: 'check_secrets' },
    { id: 'util_nearest_vil', name: 'Warp to Closest Village', sub: 'Quick Travel', desc: 'Warps to nearest of Oakhaven, Duneside or Frosthaven.', utility: 'warp_village' },
    { id: 'util_cloudspire', name: 'Ascend to Cloudspire Sky Island', sub: 'Quick Travel', desc: 'Teleports directly onto the floating Cloudspire.', utility: 'warp_cloudspire' },
    { id: 'util_caverns', name: 'Descend to Crystal Caverns', sub: 'Quick Travel', desc: 'Teleports into the glowing subterranean caverns.', utility: 'warp_caverns' },
    { id: 'util_rand_cosm', name: 'Shuffle Equipped Cosmetics', sub: 'Visual Flair', desc: 'Randomizes unlocked hats, trails & boots.', utility: 'randomize_cosmetics' },
    { id: 'util_ping_npc', name: 'Locator: Nearest Villager', sub: 'Diagnostics', desc: 'Shows distance to the nearest villager NPC.', utility: 'ping_villager' },
    { id: 'util_ping_foe', name: 'Locator: Nearest Creature', sub: 'Diagnostics', desc: 'Shows distance to the nearest wild creature.', utility: 'ping_enemy' },
    { id: 'util_trio_fx', name: 'Grand Skyworks Salute', sub: 'Visual Flair', desc: 'Launches multi-colored sky fireworks overhead.', utility: 'firework_trio' },
    { id: 'util_egg_summary', name: 'Read Secret Journal Count', sub: 'Journal Helper', desc: `Reports progress across all ${EASTER_EGGS.length} secrets.`, utility: 'check_secrets' },
  ];
  for (const u of utilities) {
    push(u.id, u.name, 'sandbox', u.sub, u.desc, { kind: 'utility_action', utility: u.utility });
  }

  return list;
}

export const SANDBOX_FUNCTIONS: SandboxFunctionDef[] = createAllFunctions();

export const SANDBOX_FUNCTION_MAP: Map<string, SandboxFunctionDef> = new Map(
  SANDBOX_FUNCTIONS.map((f) => [f.id, f]),
);

export function filterSandboxFunctions(
  category: FunctionCategory | 'all',
  query: string,
): SandboxFunctionDef[] {
  const q = query.trim().toLowerCase();
  return SANDBOX_FUNCTIONS.filter((fn) => {
    if (category !== 'all' && fn.category !== category) return false;
    if (!q) return true;
    return (
      fn.name.toLowerCase().includes(q) ||
      fn.subcategory.toLowerCase().includes(q) ||
      fn.description.toLowerCase().includes(q) ||
      fn.id.toLowerCase().includes(q) ||
      `#${fn.index}` === q
    );
  });
}

export function getFunctionCategoryCounts(): Record<FunctionCategory | 'all', number> {
  const counts: Record<FunctionCategory | 'all', number> = {
    all: SANDBOX_FUNCTIONS.length,
    builders: 0,
    terraform: 0,
    combat: 0,
    navigation: 0,
    inventory: 0,
    sandbox: 0,
  };
  for (const fn of SANDBOX_FUNCTIONS) {
    counts[fn.category]++;
  }
  return counts;
}
