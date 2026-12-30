import { held } from '../state.js';

// Both keyboard layouts drive the same seven continuous controls. Strikes are separate edges.
export const GAS = 1,
  BRAKE = 2,
  LEFT = 4,
  RIGHT = 8,
  LEAN_LEFT = 16,
  LEAN_RIGHT = 32,
  NITRO = 64;
export const ALL_CONTROLS = GAS | BRAKE | LEFT | RIGHT | LEAN_LEFT | LEAN_RIGHT | NITRO;

export function readControls() {
  return (
    (held('ArrowUp', 'KeyW') ? GAS : 0) |
    (held('ArrowDown', 'KeyS') ? BRAKE : 0) |
    (held('ArrowLeft', 'KeyA') ? LEFT : 0) |
    (held('ArrowRight', 'KeyD') ? RIGHT : 0) |
    (held('Home', 'KeyQ') ? LEAN_LEFT : 0) |
    (held('PageUp', 'KeyE') ? LEAN_RIGHT : 0) |
    (held('KeyN', 'ShiftLeft') ? NITRO : 0)
  );
}
