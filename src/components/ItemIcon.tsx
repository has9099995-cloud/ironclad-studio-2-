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
    case 'iron_sword':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M19 5L10 14L7 11L16 2H19V5Z"
            fill={id === 'iron_sword' ? '#eef5fa' : '#dce6ee'}
            stroke="#1b1815"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6 12L12 18" stroke={id === 'iron_sword' ? '#9ab0bf' : '#c99944'} strokeWidth="3" strokeLinecap="round" />
          <path d="M4 20L8 16" stroke="#784f32" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'crystal_blade':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M20 4L10 14L7 11L17 1H20V4Z"
            fill="#66f5e8"
            stroke="#132c2b"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6 12L12 18" stroke="#f0c34c" strokeWidth="3" strokeLinecap="round" />
          <path d="M4 20L8 16" stroke="#4f3524" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'shadow_katana':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M20 3C16 4 12 8 8 13L10 15C15 11 18 7 20 3Z"
            fill="#9b5de5"
            stroke="#160f24"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6 13L11 17" stroke="#f2c44e" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M4 20L8 15" stroke="#2c1f3d" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'hunters_bow':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 4C15 7 15 17 7 20" stroke="#966138" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M7 4V20" stroke="#efe4d0" strokeWidth="1.2" />
          <path d="M5 12H18M15 9L19 12L15 15" stroke="#e4c36d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'crossbow':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 9C9 5 15 5 19 9" stroke="#a6b8c4" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M5 9L12 13L19 9" stroke="#efe4d0" strokeWidth="1.2" fill="none" />
          <path d="M12 4V20" stroke="#855632" strokeWidth="3" strokeLinecap="round" />
          <path d="M12 3L10 6H14Z" fill="#73f0ff" />
        </svg>
      );
    case 'fire_staff':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 20L14 10" stroke="#784b2a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="8" r="4.5" fill="#ff7326" stroke="#1b1815" strokeWidth="1.4" />
          <circle cx="16" cy="8" r="2" fill="#ffe47a" />
        </svg>
      );
    case 'frost_wand':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 20L14 10" stroke="#5c6e80" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="16,3 20,7 16,12 12,7" fill="#73ebff" stroke="#162a33" strokeWidth="1.4" />
        </svg>
      );
    case 'storm_spear':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20L16 8" stroke="#7d5333" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="20,4 13,7 17,11" fill="#8fd6ff" stroke="#142333" strokeWidth="1.5" />
        </svg>
      );
    case 'warhammer':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 20L14 11" stroke="#784f32" strokeWidth="3" strokeLinecap="round" />
          <rect x="11" y="3" width="9" height="8" rx="1.5" transform="rotate(45 15.5 7)" fill="#6d7882" stroke="#1b1815" strokeWidth="1.5" />
          <path d="M13 5L19 11" stroke="#e0b24c" strokeWidth="2" />
        </svg>
      );
    case 'torch':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="10" y="10" width="4" height="11" rx="1" fill="#7c5334" stroke="#1b1815" strokeWidth="1.4" />
          <path d="M12 3C15 6 15.5 9 12 11C8.5 9 9 6 12 3Z" fill="#ff9f38" stroke="#1b1815" strokeWidth="1.4" />
          <circle cx="12" cy="8" r="1.5" fill="#fff2ad" />
        </svg>
      );
    case 'wood':
    case 'sakura_wood':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect
            x="4"
            y="5"
            width="16"
            height="14"
            rx="2"
            fill={id === 'sakura_wood' ? '#8f545c' : '#8f5d38'}
            stroke="#1b1815"
            strokeWidth="1.6"
          />
          <path d="M4 10H20M4 15H20" stroke="#472820" strokeWidth="1.4" />
        </svg>
      );
    case 'sakura_leaves':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="3" fill="#f5a9c4" stroke="#522638" strokeWidth="1.6" />
          <circle cx="9" cy="10" r="2" fill="#ffd9e6" />
          <circle cx="15" cy="14" r="2" fill="#de7fa3" />
        </svg>
      );
    case 'bamboo':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="8" y="4" width="8" height="16" rx="1.5" fill="#6bbd5b" stroke="#1a3316" strokeWidth="1.6" />
          <path d="M8 9H16M8 15H16" stroke="#d7f7a3" strokeWidth="1.8" />
        </svg>
      );
    case 'snow':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#eef6fa" stroke="#3a4c57" strokeWidth="1.6" />
          <path d="M4 11H20" stroke="#cfe3f0" strokeWidth="2" />
        </svg>
      );
    case 'ice':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#8ce0ff" stroke="#1c4a5c" strokeWidth="1.6" />
          <path d="M7 9L12 15M13 8L17 12" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'basalt':
    case 'mossy_stone':
    case 'stone':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect
            x="4"
            y="5"
            width="16"
            height="14"
            rx="2.5"
            fill={id === 'basalt' ? '#3a363d' : id === 'mossy_stone' ? '#637568' : '#75818a'}
            stroke="#1b1815"
            strokeWidth="1.6"
          />
          <path d="M5 7H18" stroke={id === 'mossy_stone' ? '#70c476' : '#9aa7b0'} strokeWidth="1.5" />
        </svg>
      );
    case 'ember_stone':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#472c2b" stroke="#1b1815" strokeWidth="1.6" />
          <circle cx="9" cy="10" r="2" fill="#ff6e26" />
          <circle cx="15" cy="14" r="2" fill="#ffb038" />
        </svg>
      );
    case 'amethyst':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#7d4ec4" stroke="#221238" strokeWidth="1.6" />
          <polygon points="12,7 16,12 12,17 8,12" fill="#d8b3ff" />
        </svg>
      );
    case 'terracotta':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#b8684b" stroke="#2b1710" strokeWidth="1.6" />
          <path d="M4 12H20" stroke="#8f472f" strokeWidth="1.8" />
        </svg>
      );
    case 'cobble':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#8b9399" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M4 12H20M12 5V12M8 12V19M16 12V19" stroke="#545b61" strokeWidth="1.4" />
        </svg>
      );
    case 'brick':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#a85343" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M4 12H20M12 5V12M8 12V19" stroke="#662d22" strokeWidth="1.4" />
        </svg>
      );
    case 'roof_tile':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="3,16 12,5 21,16" fill="#c2523f" stroke="#1b1815" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M6 16H18V19H6Z" fill="#8f3628" stroke="#1b1815" strokeWidth="1.4" />
        </svg>
      );
    case 'glass_glow':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#ffe79e" stroke="#634525" strokeWidth="1.8" />
          <path d="M12 5V19M4 12H20" stroke="#7a5730" strokeWidth="1.5" />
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
    case 'sandstone':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2" fill="#d4ab6a" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M4 11H20M11 5V11M15 11V19" stroke="#997038" strokeWidth="1.4" />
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
          <path d="M9 6H15L18 13C19 16.5 16.5 20 12 20C7.5 20 5 16.5 6 13L9 6Z" fill="#e6536c" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M8.5 13C9 11 10.5 10 11.5 10" stroke="#ffc7d1" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'honey_bread':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <ellipse cx="12" cy="14" rx="8.5" ry="5" fill="#d99241" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M7 11C9 9 15 9 17 11" stroke="#ffdf7d" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'coal':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="7,6 16,5 19,12 15,19 6,17 5,11" fill="#2b3036" stroke="#121417" strokeWidth="1.6" />
          <path d="M9 9L13 8" stroke="#5c6570" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'iron':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="6,8 17,6 19,13 15,18 6,16 5,11" fill="#d4dde6" stroke="#1b1815" strokeWidth="1.6" />
          <path d="M8 10H14" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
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
    case 'ruby':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 19,10 15,20 9,20 5,10" fill="#f0466b" stroke="#2b1117" strokeWidth="1.6" />
          <path d="M12 4V18" stroke="#ffc2cf" strokeWidth="1.3" />
        </svg>
      );
    case 'mythril':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 19,10 15,20 9,20 5,10" fill="#73a3ff" stroke="#132245" strokeWidth="1.6" />
          <path d="M12 4V18" stroke="#d4e6ff" strokeWidth="1.3" />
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
