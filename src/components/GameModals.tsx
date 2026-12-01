import { useState } from 'react';
import { ItemIcon } from './ItemIcon';
import {
  CRAFTING_RECIPES,
  ITEM_DEFINITIONS,
  WEAPON_STATS,
  canCraftRecipe,
} from '../game/recipes';
import { EASTER_EGGS } from '../game/secrets';
import { BIOME_CATALOG, TERRAIN_STYLE_INFO } from '../game/world3d';
import type {
  BiomeId,
  HudSnapshot,
  ItemId,
  PlayerCosmetics,
  RunSummarySnapshot,
  TerrainStyle,
  WeaponItemId,
} from '../game/types';

type CraftTab = 'all' | 'weapons' | 'blocks' | 'relic' | 'armory';

const ARMORY_AND_BLOCKS_ORDER: ItemId[] = [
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
  'dirt',
  'stone',
  'cobble',
  'wood',
  'sand',
  'sandstone',
  'brick',
  'roof_tile',
  'glass_glow',
  'snow',
  'ice',
  'basalt',
  'ember_stone',
  'sakura_wood',
  'sakura_leaves',
  'bamboo',
  'amethyst',
  'mossy_stone',
  'terracotta',
  'torch',
  'bounce_pad',
  'tnt',
  'potion',
  'honey_bread',
  'coal',
  'iron',
  'gold',
  'crystal',
  'ruby',
  'mythril',
  'ancient_coin',
  'sundial_relic',
];

export type CraftingModalTab = CraftTab;

export function CraftingModal({
  hud,
  initialTab = 'all',
  onCraft,
  onEquip,
  onClose,
}: {
  hud: HudSnapshot;
  initialTab?: CraftTab;
  onCraft: (recipeId: string) => void;
  onEquip: (itemId: ItemId) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<CraftTab>(initialTab);

  const filteredRecipes = CRAFTING_RECIPES.filter((recipe) => {
    if (tab === 'all') return true;
    if (tab === 'weapons') return recipe.category === 'weapons';
    if (tab === 'blocks') {
      return (
        recipe.category === 'blocks' ||
        recipe.category === 'gear' ||
        recipe.category === 'village'
      );
    }
    if (tab === 'relic') return recipe.category === 'relic';
    return false;
  });

  const ownedItems = ARMORY_AND_BLOCKS_ORDER.filter(
    (id) => (hud.inventoryCounts[id] ?? 0) > 0 || id === 'pickaxe' || id === 'sword',
  );

  const totalBuilderBlocks = (
    [
      'dirt',
      'stone',
      'cobble',
      'wood',
      'sand',
      'sandstone',
      'brick',
      'roof_tile',
      'glass_glow',
      'snow',
      'ice',
      'basalt',
      'ember_stone',
      'sakura_wood',
      'sakura_leaves',
      'bamboo',
      'amethyst',
      'mossy_stone',
      'terracotta',
    ] as ItemId[]
  ).reduce((acc, id) => acc + (hud.inventoryCounts[id] ?? 0), 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/65 p-4">
      <div
        role="dialog"
        aria-label="Camp Crafting Bench"
        className="w-full max-w-2xl rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-6 shadow-2xl text-[#f4efe6]"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f7efe0]">
              {tab === 'armory' ? 'Inventory Pack & Armory' : 'Crafting Bench & Inventory'}
            </h2>
            <p className="text-xs text-[#aebbb1] font-mono-num mt-0.5">
              Wood {hud.inventoryCounts.wood} · Stone {hud.inventoryCounts.stone} · Coal{' '}
              {hud.inventoryCounts.coal} · Iron {hud.inventoryCounts.iron} · Gold{' '}
              {hud.inventoryCounts.gold} · Crystal {hud.inventoryCounts.crystal} · Ruby{' '}
              {hud.inventoryCounts.ruby} · Mythril {hud.inventoryCounts.mythril}
            </p>
            <p className="text-[11px] text-[#9de3bd] font-mono-num mt-0.5">
              Builder Stash: {totalBuilderBlocks} Blocks Ready · Press [I] or [Tab] for Inventory, [C] for Craft
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inventory & Crafting"
            className="px-3 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3 pb-3 border-b border-[#d8c394]/15">
          {(
            [
              { id: 'armory', label: `Inventory Pack (${ownedItems.length})` },
              { id: 'all', label: 'All Recipes' },
              { id: 'weapons', label: '10 Weapons' },
              { id: 'blocks', label: 'Blocks & Gear' },
              { id: 'relic', label: 'Relics' },
            ] as { id: CraftTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                tab === item.id
                  ? 'bg-[#e0b24c] text-[#151b17]'
                  : 'bg-[#202c27] hover:bg-[#293832] text-[#d5dfd7]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'armory' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto pr-1">
            {ownedItems.map((id) => {
              const def = ITEM_DEFINITIONS[id];
              const count = hud.inventoryCounts[id] ?? 0;
              const stats = def.isWeapon ? WEAPON_STATS[id as WeaponItemId] : null;
              const inHotbarSlot = hud.hotbar.findIndex((slot) => slot?.id === id);
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2.5 rounded-lg bg-[#1d2823] border border-[#d8c394]/15 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-md bg-[#131a17] flex items-center justify-center shrink-0">
                      <ItemIcon id={id} size={22} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f7efe0] truncate">
                        {def.name}{' '}
                        {!def.isWeapon && id !== 'pickaxe' && (
                          <span className="font-mono-num text-[#9de3bd]">×{count}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#aab8ae] truncate">
                        {stats ? `${stats.damage} DMG · ${stats.mode.toUpperCase()}` : def.role}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquip(id)}
                    aria-label={`Equip ${def.name}`}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer ${
                      inHotbarSlot >= 0
                        ? 'bg-[#283c34] text-[#9de3bd] hover:bg-[#324a40]'
                        : 'bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17]'
                    }`}
                  >
                    {inHotbarSlot >= 0 ? `Slot ${inHotbarSlot + 1}` : 'Equip'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto pr-1">
            {filteredRecipes.map((recipe) => {
              const outDef = ITEM_DEFINITIONS[recipe.outputId];
              const craftable = canCraftRecipe(recipe, hud.inventoryCounts);
              const ownedCount = hud.inventoryCounts[recipe.outputId] ?? 0;
              const isOwned = ownedCount > 0;
              const stats = outDef.isWeapon
                ? WEAPON_STATS[recipe.outputId as WeaponItemId]
                : null;

              return (
                <div
                  key={recipe.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#1d2823] border border-[#d8c394]/15 px-3.5 py-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-md bg-[#131a17] flex items-center justify-center shrink-0">
                      <ItemIcon id={recipe.outputId} size={24} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#f7efe0] truncate">
                        {recipe.outputCount}× {outDef.name}
                        {stats && (
                          <span className="ml-2 text-[11px] font-mono-num text-[#e6c678]">
                            {stats.damage} DMG · {stats.mode}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#aab8ae] font-mono-num">
                        {recipe.ingredients
                          .map((i) => `${i.count} ${ITEM_DEFINITIONS[i.id].name}`)
                          .join(' + ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isOwned && (
                      <button
                        type="button"
                        onClick={() => onEquip(recipe.outputId)}
                        aria-label={`Equip ${outDef.name}`}
                        className="px-2.5 py-2 rounded-md bg-[#263830] hover:bg-[#31473d] text-[#9de3bd] text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        Equip
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!craftable}
                      aria-label={`Craft ${recipe.outputCount}× ${outDef.name}`}
                      onClick={() => onCraft(recipe.id)}
                      className={`px-3.5 py-2 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer ${
                        craftable
                          ? 'bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17]'
                          : 'bg-[#25302b] text-[#6d7a71] cursor-not-allowed'
                      }`}
                    >
                      Craft
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function BiomesAtlasModal({
  hud,
  onFastTravel,
  onClose,
}: {
  hud: HudSnapshot;
  onFastTravel: (biomeId: BiomeId) => void;
  onClose: () => void;
}) {
  const visitedSet = new Set(hud.biomesVisited);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/65 p-4">
      <div
        role="dialog"
        aria-label="20-Biome World Atlas"
        className="w-full max-w-3xl rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-6 shadow-2xl text-[#f4efe6]"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f7efe0]">
              20-Biome World Atlas ({hud.biomesVisited.length}/{hud.totalBiomes})
            </h2>
            <p className="text-xs text-[#aebbb1] font-mono-num mt-0.5">
              600×600 Block World · Seed: {hud.seedLabel} ({hud.terrainStyle}) · Current: {hud.biome} ({hud.playerPos.x}, {hud.playerPos.y},{' '}
              {hud.playerPos.z})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close World Atlas"
            className="px-3 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[54vh] overflow-y-auto pr-1">
          {BIOME_CATALOG.map((b) => {
            const visited = visitedSet.has(b.id);
            const isCurrent = hud.biomeId === b.id;
            return (
              <div
                key={b.id}
                className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                  isCurrent
                    ? 'bg-[#203029] border-[#e4c36d]/70'
                    : visited
                      ? 'bg-[#1b2722] border-[#9de3bd]/35'
                      : 'bg-[#131b18] border-[#d8c394]/15'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-[#f7efe0]">{b.name}</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        isCurrent
                          ? 'text-[#f7db86]'
                          : visited
                            ? 'text-[#9de3bd]'
                            : 'text-[#89968c]'
                      }`}
                    >
                      {isCurrent ? 'Here' : visited ? 'Visited' : 'Uncharted'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-num text-[#7fd6ff] mb-1">
                    {b.climate} · Waystone ({Math.floor(b.waystone.x)}, {Math.floor(b.waystone.z)})
                  </div>
                  <p className="text-xs text-[#bcc7be] leading-relaxed">{b.description}</p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onFastTravel(b.id)}
                    aria-label={`Travel to ${b.name}`}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      isCurrent
                        ? 'bg-[#2a3832] hover:bg-[#34453d] text-[#f7efe0]'
                        : 'bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17]'
                    }`}
                  >
                    {isCurrent ? 'Warp to Waystone' : 'Fast Travel'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SecretsModal({
  hud,
  onToggleCosmetic,
  onClose,
}: {
  hud: HudSnapshot;
  onToggleCosmetic: (key: keyof PlayerCosmetics) => void;
  onClose: () => void;
}) {
  const unlockedSet = new Set(hud.discoveredEggs);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/65 p-4">
      <div
        role="dialog"
        aria-label="Easter Eggs & Secrets Journal"
        className="w-full max-w-2xl rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-6 shadow-2xl text-[#f4efe6]"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f7efe0]">
              Secrets Journal ({hud.secretsFound}/{hud.totalSecrets})
            </h2>
            <p className="text-xs text-[#aebbb1]">
              Villagers Met {hud.villagersMet}/{hud.totalVillagers} · Biomes {hud.biomesVisited.length}/{hud.totalBiomes}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Secrets Journal"
            className="px-3 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Cosmetic Toggles if unlocked */}
        {(unlockedSet.has('rubber_duck') ||
          unlockedSet.has('gnome_bunker') ||
          unlockedSet.has('konami_aurora')) && (
          <div className="mb-4 flex flex-wrap items-center gap-2 pb-3 border-b border-[#d8c394]/15">
            <span className="text-xs font-semibold text-[#e4c36d] mr-1">Equipped Perks:</span>
            {unlockedSet.has('rubber_duck') && (
              <button
                type="button"
                onClick={() => onToggleCosmetic('duckHat')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  hud.cosmetics.duckHat
                    ? 'bg-[#e0b24c] text-[#151b17]'
                    : 'bg-[#23302b] text-[#cbd6cd]'
                }`}
              >
                Duck Hat {hud.cosmetics.duckHat ? 'On' : 'Off'}
              </button>
            )}
            {unlockedSet.has('gnome_bunker') && (
              <button
                type="button"
                onClick={() => onToggleCosmetic('gnomeCap')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  hud.cosmetics.gnomeCap
                    ? 'bg-[#e0b24c] text-[#151b17]'
                    : 'bg-[#23302b] text-[#cbd6cd]'
                }`}
              >
                Gnome Cap {hud.cosmetics.gnomeCap ? 'On' : 'Off'}
              </button>
            )}
            {unlockedSet.has('konami_aurora') && (
              <button
                type="button"
                onClick={() => onToggleCosmetic('rainbowTrail')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  hud.cosmetics.rainbowTrail
                    ? 'bg-[#e0b24c] text-[#151b17]'
                    : 'bg-[#23302b] text-[#cbd6cd]'
                }`}
              >
                Rainbow Trail {hud.cosmetics.rainbowTrail ? 'On' : 'Off'}
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[65vh] overflow-y-auto pr-1">
          {EASTER_EGGS.map((egg, index) => {
            const found = unlockedSet.has(egg.id);
            return (
              <div
                key={egg.id}
                className={`rounded-lg border p-3 ${
                  found
                    ? 'bg-[#1e2c26] border-[#9de3bd]/45'
                    : 'bg-[#131b18] border-[#d8c394]/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-bold text-[#f7efe0]">
                    {index + 1}. {found ? egg.title : 'Undiscovered Secret'}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      found ? 'text-[#9de3bd]' : 'text-[#89968c]'
                    }`}
                  >
                    {found ? 'Found' : 'Clue'}
                  </span>
                </div>
                <p className="text-xs text-[#bcc7be] leading-relaxed">
                  {found ? egg.lore : egg.hint}
                </p>
                {found && (
                  <div className="mt-2 text-xs font-semibold text-[#e6c678]">
                    Reward: {egg.rewardLabel}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onQuitToTitle,
}: {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: (options?: { seed?: string; terrainStyle?: TerrainStyle }) => void;
  onQuitToTitle: () => void;
}) {
  const [seedInput, setSeedInput] = useState(hud.seedLabel);
  const [terrainStyle, setTerrainStyle] = useState<TerrainStyle>(hud.terrainStyle);

  const handleRandomSeed = () => {
    setSeedInput(String(Math.floor(10000 + Math.random() * 89999)));
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/70 p-4">
      <div
        role="dialog"
        aria-label="Game Paused"
        className="w-full max-w-md rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-6 shadow-2xl text-center text-[#f4efe6]"
      >
        <h2 className="font-display text-3xl font-bold text-[#f7efe0] mb-1">Camp Rest</h2>
        <p className="text-xs text-[#aebbb1] font-mono-num mb-4">
          Biomes {hud.biomesVisited.length}/{hud.totalBiomes} · Secrets {hud.secretsFound}/{hud.totalSecrets} · Seed {hud.seedLabel} ({hud.terrainStyle})
        </p>

        <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/20 p-3 mb-4 text-left">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#e6c678] mb-2">
            World Generator
          </div>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="text"
              aria-label="Pause Seed Input"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="Seed number or word"
              className="flex-1 min-w-0 rounded-md bg-[#131b18] border border-[#d8c394]/25 px-2.5 py-1.5 text-xs font-mono-num text-[#f7efe0] focus:outline-none focus:border-[#e4c36d]"
            />
            <button
              type="button"
              onClick={handleRandomSeed}
              className="px-2.5 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold text-[#9de3bd] cursor-pointer"
            >
              Random
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {TERRAIN_STYLE_INFO.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setTerrainStyle(style.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  terrainStyle === style.id
                    ? 'bg-[#e0b24c] text-[#151b17]'
                    : 'bg-[#131b18] hover:bg-[#25332d] text-[#cbd6cd]'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onRestart({ seed: seedInput.trim() || '4207', terrainStyle })}
            className="w-full py-2 rounded-md bg-[#263830] hover:bg-[#31473d] text-[#9de3bd] font-bold text-xs cursor-pointer"
          >
            Generate New World
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-lg bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17] font-bold text-sm cursor-pointer"
          >
            Resume Adventure
          </button>
          {window.hollowvaleDesktop?.isElectron && (
            <button
              type="button"
              onClick={() => void window.hollowvaleDesktop?.toggleFullscreen()}
              className="w-full py-2.5 rounded-lg bg-[#23302b] hover:bg-[#2d3e37] text-[#f4efe6] font-semibold text-sm cursor-pointer"
            >
              Toggle Fullscreen [F11]
            </button>
          )}
          <button
            type="button"
            onClick={() => onRestart()}
            className="w-full py-2.5 rounded-lg bg-[#23302b] hover:bg-[#2d3e37] text-[#f4efe6] font-semibold text-sm cursor-pointer"
          >
            Reset Current Seed
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full py-2.5 rounded-lg bg-transparent hover:bg-[#202b26] border border-[#d8c394]/25 text-[#d1dcd2] font-semibold text-sm cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}

export function RunOutcomeModal({
  summary,
  onPlayAgain,
  onContinueSandbox,
  onTitle,
}: {
  summary: RunSummarySnapshot;
  onPlayAgain: () => void;
  onContinueSandbox?: () => void;
  onTitle: () => void;
}) {
  const isVictory = summary.outcome === 'victory';
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/75 p-4">
      <div
        role="dialog"
        aria-label={isVictory ? 'Expedition Complete' : 'Adventurer Fallen'}
        className="w-full max-w-md rounded-xl bg-[#161f1b] border border-[#d8c394]/40 p-6 shadow-2xl text-center text-[#f4efe6]"
      >
        <h2 className="font-display text-3xl font-bold text-[#f7efe0] mb-1">
          {isVictory ? 'Master of Hollowvale' : 'Knocked Out'}
        </h2>
        <p className="text-sm text-[#bcc7be] mb-5">
          {isVictory
            ? 'Every hidden secret across the 600×600 3D valley yielded to your curiosity.'
            : 'The wilds claimed your lantern—rise again with a fresh pack.'}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Secrets</div>
            <div className="font-mono-num text-lg font-bold text-[#9de3bd]">
              {summary.secretsFound}/{summary.totalSecrets}
            </div>
          </div>
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Biomes</div>
            <div className="font-mono-num text-lg font-bold text-[#7fd6ff]">
              {summary.biomesVisited}/{summary.totalBiomes}
            </div>
          </div>
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Mined</div>
            <div className="font-mono-num text-lg font-bold text-[#f7efe0]">
              {summary.blocksMined}
            </div>
          </div>
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Villagers</div>
            <div className="font-mono-num text-lg font-bold text-[#e6c678]">
              {summary.villagersMet}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full py-3 rounded-lg bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17] font-bold text-sm cursor-pointer"
          >
            {isVictory ? 'Play Again' : 'Try Again'}
          </button>
          {isVictory && onContinueSandbox && (
            <button
              type="button"
              onClick={onContinueSandbox}
              className="w-full py-2.5 rounded-lg bg-[#23302b] hover:bg-[#2d3e37] text-[#f4efe6] font-semibold text-sm cursor-pointer"
            >
              Keep Exploring
            </button>
          )}
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 rounded-lg bg-transparent hover:bg-[#202b26] border border-[#d8c394]/25 text-[#d1dcd2] font-semibold text-sm cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
