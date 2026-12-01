import { ItemIcon } from './ItemIcon';
import { ITEM_DEFINITIONS } from '../game/recipes';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onSelectSlot: (idx: number) => void;
  onToggleInventory: () => void;
  onToggleCraft: () => void;
  onToggleFunctions: () => void;
  onToggleAtlas: () => void;
  onToggleSecrets: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onInteractPrompt: () => void;
}

function HeartSocket({ state }: { state: 'full' | 'cracked' | 'empty' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.5 6.1 4.5 8.7 4.5C10.3 4.5 11.4 5.3 12 6.4C12.6 5.3 13.7 4.5 15.3 4.5C17.9 4.5 20 6.5 20 9.2C20 15.2 12 20.5 12 20.5Z"
        fill={state === 'full' ? '#de4d5b' : state === 'cracked' ? '#9e444d' : '#242c29'}
        stroke="#121815"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {state === 'full' && (
        <path d="M7.5 8.2C7.8 7.3 8.6 6.8 9.4 6.8" stroke="#ffb8c0" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      )}
      {state === 'cracked' && (
        <path d="M12 7L10.5 11L13 13.5L11.5 17" stroke="#121815" strokeWidth="1.5" fill="none" />
      )}
    </svg>
  );
}

export function GameHud({
  hud,
  muted,
  onSelectSlot,
  onToggleInventory,
  onToggleCraft,
  onToggleFunctions,
  onToggleAtlas,
  onToggleSecrets,
  onToggleMute,
  onPause,
  onRestart,
  onInteractPrompt,
}: GameHudProps) {
  const heartCount = 5;
  const hpPerHeart = hud.maxHp / heartCount;
  const activeSlot = hud.hotbar[hud.selectedSlot];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Top Row: Perimeter Left Vitality & World Context · Perimeter Right Utility Icons */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-lg bg-[#141c19]/92 border border-[#d8c394]/25 px-3.5 py-2.5 shadow-[0_6px_16px_rgba(8,12,10,0.45)]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: heartCount }, (_, i) => {
                const fullThreshold = (i + 1) * hpPerHeart;
                const halfThreshold = i * hpPerHeart + hpPerHeart * 0.35;
                const state =
                  hud.hp >= fullThreshold - 1
                    ? 'full'
                    : hud.hp >= halfThreshold
                      ? 'cracked'
                      : 'empty';
                return <HeartSocket key={i} state={state} />;
              })}
            </div>
            <span className="font-mono-num text-sm font-bold text-[#f7efe0]">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#c7d1c6]">
            <span className="font-semibold text-[#e6c678]">{hud.biome}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAtlas();
              }}
              aria-label={`Open 20-Biome World Atlas (${hud.biomesVisited.length} of ${hud.totalBiomes} biomes)`}
              className="font-mono-num text-[#7fd6ff] hover:text-[#b5e8ff] underline-offset-2 hover:underline cursor-pointer"
            >
              Biomes {hud.biomesVisited.length}/{hud.totalBiomes}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSecrets();
              }}
              aria-label={`Open Secrets Journal (${hud.secretsFound} of ${hud.totalSecrets} discovered)`}
              className="font-mono-num text-[#9de3bd] hover:text-[#c7f7dc] underline-offset-2 hover:underline cursor-pointer"
            >
              Eggs {hud.secretsFound}/{hud.totalSecrets}
            </button>
          </div>
        </div>

        {/* Top-Right Utility Controls */}
        <div className="pointer-events-auto flex flex-wrap justify-end items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleInventory();
            }}
            aria-label="Open Inventory Pack (I)"
            className="h-10 px-3 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 text-xs font-semibold text-[#f4ecdd] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="7" width="14" height="12" rx="2" fill="#9b683e" stroke="#141c19" strokeWidth="1.5" />
              <path d="M9 7V5H15V7" fill="none" stroke="#e0b24c" strokeWidth="2" />
              <rect x="10.5" y="11" width="3" height="3" fill="#e0b24c" />
            </svg>
            <span>Inventory [I]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCraft();
            }}
            aria-label="Open Crafting & Armory (C)"
            className="h-10 px-3 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 text-xs font-semibold text-[#f4ecdd] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 10H20V14H14V20H10V14H4V10Z" fill="#e0b24c" stroke="#141c19" strokeWidth="1.5" />
            </svg>
            <span>Craft [C]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFunctions();
            }}
            aria-label="Open 900 Sandbox Functions (X)"
            className="h-10 px-3 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#e4c36d]/40 text-xs font-semibold text-[#f7db86] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 3L14.5 9.5L21 12L14.5 14.5L12 21L9.5 14.5L3 12L9.5 9.5Z"
                fill="#e0b24c"
                stroke="#141c19"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <span>900 Functions [X]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAtlas();
            }}
            aria-label="Open 20-Biome World Atlas (G)"
            className="h-10 px-3 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 text-xs font-semibold text-[#f4ecdd] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8" fill="#4696b8" stroke="#141c19" strokeWidth="1.5" />
              <path d="M8 10L12 7L16 11L13 16L9 14Z" fill="#77d17d" />
            </svg>
            <span>Atlas [G]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSecrets();
            }}
            aria-label="Open Secrets Journal (J)"
            className="h-10 px-3 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 text-xs font-semibold text-[#f4ecdd] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <ellipse cx="12" cy="12" rx="6.5" ry="8.5" fill="#9de3bd" stroke="#141c19" strokeWidth="1.5" />
              <path d="M8 11L12 13L16 10" stroke="#141c19" strokeWidth="1.4" fill="none" />
            </svg>
            <span>Secrets [J]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            title={muted ? 'Unmute [M]' : 'Mute [M]'}
            className="w-10 h-10 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 flex items-center justify-center cursor-pointer shadow-md"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9H9L14 5V19L9 15H5V9Z" fill="#e8e2d5" />
              {muted ? (
                <path d="M17 9L21 15M21 9L17 15" stroke="#e66767" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M17 8.5C18.5 10 18.5 14 17 15.5" stroke="#9de3bd" strokeWidth="2" strokeLinecap="round" fill="none" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Game (P)"
            title="Pause [P]"
            className="w-10 h-10 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 flex items-center justify-center cursor-pointer shadow-md"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" fill="#e8e2d5" />
              <rect x="14" y="5" width="4" height="14" rx="1" fill="#e8e2d5" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart World (R)"
            title="Restart [R]"
            className="w-10 h-10 rounded-lg bg-[#141c19]/92 hover:bg-[#1e2924] border border-[#d8c394]/25 flex items-center justify-center cursor-pointer shadow-md"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M18 8A7 7 0 1 0 19 14M18 4V8H14"
                fill="none"
                stroke="#e8e2d5"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Minimal Tactical Crosshair Reticle */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-65" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="1.2" fill="#f7efe0" />
          <line x1="12" y1="3" x2="12" y2="7.5" stroke="#f7efe0" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="12" y1="16.5" x2="12" y2="21" stroke="#f7efe0" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="3" y1="12" x2="7.5" y2="12" stroke="#f7efe0" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="16.5" y1="12" x2="21" y2="12" stroke="#f7efe0" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </div>

      {/* Discovery Toast Banner */}
      {hud.toastBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="rounded-lg bg-[#16211d]/95 border border-[#e4c36d]/70 px-5 py-2.5 text-center shadow-[0_8px_24px_rgba(6,10,8,0.6)]">
            <div className="font-display text-base font-bold text-[#f7db86]">{hud.toastBanner.title}</div>
            <div className="text-xs text-[#d6e4d8]">{hud.toastBanner.subtitle}</div>
          </div>
        </div>
      )}

      {/* Bottom Dock */}
      <div className="flex flex-col items-center gap-2">
        {hud.dialogue && (
          <div className="w-full max-w-xl rounded-xl bg-[#151e1b]/95 border border-[#e4c36d]/60 px-4 py-3 shadow-[0_10px_28px_rgba(6,10,8,0.65)] text-left">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-display text-sm font-bold text-[#f7db86]">{hud.dialogue.speaker}</span>
              <span className="text-[11px] font-medium text-[#9fb5a6]">{hud.dialogue.role}</span>
            </div>
            <p className="text-xs md:text-sm text-[#eef3ea] leading-snug">{hud.dialogue.text}</p>
            {hud.dialogue.hint && (
              <p className="mt-1.5 text-xs font-semibold text-[#9de3bd]">{hud.dialogue.hint}</p>
            )}
          </div>
        )}

        {hud.nearbyPrompt && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractPrompt();
            }}
            className="pointer-events-auto px-4 py-1.5 rounded-md bg-[#182420]/95 border border-[#e0b24c]/70 text-xs font-semibold text-[#fae3a0] shadow-md cursor-pointer hover:bg-[#22322c]"
          >
            {hud.nearbyPrompt}
          </button>
        )}

        <div className="text-xs font-medium text-[#f4efe6] hud-text-stroke">
          {activeSlot
            ? `${ITEM_DEFINITIONS[activeSlot.id].name} · ${ITEM_DEFINITIONS[activeSlot.id].role}`
            : 'Empty Slot · Craft or Equip from [C]'}
        </div>

        <div
          className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-[#141c19]/92 border border-[#d8c394]/30 p-1.5 shadow-[0_8px_24px_rgba(8,12,10,0.55)]"
          role="toolbar"
          aria-label="Adventure Hotbar"
        >
          {hud.hotbar.map((slot, idx) => {
            const isSelected = idx === hud.selectedSlot;
            const label = slot ? ITEM_DEFINITIONS[slot.id].name : `Empty slot ${idx + 1}`;
            const isWeaponOrTool = slot ? slot.id === 'pickaxe' || Boolean(ITEM_DEFINITIONS[slot.id].isWeapon) : false;
            return (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                aria-label={`Select slot ${idx + 1}: ${label}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectSlot(idx);
                }}
                className={`relative w-11 h-11 md:w-12 md:h-12 rounded-lg flex items-center justify-center transition-transform duration-100 cursor-pointer ${
                  isSelected
                    ? 'bg-[#2a3832] border-2 border-[#e4c36d] -translate-y-0.5'
                    : 'bg-[#1a2420] border border-[#d8c394]/15 hover:bg-[#222f2a]'
                }`}
              >
                <span className="absolute top-0.5 left-1 font-mono-num text-[10px] text-[#9fb0a5]">
                  {idx + 1}
                </span>
                {slot && <ItemIcon id={slot.id} size={24} />}
                {slot && !isWeaponOrTool && (
                  <span className="absolute bottom-0.5 right-1 font-mono-num text-[11px] font-bold text-[#f7efe0] hud-text-stroke">
                    {slot.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
