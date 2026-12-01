import { useState } from 'react';
import { soundEngine } from '../game/audio';
import { TERRAIN_STYLE_INFO } from '../game/world3d';
import type { TerrainStyle } from '../game/types';

interface TitleOverlayProps {
  initialSeed?: string;
  initialTerrain?: TerrainStyle;
  onStart: (options: { seed: string; terrainStyle: TerrainStyle }) => void;
}

export function TitleOverlay({
  initialSeed = '4207',
  initialTerrain = 'valley',
  onStart,
}: TitleOverlayProps) {
  const [crestSpun, setCrestSpun] = useState(false);
  const [seedInput, setSeedInput] = useState(initialSeed);
  const [terrainStyle, setTerrainStyle] = useState<TerrainStyle>(initialTerrain);

  const handleCrestClick = () => {
    setCrestSpun((v) => !v);
    soundEngine.playSqueak();
  };

  const handleRandomSeed = () => {
    const next = String(Math.floor(10000 + Math.random() * 89999));
    setSeedInput(next);
    soundEngine.playCraft();
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14 pointer-events-none">
      <div className="max-w-xl pointer-events-auto">
        <button
          type="button"
          onClick={handleCrestClick}
          aria-label="Inspect Hollowvale sun crest"
          className="mb-4 inline-flex items-center justify-center rounded-full p-1 transition-transform duration-300 hover:scale-105 focus-visible:outline-2 focus-visible:outline-amber-300"
          style={{ transform: crestSpun ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <svg width="52" height="52" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="22" fill="#18221e" stroke="#e4c36d" strokeWidth="2" />
            <path
              d="M28 11L31.5 24.5L45 28L31.5 31.5L28 45L24.5 31.5L11 28L24.5 24.5Z"
              fill="#e4c36d"
            />
            <circle cx="28" cy="28" r="4.5" fill="#18221e" stroke="#f7ebd2" strokeWidth="1.5" />
          </svg>
        </button>

        <h1 className="sr-only">Hollowvale 3D</h1>
        <svg
          viewBox="0 0 460 92"
          className="w-full max-w-[440px] h-auto mb-3"
          aria-hidden="true"
        >
          <text
            x="2"
            y="62"
            fill="#f7efe0"
            stroke="#16201c"
            strokeWidth="7"
            paintOrder="stroke fill"
            fontFamily="Fraunces, Georgia, serif"
            fontWeight="700"
            fontSize="60"
            letterSpacing="2"
          >
            HOLLOWVALE
          </text>
          <path d="M4 76H290" stroke="#e4c36d" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="300" cy="76" r="3.5" fill="#e4c36d" />
        </svg>

        <p className="inline-block rounded-lg bg-[#101815]/60 px-3.5 py-2 text-base md:text-lg text-[#f7f4ec] font-medium max-w-lg mb-4 drop-shadow-[0_2px_6px_rgba(10,16,14,0.9)]">
          Roam 20 biomes across a 600×600 3D world, wield 10 weapons, build with 600+ blocks, and explore living villages.
        </p>

        {/* World Seed & Terrain Generator */}
        <div className="mb-5 rounded-xl bg-[#131b18]/88 border border-[#d8c394]/30 p-3.5 max-w-md shadow-xl">
          <div className="flex items-center gap-2 mb-2.5">
            <label
              htmlFor="world-seed-input"
              className="text-xs font-semibold text-[#e6c678] whitespace-nowrap"
            >
              World Seed
            </label>
            <input
              id="world-seed-input"
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="4207 or any word"
              className="flex-1 min-w-0 rounded-md bg-[#1d2823] border border-[#d8c394]/25 px-2.5 py-1.5 text-xs font-mono-num text-[#f7efe0] focus:outline-none focus:border-[#e4c36d]"
            />
            <button
              type="button"
              onClick={handleRandomSeed}
              aria-label="Randomize World Seed"
              className="px-2.5 py-1.5 rounded-md bg-[#23302b] hover:bg-[#2d3e37] border border-[#d8c394]/25 text-xs font-semibold text-[#9de3bd] cursor-pointer whitespace-nowrap"
            >
              Random
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Terrain Style">
            {TERRAIN_STYLE_INFO.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setTerrainStyle(style.id)}
                title={style.summary}
                aria-pressed={terrainStyle === style.id}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  terrainStyle === style.id
                    ? 'bg-[#e0b24c] text-[#151b17]'
                    : 'bg-[#1d2823] hover:bg-[#26342e] text-[#cbd6cd]'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart({ seed: seedInput.trim() || '4207', terrainStyle });
            }}
            className="px-7 py-3.5 rounded-lg bg-[#e0b24c] hover:bg-[#ecc263] active:translate-y-px text-[#161c18] font-bold text-base tracking-wide shadow-[0_6px_20px_rgba(12,18,15,0.45)] border border-[#f8df9c] transition-colors cursor-pointer whitespace-nowrap"
          >
            Start Adventure
          </button>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 px-8 md:px-14 pb-6 pt-10 bg-gradient-to-t from-[#0c1210]/85 via-[#0c1210]/45 to-transparent pointer-events-none">
        <p className="text-xs md:text-sm text-[#f2f5ee] font-medium tracking-wide">
          WASD Move · Q/E or Drag Camera · Space Jump · Click Mine/Fight · Right-Click / B Place · F Talk · I / Tab Inventory · C Craft · G 20-Biome Atlas · J Secrets
        </p>
      </div>
    </div>
  );
}
