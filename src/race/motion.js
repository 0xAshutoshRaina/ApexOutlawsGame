import { abs, clamp, cos, ease, mix, PLAYER_NUMBER, ROAD, roster, sin } from '../config.js';
import { bank, slope } from '../tracks.js';

export const FRONT = -0.785,
  REAR = 0.755,
  RADIUS = 0.335;
export const FRONT_WIDTH = 0.069,
  REAR_WIDTH = 0.119;
export const tread = [
  [0.21, 0.7],
  [0.232, 0.88],
  [0.253, 0.98],
  [0.273, 1],
  [0.293, 0.94],
  [0.314, 0.75],
  [0.327, 0.49],
  [0.333, 0.24],
  [RADIUS, 0]
];

// The simulation and rig use the same seat, grips, riding posture and exhaust locations.
const frames = {
  sport: { seat: 0.825, grip: [0.377, 1.005, -0.411], pitch: 0.61, pipe: [0.237, 0.446, 0.688] },
  sprint: { seat: 0.851, grip: [0.363, 1.01, -0.391], pitch: 0.56, pipe: [0.24, 0.641, 0.902] },
  gt: { seat: 0.843, grip: [0.389, 1.06, -0.371], pitch: 0.48, pipe: [0.269, 0.547, 0.994] },
  street: { seat: 0.793, grip: [0.397, 1.078, -0.315], pitch: 0.38, pipe: [0.269, 0.564, 0.904] },
  patrol: { seat: 0.811, grip: [0.414, 1.117, -0.294], pitch: 0.29, pipe: [0.29, 0.359, 1.055] }
};
function fit(id, kind) {
  return { ...frames[kind], kind, id, police: kind === 'patrol', street: kind === 'street' };
}
export const playerFit = fit(PLAYER_NUMBER, 'sport');
export const patrolFit = fit(16, 'patrol');
export const rivalFits = roster.map((_, i) => {
  const number = i + 1 < PLAYER_NUMBER ? i + 1 : i + 2;
  return fit(number, ['street', 'sprint', 'gt'][number % 3]);
});

export function restMotion(x, s, speed = 0) {
  return {
    x,
    s,
    speed,
    yaw: 0,
    lean: 0,
    load: 0,
    shift: 0,
    brace: 0,
    recoil: 0,
    front: { travel: 0, rate: 0, contact: 0 },
    rear: { travel: 0, rate: 0, contact: 0 },
    wheelPitch: 0,
    lift: 0,
    pitch: 0,
    heave: 0
  };
}

// Find the low point of each rounded tread independently of suspension travel.
function wheelLift(axle, width, lean) {
  const s = sin(lean),
    c = cos(lean);
  let height = 0;
  axle.contact = 0;
  for (const [r, k] of tread) {
    const x = Math.sign(lean) * k * width;
    const y = RADIUS - r;
    const depth = x * s - y * c;
    if (depth <= height) continue;
    height = depth;
    axle.contact = x * c + y * s;
  }
  return height;
}

function spring(axle, target, frequency, limit, dt) {
  // Semi-implicit integration at the physics tick, not the display frame rate.
  axle.rate += ((target - axle.travel) * frequency ** 2 - 1.32 * frequency * axle.rate) * dt;
  axle.travel += axle.rate * dt;
  if (axle.travel > limit) {
    axle.travel = limit;
    axle.rate = Math.min(0, axle.rate);
  }
}

function ripple(s) {
  return sin(s * 0.83) + 0.55 * sin(s * 2.74) + 0.37 * sin(s * 5.29);
}

export function stepMotion(a, dt, course) {
  if (!dt || a.crash) return;
  const m = a.motion;
  const speed = a.speed / 3.6;
  const lateral = (a.x - m.x) / dt;
  const yaw = -Math.atan2(lateral, Math.max(14, speed));
  m.yaw = ease(m.yaw, clamp(yaw, -0.36, 0.36), 12, dt);
  const turn = bank(a.s, course) * clamp((a.speed / 135) ** 2, 0, 1.7);
  const maxLean = a.human ? Math.max(0.61, abs(a.lean)) : 0.61;
  m.lean = clamp(a.lean - turn, -maxLean, maxLean);
  const load =
    abs(a.s - m.s) > 12 || abs(a.speed - m.speed) > 50 ? 0 : clamp((m.speed - a.speed) / (dt * 72), -1, 1);
  m.load = ease(m.load, load, 14, dt);
  m.shift = ease(m.shift, m.lean, 8, dt);
  m.brace = ease(m.brace, m.load, 9, dt);
  m.recoil = ease(m.recoil, a.recoil, 36, dt);
  m.x = a.x;
  m.s = a.s;
  m.speed = a.speed;

  const front = wheelLift(m.front, FRONT_WIDTH, m.lean);
  const rear = wheelLift(m.rear, REAR_WIDTH, m.lean);
  const wheelSlope = (front - rear) / (REAR - FRONT);
  m.wheelPitch = Math.atan(wheelSlope);
  m.lift = (front + wheelSlope * FRONT) * cos(m.wheelPitch);

  const roughness = mix(0.0045, 0.021, clamp(abs(a.x) - ROAD, 0, 1)) * Math.min(1, speed / 9);
  const crest = clamp((slope(a.s + 1, course) - slope(a.s - 1, course)) * speed ** 2 * 0.001, -0.01, 0.01);
  const sag = crest + 0.013 * m.lean ** 2;
  const braking = Math.max(0, m.load),
    thrust = Math.max(0, -m.load);
  const dive = sag + 0.068 * braking - 0.023 * thrust + roughness * ripple(a.s - FRONT);
  const squat = sag + 0.055 * thrust - 0.017 * braking + roughness * ripple(a.s - REAR);
  // Progressive bump stops keep the belly pan clear at the inside edge of a deep lean.
  const travel = 1 - 0.76 * clamp((abs(m.lean) - 0.52) / 0.35, 0, 1);
  spring(m.front, Math.max(-0.028, dive), 23, 0.069 * travel, dt);
  spring(m.rear, Math.max(-0.023, squat), 18, 0.054 * travel, dt);

  // Pitch the sprung mass through the deflections at the two axles, leaving the tyres untouched.
  m.pitch = Math.asin((m.rear.travel - m.front.travel) / (REAR - FRONT));
  m.heave = -m.front.travel + FRONT * sin(m.pitch) + RADIUS * (1 - cos(m.pitch));
}
