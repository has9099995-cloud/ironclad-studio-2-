import type { EasterEggId, EasterEggMeta } from './types';

export const EASTER_EGGS: EasterEggMeta[] = [
  {
    id: 'camp_cat',
    title: 'Bramble the Camp Cat',
    hint: 'Visit the Sunmeadow campfire south of Oakhaven and pet Bramble three times.',
    lore: 'Bramble refuses to chase slimes, yet he hoards shiny coins beneath his favorite hearth log.',
    rewardLabel: 'Ancient Coin + Purr Blessing',
  },
  {
    id: 'village_bell',
    title: 'The Five-Chime Bell',
    hint: 'Ring the brass Town Bell in Oakhaven Village square five times in succession.',
    lore: 'An old charter promises a Windmill Charm and gold to anyone patient enough to wake the whole valley.',
    rewardLabel: 'Windmill Charm (+20% Speed) + 2 Gold',
  },
  {
    id: 'baker_secret',
    title: 'Clara’s Midnight Cookie',
    hint: 'Inspect Baker Clara’s stone oven in Oakhaven—or type the secret word "cookie".',
    lore: 'Tucked behind the hearth brick sits a warm tin of honey-spiced cookies and a sparkling cavern ruby.',
    rewardLabel: '3 Honey Bread + Ruby',
  },
  {
    id: 'gnome_bunker',
    title: 'Under the Forbidden Sign',
    hint: 'East of the woods stands a wooden sign warning: "Do not dig beneath this sign."',
    lore: 'Barnaby the Gnome spent six winters insulating his sub-meadow den, only for you to drop through his ceiling.',
    rewardLabel: 'Gnome Cap Cosmetic',
  },
  {
    id: 'rubber_duck',
    title: 'The Lonely Bath Duck',
    hint: 'Cross east into the glowing Shroomlight Fen lagoon and greet the bright yellow visitor.',
    lore: 'Nobody knows how a squeaky bath toy drifted into an ancient mushroom pond, yet its squeak echoes joyfully.',
    rewardLabel: 'Squeaky Duck Hat',
  },
  {
    id: 'wishing_well',
    title: 'Echoes in the Sandstone Well',
    hint: 'Travel west to Duneside Oasis Village and make a wish at the carved sandstone well.',
    lore: 'Tossing an offering into the desert basin wakes a gentle wind spirit that lightens every step.',
    rewardLabel: 'Moon Boots (Low Gravity)',
  },
  {
    id: 'sky_cake',
    title: 'The Cake Is Real',
    hint: 'Use Spring Pads or build skyward to reach Cloudspire Island floating above the valley.',
    lore: 'Perched atop a sunlit cloud sits a freshly frosted berry cake with a flame that never goes out.',
    rewardLabel: '+20 Max HP & Full Heal',
  },
  {
    id: 'dev_vault',
    title: 'The Architect’s Breakroom',
    hint: 'Mine deep beneath the eastern crystal caverns into sealed obsidian brick.',
    lore: 'An unpowered CRT terminal hums softly beside a lukewarm espresso left behind by the world builder.',
    rewardLabel: '+35% Mining Speed',
  },
  {
    id: 'midnight_owl',
    title: 'Moonlit Owl Shrine',
    hint: 'Visit the stone Owl Shrine northwest of the meadow at night—or place two torches nearby.',
    lore: 'When lantern light or starlight meets the carved pedestal, a silver owl gifts pure cavern crystals.',
    rewardLabel: '3 Crystals + Night Vision Glow',
  },
  {
    id: 'konami_aurora',
    title: 'Konami Constellation',
    hint: 'Enter the classic 10-key sequence (Up Up Down Down Left Right Left Right B A) while exploring.',
    lore: 'The valley sky remembers old arcade magic and bursts into northern lights.',
    rewardLabel: 'Rainbow Trail + Star Shower',
  },
];

export const KONAMI_SEQUENCE = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
] as const;

export function normalizeKeyForSequence(key: string): string {
  return key.toLowerCase();
}

export function advanceKeyBuffer(buffer: string[], rawKey: string, maxLen = 12): string[] {
  const k = normalizeKeyForSequence(rawKey);
  const next = [...buffer, k];
  if (next.length > maxLen) {
    return next.slice(next.length - maxLen);
  }
  return next;
}

export function matchesKonamiSequence(buffer: string[]): boolean {
  if (buffer.length < KONAMI_SEQUENCE.length) return false;
  const tail = buffer.slice(buffer.length - KONAMI_SEQUENCE.length);
  return KONAMI_SEQUENCE.every((expected, idx) => tail[idx] === expected);
}

export function matchesSecretWord(buffer: string[], word: string): boolean {
  const chars = word.toLowerCase().split('');
  if (buffer.length < chars.length) return false;
  const tail = buffer.slice(buffer.length - chars.length);
  return chars.every((ch, idx) => tail[idx] === ch);
}

export function getEggMeta(id: EasterEggId): EasterEggMeta {
  const found = EASTER_EGGS.find((e) => e.id === id);
  if (!found) {
    throw new Error(`Unknown easter egg id: ${id}`);
  }
  return found;
}
