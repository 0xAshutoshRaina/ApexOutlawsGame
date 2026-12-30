import { gridSlot, roster } from '../config.js';

export const VERSION = 1;
export const MAX_PLAYERS = 4;
export const MAX_BOTS = roster.length + 1 - MAX_PLAYERS;
export const TICK_RATE = 90;
export const FRAME_TICKS = 3;
export const REJOIN_SECONDS = 20;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{6}$`);
export const STOCK = Object.freeze({ Engine: 0, Armor: 0, Nitro: 0 });
export const STATUS = { finished: 'Finished', left: 'Left', busted: 'Busted', out: 'Out', dnf: 'DNF' };

// Grid order doubles as a stable index into the existing bike models on every PC.
export function launchGrid(slot, humans) {
  if (slot < humans) return { x: (slot - (humans - 1) / 2) * 1.55, s: 0 };
  const { x, s } = gridSlot(slot - humans);
  return { x, s: s + 4 };
}
