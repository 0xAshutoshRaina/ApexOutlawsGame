import { clamp, PI, sin } from '../config.js';

// Simulation and rendering share a clock so pause, low frame rates and retries cannot skip a phase.
export const SLIDE_TIME = 0.92;
const RUN_START = 1.2;
const RUN_END = 2.08;
const MOUNT_START = 2.36;
export const RECOVERY_TIME = 2.8;
export const RIVAL_FALL_TIME = 2.5;
const LANDING_OFFSET = 1.42;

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
  const rise = ramp(t, SLIDE_TIME - 0.07, RUN_START);
  const run = clamp((t - RUN_START) / (RUN_END - RUN_START), 0, 1);
  const sprint = ramp(run, 0, 0.12) * (1 - ramp(run, 0.84, 1));
  const lift = ramp(t, RUN_END - 0.06, MOUNT_START + 0.06);
  const mount = ramp(t, MOUNT_START, RECOVERY_TIME);
  const stride = run * 4 * PI;
  return {
    slide,
    rise,
    run,
    sprint,
    lift,
    mount,
    stride,
    step: sin(stride) * sprint,
    fall: ramp(t, 0, 0.31) * (1 - lift),
    spin: 1.5 * PI * slide + 0.5 * PI * rise,
    x: (LANDING_OFFSET - 0.55 * run - 0.31 * lift) * slide * (1 - mount),
    z: (3.18 - 3 * run) * slide * (1 - mount),
    camera: ramp(t, 0, 0.48) * (1 - ramp(t, RUN_END, RECOVERY_TIME))
  };
}
