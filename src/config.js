const FINISH = 5000,
  ROAD = 6.75,
  RAIL = ROAD + 2.3,
  SAVE = 'apex-outlaws-v1';
// Lateral distances from the centre line, in metres along the banked road.
export const VERGE = RAIL + 0.95;
export const RAIL_CONTACT = RAIL - 0.54;
export const RIDER_LINE = ROAD - 0.5;
export const PLAYER_NUMBER = 7;
export const PLAYER_COLOR = 0xe22616;
export const rivalSkill = (id) => ((id * 7) % 13) / 12;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const { sin, cos, PI, abs } = Math;
export const CONTACT_PHASE = 0.39;
export const ARREST_SPEED = 5;
export const POLICE_COMBAT_SPEED = 20;
const upgrades = ['Engine', 'Armor', 'Nitro'];
const roster = [
  ['Vega', 0x39ddea],
  ['Blitz', 0xf4c733],
  ['Iris', 0xad6aff],
  ['Rook', 0x81d536],
  ['Kilo', 0xee446a],
  ['Echo', 0xe9ebe5],
  ['Jett', 0x2874e7],
  ['Nyx', 0xff75c1],
  ['Rex', 0xff8d26],
  ['Vale', 0x19b589],
  ['Ash', 0x9c99a8],
  ['Fuse', 0xffea86]
];
export const fleet = [
  ['freight', 0xf3f3ec, 'OC 094'],
  ['gt', 0x1463b2, 'VLT 87'],
  ['utility', 0xbb2528, 'H 385'],
  ['freight', 0xe98919, 'FS 230'],
  ['fastback', 0x929ba7, 'KV 551'],
  ['gt', 0xf0b32f, 'GT 803'],
  ['freight', 0x176269, 'PR 651'],
  ['utility', 0x294751, 'CR 430']
];

export function gridSlot(i) {
  if (i === -1) return { x: 0, s: 0 };
  const row = Math.floor((i + 1) / 3);
  const column = [-1, 1, 0][i % 3];
  // Keep the two launch opponents within reach, then stagger the field across the wider lanes.
  const spread = row ? ROAD * (row % 2 ? 0.55 : 0.66) : 2.25;
  return { x: column * spread + (row % 2 ? 0.48 : 0), s: row * 4.8 + 0.7 + (i % 3) * 0.29 };
}

function randomSource(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export { randomSource, upgrades, SAVE, sin, mix, abs, PI, clamp, cos, FINISH, ROAD, RAIL, ease, roster };
