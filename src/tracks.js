import { sin, abs, clamp, randomSource, FINISH } from './config.js';

export const SECTION = 180;

export const tracks = [
  {
    name: 'Pacific Coast',
    biome: 'coast',
    description: 'Sweep past the lighthouse, offshore wind farm and cliffside bridges.',
    crossings: [0, 4, 7, 12, 16, 22, 25],
    landmarks: { 1: 'lighthouse', 6: 'turbines', 14: 'lighthouse', 21: 'turbines' },
    dampness: 0.115,
    center: (s) => 24 * sin(s / 102) + 8 * sin(s / 52) + 2.5 * sin(s / 31),
    hill: (s) => 5 * sin(s / 86) + 9 * sin(s / 173),
    grip: 1,
    traffic: 1,
    sky: [0xffba78, 0xd47a75, 0x535581],
    fog: 0xf7c398,
    haze: 0.0049,
    sun: 0xffce99,
    power: 3.55
  },
  {
    name: 'Redwood Run',
    biome: 'forest',
    description: 'Lookout towers above the pines. Link the bends before each misty crest.',
    crossings: [0, 3, 8, 12, 15, 20, 24],
    landmarks: { 1: 'lookout', 5: 'waterTower', 11: 'lookout', 18: 'waterTower', 26: 'lookout' },
    dampness: 0.18,
    center: (s) => 15 * sin(s / 54) + 5.5 * sin(s / 31) + 27 * sin(s / 192),
    hill: (s) => 4.6 * sin(s / 48) + 12 * sin(s / 120),
    grip: 0.93,
    traffic: 0.91,
    sky: [0xffd99a, 0x789ba1, 0x304266],
    fog: 0x97b2a1,
    haze: 0.009,
    sun: 0xffdfab,
    power: 3.1
  },
  {
    name: 'Redstone Canyon',
    biome: 'desert',
    description: 'Wind turbines, water towers and sandstone arches. Brake early for tight bends.',
    crossings: [0, 4, 6, 10, 15, 19, 24, 26],
    landmarks: { 1: 'turbines', 8: 'waterTower', 14: 'turbines', 22: 'waterTower' },
    dampness: -0.25,
    center: (s) => 28 * sin(s / 81) - 9.2 * sin(s / 35) + 3 * sin(s / 24),
    hill: (s) => 7 * sin(s / 73) - 5 * sin(s / 103),
    grip: 1.03,
    traffic: 0.86,
    sky: [0xffb865, 0x579bc5, 0x29488e],
    fog: 0xeeb68c,
    haze: 0.0048,
    sun: 0xffe2b1,
    power: 4.1
  },
  {
    name: 'Glacier Pass',
    biome: 'alpine',
    description: 'Race beneath the cable cars. Low grip rewards a steady line on steep descents.',
    crossings: [0, 5, 9, 12, 18, 21, 26],
    landmarks: { 1: 'gondolas', 7: 'lookout', 14: 'gondolas', 19: 'lookout', 24: 'gondolas' },
    dampness: 0.13,
    center: (s) => 17 * sin(s / 51) + 7 * sin(s / 32) - 22 * sin(s / 104),
    hill: (s) => 21 * sin(s / 129) + 5 * sin(s / 59),
    grip: 0.79,
    traffic: 0.79,
    sky: [0xffd9ad, 0x87b9ea, 0x425088],
    fog: 0xc1d6eb,
    haze: 0.0068,
    sun: 0xffebd1,
    power: 2.85
  },
  {
    name: 'Neon Harbor',
    biome: 'city',
    description: 'Pass the illuminated wheel and dock cranes. Watch for traffic on the wet expressway.',
    crossings: [0, 3, 7, 13, 17, 20, 26],
    landmarks: { 1: 'wheel', 6: 'crane', 12: 'wheel', 18: 'crane', 24: 'wheel' },
    dampness: 0.31,
    center: (s) => 20 * sin(s / 104) - 12 * sin(s / 53) + 5 * sin(s / 36),
    hill: (s) => 3 * sin(s / 77) - 1.2 * sin(s / 42),
    grip: 0.88,
    traffic: 1.36,
    sky: [0xcb769e, 0x483d76, 0x14223c],
    fog: 0x514573,
    haze: 0.0054,
    sun: 0xf1afc4,
    power: 1.18
  }
];
export const difficulties = [
  { name: 'Street', pace: -10, traffic: 0.82, drift: 0.79, aggression: 0.25 },
  { name: 'Pro', pace: 0, traffic: 1, drift: 1, aggression: 0.64 },
  { name: 'Outlaw', pace: 8, traffic: 1.21, drift: 1.12, aggression: 1 }
];
export let route = tracks[0],
  difficulty = difficulties[1];

// Authored sight lines, with stable local variations even if a streamed section is rebuilt.
export function sectionLayout(begin, course = route) {
  const section = Math.floor(begin / SECTION);
  const slot = section % Math.ceil(FINISH / SECTION);
  const rand = randomSource(Math.imul(section + 1, 2654435761) ^ course.sun);
  const index = course.crossings.indexOf(slot);
  let span = null;
  if (begin >= 0 && index !== -1) {
    const start = 43 + Math.floor(rand() * 19);
    const end = start + 55 + Math.floor(rand() * 38);
    span = { start, end, variant: index % 3 };
  }
  const landmark = begin >= 0 ? course.landmarks[slot] : null;
  const sign = 12 + Math.floor(rand() * (span ? 15 : 26));
  const board = landmark || rand() < 0.3 ? null : span ? span.end + 16 : 84 + Math.floor(rand() * 72);
  return { span, landmark, sign, board };
}

export function underSpan(span, local) {
  return !!span && local >= span.start - 4 && local <= span.end + 4;
}
export function chooseTrack(index) {
  route = tracks[index % tracks.length];
}
export function shiftDifficulty(delta) {
  difficulty =
    difficulties[(difficulties.indexOf(difficulty) + delta + difficulties.length) % difficulties.length];
}

const center = (s) => route.center(s);
const hill = (s) => route.hill(s);
const slope = (s, course = route) => (course.hill(s + 1) - course.hill(s - 1)) * 0.5;
const heading = (s, course = route) => -Math.atan((course.center(s + 1) - course.center(s - 1)) * 0.5);
export const curvature = (s, course) => (heading(s + 4, course) - heading(s - 4, course)) / 8;

// Roll the road into the turn, with a smooth limit on the tightest switchbacks.
export function bank(s, course) {
  return 0.15 * Math.tanh((heading(s + 10, course) - heading(s - 10, course)) * 6);
}

export function roadFrame(s, course) {
  const yaw = heading(s, course);
  const pitch = Math.atan(slope(s, course) * Math.cos(yaw));
  return { yaw, pitch, roll: bank(s, course) };
}

// Both the corner advisory and the AI use the sharpest part of the upcoming turn.
export function bendAhead(s, course = route) {
  let bend = 0;
  for (let d = 6; d <= 62; d += 14) {
    const k = curvature(s + d, course);
    if (abs(k) > abs(bend)) bend = k;
  }
  return { bend, limit: clamp(3.6 * Math.sqrt((14 * course.grip) / Math.max(0.0001, abs(bend))), 92, 310) };
}

export function driftSpeed(s, speed, course = route, level = difficulty) {
  const force = (curvature(s, course) * (speed / 3.6) ** 2) / course.grip;
  return clamp(force * 0.173 * level.drift, -9.5, 9.5);
}

export { center, hill, heading, slope };
