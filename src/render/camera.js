import { camera, V } from './device.js';
import { roadPoint } from './geometry.js';
import { bank, heading, slope } from '../tracks.js';
import { clamp, ease, mix, RAIL } from '../config.js';
import { game } from '../state.js';
import { ramp, recoveryPose } from '../race/recovery.js';

let followX = 0;

// A rider directly between the lens and the rear wheel would fill the entire frame.
// Cull only the obstructing bike, not the ones passing on either side.
export function clearSightline(player) {
  const eye = camera.position;
  const bike = player.model.root.position;
  const dx = bike.x - eye.x,
    dz = bike.z - eye.z;
  const lengthSq = dx * dx + dz * dz;
  for (const actor of game.actors) {
    const root = actor.model.root;
    if (!root.visible || actor === player || actor.s > player.s - 1.35) continue;
    const x = root.position.x - eye.x,
      z = root.position.z - eye.z;
    const t = clamp((x * dx + z * dz) / lengthSq, 0, 1);
    if (Math.hypot(x - t * dx, z - t * dz) < 0.73) root.visible = false;
  }
}

function chase(p, dt, speed, roll, ahead) {
  const { lean, load } = p.motion;
  const recovery = p.crash ? recoveryPose(p.crash) : null;
  const intro = ramp(game.countdown, 0.28, 2);
  const back = mix(3.61, 2.99, speed) + 0.14 * load;

  // Dampen the lateral axis only. Following world position directly lags too far at racing speed.
  const offset = clamp(roll * 6.4 + 0.51 - lean * 0.32, -1.04, 1.04);
  const desired = p.x + offset;
  followX = dt ? ease(followX, desired, 8.5, dt) : desired;
  followX = clamp(clamp(followX, p.x - 1.55, p.x + 1.55), -RAIL + 0.8, RAIL - 0.8);
  const height = 1.87 - speed * 0.28 + load * 0.12;
  const eye = roadPoint(p.s - back, followX, height);
  const target = roadPoint(p.s + 9, p.x * 0.83, 0.2);
  const far = roadPoint(p.s + ahead, p.x * 0.83);
  const lookX = eye.x + ((far.x - eye.x) * (target.z - eye.z)) / (far.z - eye.z);
  target.x += clamp(lookX - target.x, -1.5, 1.5);

  // Cut on the second beep rather than orbiting through the occupied grid slots.
  const focus = eye.clone().lerp(target, back / (back + 9));
  if (recovery) {
    // Frame both silhouettes from behind the runner, then follow the sprint back to the saddle.
    const { x, z, rise, look, camera: weight } = recovery;
    const root = p.model.root;
    const side = p.fallSide;
    const out = clamp(p.x - side * 0.65, -RAIL + 0.55, RAIL - 0.55) - p.x;
    const trail = new V(out, 2.22 - 0.61 * rise, z + 3.15 - 0.37 * look);
    const aim = new V(side * (x - 0.48), 0.54 + 0.27 * rise, z * 0.81);
    eye.lerp(root.localToWorld(trail), weight);
    focus.lerp(root.localToWorld(aim), weight);
  } else if (intro) {
    const root = p.model.root;
    if (game.countdown > 2) {
      const slide = 3 - game.countdown;
      eye.copy(root.localToWorld(new V(1.37 - slide * 0.86, 0.815 + slide * 0.18, -3.09 + slide * 0.29)));
      focus.copy(root.localToWorld(new V(0, 0.981, -0.19)));
    } else {
      eye.lerp(root.localToWorld(new V(2.49, 1.067, 1.885)), intro);
      focus.lerp(root.localToWorld(new V(0, 0.971, -0.095)), intro);
    }
  }
  camera.position.copy(eye);
  camera.lookAt(focus);
  camera.rotateZ((roll * 0.33 - lean * 0.108) * (1 - (recovery?.camera ?? 0)) * (1 - intro));
}

function helmet(p, speed, roll, ahead) {
  const { lean, load, yaw, heave, brace, shift } = p.motion;
  const head = new V(shift * 0.063, 1.53 - speed * 0.06 + brace * 0.042 + heave, 0.22 - brace * 0.055);
  head.applyAxisAngle(new V(0, 0, 1), -lean * 0.89);
  camera.position.copy(p.model.root.localToWorld(head));
  const roadYaw = heading(p.s);
  const lead = clamp(heading(p.s + ahead * 0.5) - roadYaw, -0.15, 0.15);
  const pitch = Math.atan(slope(p.s + 3) * Math.cos(roadYaw));
  camera.rotation.set(
    pitch - 0.14 - load * 0.03,
    roadYaw + lead + yaw * 0.52,
    roll * 0.82 - lean * 0.44,
    'YXZ'
  );
}

export function updateCamera(dt, speed, speedBlur) {
  const p = game.player;
  const roll = bank(p.s);
  const ahead = 9 + 21 * speed;
  const firstPerson = game.helmetView && !p.crash;
  if (firstPerson) {
    followX = p.x;
    helmet(p, speed, roll, ahead);
  } else {
    chase(p, dt, speed, roll, ahead);
  }
  const vibration = game.shake + speedBlur * (p.nitro ? 0.088 : 0.052);
  const amplitude = firstPerson ? 0.16 : 0.5;
  camera.translateX((Math.random() - 0.5) * vibration * amplitude);
  camera.translateY((Math.random() - 0.5) * vibration * amplitude);
  camera.fov = 62 + 16 * speed;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return firstPerson;
}
