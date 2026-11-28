import { useState } from 'react';
import { soundEngine } from '../game/audio';

interface TitleOverlayProps {
  onStart: () => void;
}

export function TitleOverlay({ onStart }: TitleOverlayProps) {
  const [crestSpun, setCrestSpun] = useState(false);

  const handleCrestClick = () => {
    setCrestSpun((v) => !v);
    soundEngine.playSqueak();
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14 pointer-events-none">
      {/* Upper-left calm sky zone: bespoke SVG emblem & Start CTA */}
      <div className="max-w-lg pointer-events-auto">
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

        {/* Bespoke inline SVG Title Lockup */}
        <h1 className="sr-only">Hollowvale</h1>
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

        <p className="text-base md:text-lg text-[#eef3ea] font-medium max-w-md mb-7 drop-shadow-[0_2px_6px_rgba(10,16,14,0.8)]">
          Dig through five handcrafted biomes, build skyward contraptions, and uncover eight hidden easter eggs.
        </p>

        <div className="flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="px-7 py-3.5 rounded-lg bg-[#e0b24c] hover:bg-[#ecc263] active:translate-y-px text-[#161c18] font-bold text-base tracking-wide shadow-[0_6px_20px_rgba(12,18,15,0.45)] border border-[#f8df9c] transition-colors cursor-pointer whitespace-nowrap"
          >
            Start Adventure
          </button>
        </div>
      </div>

      {/* Bottom safe-margin single-line control hint with measured contrast scrim */}
      <div className="fixed inset-x-0 bottom-0 px-8 md:px-14 pb-6 pt-10 bg-gradient-to-t from-[#0c1210]/85 via-[#0c1210]/45 to-transparent pointer-events-none">
        <p className="text-xs md:text-sm text-[#f2f5ee] font-medium tracking-wide">
          WASD Move · Space Jump · Left-Click Mine / Attack · Right-Click Place · 1–9 Hotbar · F Interact · J Secrets · Esc Pause
        </p>
      </div>
    </div>
  );
}
