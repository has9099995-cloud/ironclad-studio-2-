import { ItemIcon } from './ItemIcon';
import { CRAFTING_RECIPES, ITEM_DEFINITIONS, canCraftRecipe } from '../game/recipes';
import { EASTER_EGGS } from '../game/secrets';
import type { HudSnapshot, PlayerCosmetics, RunSummarySnapshot } from '../game/types';

export function CraftingModal({
  hud,
  onCraft,
  onClose,
}: {
  hud: HudSnapshot;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/65 p-4">
      <div
        role="dialog"
        aria-label="Camp Crafting Bench"
        className="w-full max-w-lg rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-6 shadow-2xl text-[#f4efe6]"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f7efe0]">Crafting Bench</h2>
            <p className="text-xs text-[#aebbb1]">
              Wood {hud.inventoryCounts.wood} · Coal {hud.inventoryCounts.coal} · Sand {hud.inventoryCounts.sand} · Gold {hud.inventoryCounts.gold} · Crystal {hud.inventoryCounts.crystal}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Crafting Bench"
            className="px-3 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="flex flex-col gap-2 max-h-[66vh] overflow-y-auto pr-1">
          {CRAFTING_RECIPES.map((recipe) => {
            const outDef = ITEM_DEFINITIONS[recipe.outputId];
            const craftable = canCraftRecipe(recipe, hud.inventoryCounts);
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
                    </div>
                    <div className="text-xs text-[#aab8ae] font-mono-num">
                      {recipe.ingredients
                        .map((i) => `${i.count} ${ITEM_DEFINITIONS[i.id].name}`)
                        .join(' + ')}
                    </div>
                  </div>
                </div>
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
              Follow field clues across Hollowvale to unlock perks and playful cosmetics.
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[68vh] overflow-y-auto pr-1">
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
  onRestart: () => void;
  onQuitToTitle: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/70 p-4">
      <div
        role="dialog"
        aria-label="Game Paused"
        className="w-full max-w-sm rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-6 shadow-2xl text-center text-[#f4efe6]"
      >
        <h2 className="font-display text-3xl font-bold text-[#f7efe0] mb-1">Camp Rest</h2>
        <p className="text-xs text-[#aebbb1] mb-5">
          Secrets {hud.secretsFound}/{hud.totalSecrets} · Blocks Mined {hud.blocksMined}
        </p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-lg bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17] font-bold text-sm cursor-pointer"
          >
            Resume Adventure
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-lg bg-[#23302b] hover:bg-[#2d3e37] text-[#f4efe6] font-semibold text-sm cursor-pointer"
          >
            New World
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
            ? 'Every hidden secret in the valley yielded to your curiosity.'
            : 'The caverns claimed your lantern—rise again with a fresh pack.'}
        </p>

        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Secrets</div>
            <div className="font-mono-num text-xl font-bold text-[#9de3bd]">
              {summary.secretsFound}/{summary.totalSecrets}
            </div>
          </div>
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Mined</div>
            <div className="font-mono-num text-xl font-bold text-[#f7efe0]">
              {summary.blocksMined}
            </div>
          </div>
          <div className="rounded-lg bg-[#1d2823] border border-[#d8c394]/15 p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9db0a4]">Depth</div>
            <div className="font-mono-num text-xl font-bold text-[#e6c678]">
              {summary.deepestRow}m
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
