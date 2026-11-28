import type { ItemId } from '../game/types';

export function ItemIcon({ id, size = 24 }: { id: ItemId; size?: number }) {
  switch (id) {
    case 'pickaxe':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 19L15 9" stroke="#1b1815" strokeWidth="5" strokeLinecap="round" />
          <path d="M5 19L15 9" stroke="#9b6a44" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M9 5C13 4 17 6 19 10L16 11C15 8 12 7 9 8Z"
            fill="#c7d4dd"
            stroke="#1b1815"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'sword':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M19 5L10 14L7 11L16 2H19V5Z"
            fill="#dce6ee"
            stroke="#1b1815"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6 12L12 18" stroke="#c99944" strokeWidth="3" strokeLinecap="round" />
          <path d="M4 20L8 16" stroke="#784f32" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'torch':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="10" y="10" width="4" height="11" rx="1" fill="#7c5334" stroke="#1b1815" strokeWidth="1.4" />
          <path
            d="M12 3C15 6 15.5 9 12 11C8.5 9 9 6 12 3Z"
            fill="#ff9f38"
            stroke="#1b1815"
            strokeWidth="1.4"
          />
          <circle cx="12" cy="8" r="1.5" fill="#fff2ad" />
        </svg>
      );
    case 'wood':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#8f5d38" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M4 10H20M4 15H20" stroke="#5e3a20" strokeWidth="1.4" />
          <path d="M5 6.5H19" stroke="#b37b52" strokeWidth="1.2" />
        </svg>
      );
    case 'stone':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2.5" fill="#75818a" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M5 7H18" stroke="#9aa7b0" strokeWidth="1.5" />
          <path d="M9 12L14 15" stroke="#4f585e" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'dirt':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#785438" stroke="#1b1815" strokeWidth="1.6" />
          <rect x="4" y="5" width="16" height="4.5" rx="1" fill="#529e4c" />
        </svg>
      );
    case 'sand':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#dfc07a" stroke="#1b1815" strokeWidth="1.6" />
          <circle cx="9" cy="11" r="1" fill="#b39048" />
          <circle cx="15" cy="14" r="1" fill="#b39048" />
        </svg>
      );
    case 'bounce_pad':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="13" width="16" height="6" rx="1.5" fill="#5e402b" stroke="#1b1815" strokeWidth="1.5" />
          <rect x="3" y="8" width="18" height="5" rx="2" fill="#3cd67a" stroke="#1b1815" strokeWidth="1.5" />
          <path d="M7 9.5H17" stroke="#b9ffd4" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'tnt':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="6" width="16" height="14" rx="2" fill="#cc433b" stroke="#1b1815" strokeWidth="1.6" />
          <rect x="4" y="10" width="16" height="6" fill="#f2eadc" />
          <path d="M12 6C12 3.5 14.5 3 16 4" stroke="#d9c6a3" strokeWidth="1.5" fill="none" />
          <circle cx="16.5" cy="4" r="1.5" fill="#ffae38" />
        </svg>
      );
    case 'potion':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="10" y="3" width="4" height="3" fill="#a87c52" stroke="#1b1815" strokeWidth="1.3" />
          <path
            d="M9 6H15L18 13C19 16.5 16.5 20 12 20C7.5 20 5 16.5 6 13L9 6Z"
            fill="#e6536c"
            stroke="#1b1815"
            strokeWidth="1.6"
          />
          <path d="M8.5 13C9 11 10.5 10 11.5 10" stroke="#ffc7d1" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'coal':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="7,6 16,5 19,12 15,19 6,17 5,11" fill="#2b3036" stroke="#121417" strokeWidth="1.6" />
          <path d="M9 9L13 8" stroke="#5c6570" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'gold':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="7,7 16,6 19,13 15,18 6,17 5,12" fill="#f5c23b" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M9 10H14" stroke="#fff2b3" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'crystal':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 19,11 15,20 9,20 5,11" fill="#5ce8dc" stroke="#162b2b" strokeWidth="1.6" />
          <path d="M12 4V19" stroke="#cbfff9" strokeWidth="1.4" />
        </svg>
      );
    case 'ancient_coin':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="#f2c44e" stroke="#1b1815" strokeWidth="1.6" />
          <rect x="10" y="10" width="4" height="4" fill="#9c6c18" />
        </svg>
      );
    case 'sundial_relic':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#f4cb58" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M12 5V12L17 14" stroke="#5e3e12" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
