import { abs, clamp, mix, PI, RAIL_CONTACT, sin } from '../config.js';

// Simulation and rendering share a clock so pause, low frame rates and retries cannot skip a phase.
export const SLIDE_TIME = 0.92;
const RUN_START = 1.3;
const RUN_END = 2.12;
const MOUNT_START = 2.39;
export const RECOVERY_TIME = 2.8;
export const RIVAL_FALL_TIME = 2.5;
const LANDING_OFFSET = 1.78;

export function fallSide(x, impactSide) {
  if (impactSide && abs(x + impactSide * LANDING_OFFSET) <= RAIL_CONTACT) return impactSide;
  return x > 0 ? -1 : 1;
}

// Reserve the strip between the downed bike and the rider's landing spot.
export function passingLane(player, x, clearance, limit) {
  const middle = player.x + player.fallSide * LANDING_OFFSET * 0.5;
  const halfWidth = clearance + LANDING_OFFSET * 0.5;
  const left = middle - halfWidth;
  const right = middle + halfWidth;
  if (x <= left || x >= right) return x;
  return left < -limit || (right <= limit && x >= middle) ? right : left;
}

export function ramp(value, start, end) {
  const t = clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

export function recoveryPose(remaining) {
  const t = RECOVERY_TIME - remaining;
  const slide = 1 - (1 - clamp(t / SLIDE_TIME, 0, 1)) ** 2;
  const rise = ramp(t, 0.65, 1.05);
  // The helmet finds the bike first. Plant both boots, turn the shoulders, then push off.
  const look = ramp(t, 0.81, 1.02) * (1 - ramp(t, 1.13, RUN_START));
  const turn = mix(-0.79, 0.21, ramp(t, 1.06, RUN_START));
  const run = clamp((t - RUN_START) / (RUN_END - RUN_START), 0, 1);
  const travel = mix(run, ramp(run, 0, 1), 0.64);
  const sprint = ramp(run, 0, 0.17) * (1 - ramp(run, 0.82, 1));
  const lift = ramp(t, RUN_END - 0.06, MOUNT_START + 0.06);
  const mount = ramp(t, MOUNT_START, RECOVERY_TIME);
  const stride = mix(run, travel, 0.5) * 4 * PI;
  return {
    slide,
    rise,
    look,
    turn: turn * slide * (1 - mount),
    run,
    sprint,
    lift,
    mount,
    stride,
    step: sin(stride) * sprint,
    fall: ramp(t, 0, 0.31) * (1 - lift),
    spin: 1.5 * PI * ramp(t, 0, 0.65) + 0.5 * PI * rise,
    x: (mix(LANDING_OFFSET, 0.91, travel) - 0.35 * lift) * slide * (1 - mount),
    z: mix(4.85, 0.18, travel) * slide * (1 - mount),
    camera: ramp(t, 0, 0.34) * (1 - ramp(t, RUN_END, RECOVERY_TIME))
  };
}
