import type { EasterEggId, EasterEggMeta } from './types';

export const EASTER_EGGS: EasterEggMeta[] = [
  {
    id: 'camp_cat',
    title: 'Bramble the Camp Cat',
    hint: 'Spend a quiet moment beside the starting campfire and pet your feline companion three times.',
    lore: 'Bramble refuses to hunt slimes, but he does keep shiny relics tucked under his mossy log.',
    rewardLabel: 'Ancient Coin + Purr Blessing',
  },
  {
    id: 'gnome_bunker',
    title: 'Under the Forbidden Sign',
    hint: 'East of camp stands a wooden warning: "Please do not dig beneath this sign."',
    lore: 'Barnaby the Gnome spent six winters insulating his sub-meadow den, only for you to mine right through his skylight.',
    rewardLabel: 'Gnome Cap Cosmetic',
  },
  {
    id: 'rubber_duck',
    title: 'The Lonely Bath Duck',
    hint: 'Explore the glowing Shroomlight Fen pools far to the east.',
    lore: 'Nobody knows how a bright yellow bath toy drifted into an ancient mushroom lagoon, yet its squeak echoes across the valley.',
    rewardLabel: 'Squeaky Duck Hat',
  },
  {
    id: 'wishing_well',
    title: 'Echoes in the Sandstone Well',
    hint: 'Journey west into the Sunset Dunes and make a wish at the carved stone well.',
    lore: 'Tossing an offering into the dry desert basin wakes an ancient wind spirit.',
    rewardLabel: 'Moon Boots (Low Gravity)',
  },
  {
    id: 'sky_cake',
    title: 'The Cake Is Real',
    hint: 'Build skyward or ride the clouds high above the Whispering Woods.',
    lore: 'Perched atop a sunlit cloud island sits a freshly frosted berry cake with a candle that never blows out.',
    rewardLabel: '+20 Max HP & Full Heal',
  },
  {
    id: 'dev_vault',
    title: 'The Architect’s Breakroom',
    hint: 'Mine deep beneath the eastern ruins past the crystal layer into sealed obsidian.',
    lore: 'An unpowered CRT terminal hums softly beside a lukewarm mug of espresso left behind by the world builder.',
    rewardLabel: '+35% Mining Speed',
  },
  {
    id: 'midnight_owl',
    title: 'Moonlit Owl Shrine',
    hint: 'Visit the stone shrine west of camp when night falls—or light three torches nearby.',
    lore: 'When starlight hits the mossy pedestal, a silver owl descends with a shard of pure moonstone.',
    rewardLabel: '3 Crystals + Night Vision Glow',
  },
  {
    id: 'konami_aurora',
    title: 'Konami Constellation',
    hint: 'Input the timeless 10-key sequence from arcade history while exploring.',
    lore: 'Up, Up, Down, Down, Left, Right, Left, Right, B, A — the sky itself remembers the old magic.',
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
