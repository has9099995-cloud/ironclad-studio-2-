import { useMemo, useState } from 'react';
import {
  FUNCTION_CATEGORY_LABELS,
  SANDBOX_FUNCTIONS,
  filterSandboxFunctions,
  getFunctionCategoryCounts,
  type FunctionCategory,
} from '../game/functions900';
import type { HudSnapshot } from '../game/types';

const PAGE_SIZE = 36;

const CATEGORY_ORDER: (FunctionCategory | 'all')[] = [
  'all',
  'builders',
  'terraform',
  'combat',
  'navigation',
  'inventory',
  'sandbox',
];

export function FunctionsModal({
  hud,
  onExecute,
  onClose,
}: {
  hud: HudSnapshot;
  onExecute: (fnId: string) => void;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<FunctionCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [closeAfterRun, setCloseAfterRun] = useState(false);

  const counts = useMemo(() => getFunctionCategoryCounts(), []);

  const matches = useMemo(
    () => filterSandboxFunctions(category, query),
    [category, query],
  );

  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = matches.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const activeRules = [
    hud.sandboxModifiers.moonGravity && 'Moon Gravity',
    hud.sandboxModifiers.superSpeed && 'Super Sprint',
    hud.sandboxModifiers.turboMining && 'Instant Pickaxe',
    hud.sandboxModifiers.timeFreeze && 'Clock Frozen',
    hud.sandboxModifiers.godShield && 'Sanctuary Shield',
    hud.sandboxModifiers.infiniteBuild && 'Infinite Blocks',
  ].filter(Boolean) as string[];

  const handleRun = (fnId: string) => {
    onExecute(fnId);
    if (closeAfterRun) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b100e]/68 p-4">
      <div
        role="dialog"
        aria-label="900 Sandbox Functions"
        className="w-full max-w-4xl rounded-xl bg-[#161f1b] border border-[#d8c394]/35 p-5 md:p-6 shadow-2xl text-[#f4efe6]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f7efe0]">
              {SANDBOX_FUNCTIONS.length} Sandbox Functions
            </h2>
            <p className="text-xs text-[#aebbb1] font-mono-num mt-0.5">
              Biome: {hud.biome} · Pos ({hud.playerPos.x}, {hud.playerPos.y}, {hud.playerPos.z}) · Runs: {hud.executedFunctionsCount}
              {hud.lastFunctionName ? ` · Last [Z]: ${hud.lastFunctionName}` : ''}
            </p>
            {activeRules.length > 0 && (
              <p className="text-[11px] font-semibold text-[#9de3bd] mt-1">
                Active Rules: {activeRules.join(' · ')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hud.lastFunctionId && (
              <button
                type="button"
                onClick={() => handleRun(hud.lastFunctionId!)}
                className="px-3 py-1.5 rounded-md bg-[#283c34] hover:bg-[#334c42] text-xs font-semibold text-[#9de3bd] cursor-pointer"
              >
                Repeat Last [Z]
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 900 Functions"
              className="px-3 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Search & Options Row */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <label htmlFor="functions-search" className="sr-only">
            Search 900 sandbox functions
          </label>
          <input
            id="functions-search"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search 900 functions (e.g. Watchtower, Fireball, Sakura, Warp, Tunnel, Heal, #42)..."
            className="flex-1 min-w-[220px] rounded-md bg-[#111815] border border-[#d8c394]/25 px-3 py-2 text-xs text-[#f7efe0] placeholder:text-[#7c8a80] focus:outline-none focus:border-[#e4c36d]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPage(0);
              }}
              className="px-2.5 py-2 rounded-md bg-[#23302b] hover:bg-[#2d3e37] text-xs font-semibold text-[#d5dfd7] cursor-pointer"
            >
              Clear
            </button>
          )}
          <label className="flex items-center gap-1.5 text-xs text-[#c7d4c9] cursor-pointer select-none px-2">
            <input
              type="checkbox"
              checked={closeAfterRun}
              onChange={(e) => setCloseAfterRun(e.target.checked)}
              className="accent-[#e0b24c]"
            />
            Close on Run
          </label>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3 pb-3 border-b border-[#d8c394]/15">
          {CATEGORY_ORDER.map((cat) => {
            const label = cat === 'all' ? 'All' : FUNCTION_CATEGORY_LABELS[cat];
            const count = counts[cat];
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  active
                    ? 'bg-[#e0b24c] text-[#151b17]'
                    : 'bg-[#202c27] hover:bg-[#293832] text-[#d5dfd7]'
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        {/* Function Cards Grid */}
        {pageItems.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#9db0a4]">
            No functions matched "{query}". Try another term or clear the search filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[50vh] overflow-y-auto pr-1">
            {pageItems.map((fn) => (
              <div
                key={fn.id}
                className="flex flex-col justify-between gap-2 rounded-lg bg-[#1d2823] border border-[#d8c394]/15 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-semibold text-[#e6c678]">
                      #{fn.index} · {fn.subcategory}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#f7efe0] truncate mt-0.5" title={fn.name}>
                    {fn.name}
                  </div>
                  <p className="text-[11px] text-[#aab8ae] line-clamp-2 mt-0.5 leading-snug">
                    {fn.description}
                  </p>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => handleRun(fn.id)}
                    aria-label={`Run #${fn.index} ${fn.name}`}
                    className="px-3 py-1 rounded-md bg-[#e0b24c] hover:bg-[#ebc161] text-[#151b17] text-xs font-bold cursor-pointer"
                  >
                    Run
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-[#d8c394]/15 text-xs text-[#aebbb1] font-mono-num">
          <span>
            Showing {matches.length === 0 ? 0 : safePage * PAGE_SIZE + 1}–
            {Math.min((safePage + 1) * PAGE_SIZE, matches.length)} of {matches.length} matching functions
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-2.5 py-1 rounded bg-[#23302b] hover:bg-[#2d3e37] disabled:opacity-40 text-[#f4ecdd] font-semibold cursor-pointer disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <span className="px-2">
              Page {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-2.5 py-1 rounded bg-[#23302b] hover:bg-[#2d3e37] disabled:opacity-40 text-[#f4ecdd] font-semibold cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
