import { abs, cos, mix, sin, CONTACT_PHASE } from '../config.js';
import { game } from '../state.js';
import { route, roadFrame } from '../tracks.js';
import { ramp } from './recovery.js';

export const ARM = 0.343,
  LEG = 0.429;
export const WEAPON_LENGTH = { Chain: 1.17, Club: 0.74 };
export const RELEASE_PHASE = 0.51;

// Seat, torso and shoulder positions are needed between frames as well as when drawing the rider.
export function riderPose(a, phase = a.swing ? a.swing.elapsed / a.swing.duration : 0, clock = game.clock) {
  const { pitch, seat, police } = a.fit;
  const { shift, brace, recoil, lean } = a.motion;
  const side = a.swing?.side || 1;
  const kick = a.swing?.type === 'kick';
  const back = a.swing?.type === 'backhand';
  const wind = ramp(phase, 0, 0.18) * (1 - ramp(phase, 0.18, 0.36));
  const extension = ramp(phase, 0.16, CONTACT_PHASE) * (1 - ramp(phase, RELEASE_PHASE, 1));
  const tuck = ramp(a.speed, 24, 193) * (1 - extension);
  const target = a.swing?.target;
  const separation = target ? side * (target.x - a.x + 1.26 * (sin(target.motion.lean) - sin(lean))) : 2;
  const reachAcross = mix(0.32, 1, ramp(separation, 0.97, 1.51));
  const strike = side * (extension * reachAcross - 0.32 * wind);
  const footDown = a.crash ? 0 : (1 - ramp(a.speed, 1, 19)) * (1 - extension);
  const bob = 0.004 * sin(clock * 12 + a.fit.id);
  const body = {
    wind,
    extension,
    tuck,
    strike,
    footDown,
    x: shift * 0.125 + strike * (kick ? 0.193 : back ? 0.105 : 0.14) - footDown * 0.026,
    y: seat + 0.076 + bob + 0.022 * abs(shift) + 0.023 * extension,
    z: 0.166 - brace * 0.058 + 0.018 * tuck - (kick ? 0 : 0.049 * extension),
    pitch:
      -pitch -
      (police ? 0.17 : 0.26) * tuck +
      (kick ? 0.26 : 0.072) * extension +
      0.15 * abs(recoil) +
      brace * 0.165 +
      0.07 * footDown,
    twist: -side * (back ? 0.24 : 0.57) * extension + side * (back ? 0.63 : 0.29) * wind - 0.12 * shift,
    roll: -0.22 * shift + 0.09 * (lean - shift) - strike * (kick ? -0.21 : back ? 0.54 : 0.65) - recoil * 0.56
  };
  if (extension && !kick) {
    // Limit the lunge by the other arm's reach so its hand stays on the bar.
    const [x, y, z] = limbAnchor(body, -side, false);
    const [bar, height, depth] = a.fit.grip;
    const span = Math.sqrt(Math.max(0, (ARM * 1.99) ** 2 - (y - height) ** 2 - (z - depth - 0.017) ** 2));
    body.x -= side * Math.max(0, side * x + bar - span);
  }
  return body;
}

// Planar rotations in the same order as the rig's Euler angles. No WebGL dependency in physics.
function rotatePair(p, i, j, angle) {
  const c = cos(angle),
    s = sin(angle),
    v = p[i];
  p[i] = v * c - p[j] * s;
  p[j] = v * s + p[j] * c;
}

export function limbAnchor(body, side, hip) {
  if (hip) return [side * 0.124 + body.x * 0.79, body.y - 0.012, body.z + 0.014];
  const p = [side * 0.198, 0.406, -0.008];
  rotatePair(p, 2, 0, body.twist);
  rotatePair(p, 1, 2, body.pitch);
  rotatePair(p, 0, 1, body.roll);
  return [p[0] + body.x, p[1] + body.y, p[2] + body.z];
}

function worldAnchor(a, side, hip, phase, course, clock) {
  const p = limbAnchor(riderPose(a, phase, clock), side, hip);
  const m = a.motion;
  rotatePair(p, 1, 2, m.pitch);
  p[1] += m.heave;
  rotatePair(p, 0, 1, -m.lean);
  rotatePair(p, 1, 2, m.wheelPitch);
  p[1] += m.lift;
  rotatePair(p, 2, 0, m.yaw);
  p[0] += a.x;
  const road = roadFrame(a.s, course);
  rotatePair(p, 0, 1, road.roll);
  rotatePair(p, 1, 2, road.pitch);
  rotatePair(p, 2, 0, road.yaw);
  return [p[0] + course.center(a.s), p[1] + course.hill(a.s), p[2] - a.s];
}

// Targeting chooses a side; only a glove, boot or weapon that reaches the hit volume makes contact.
export function strikeAim(a, phase, course = route, clock = game.clock) {
  const { target, side, type, weapon } = a.swing;
  const kick = type === 'kick';
  const origin = worldAnchor(a, side, kick, phase, course, clock);
  const point = worldAnchor(target, -side, kick, undefined, course, clock);
  const distance = Math.hypot(point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]);
  const reach = (kick ? LEG : ARM) * 1.994;
  const tip = weapon ? WEAPON_LENGTH[weapon] : kick ? 0.18 : 0.085;
  const radius = kick ? 0.114 : 0.098;
  const travel = distance - radius - tip;
  const arm = Math.min(reach, Math.max(0.16, travel));
  return {
    point,
    offset: origin.map((v, i) => ((v - point[i]) * radius) / Math.max(0.001, distance)),
    reach: arm,
    contactLength: Math.max(0, distance - radius - arm),
    connects: travel <= reach
  };
}
