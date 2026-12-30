import { game, inGame, contacts, held } from './state.js';
import { $ } from './ui/dom.js';

const auto = 'auto';

export function syncPad() {
  for (const button of $('ridePad').querySelectorAll('[data-code]')) {
    button.classList.toggle('pressed', held(button.dataset.code));
  }
  $('autoGas').setAttribute('aria-pressed', String(contacts.has(auto)));
}

export function bindTouch({ drive, pause, quit, camera, mute, back }) {
  const pad = $('ridePad');
  const riding = () => inGame() && !game.paused;
  const update = (code) => {
    syncPad();
    if (riding()) drive(code);
  };
  $('touchPause').onclick = () => pause(true);
  $('resumeRide').onclick = () => pause(false);
  $('quitRide').onclick = quit;
  $('touchCamera').onclick = camera;
  $('touchMute').onclick = $('pauseMute').onclick = mute;
  $('touchBack').onclick = back;
  $('full').hidden = !document.fullscreenEnabled;
  $('autoGas').onclick = () => {
    if (!riding()) return;
    if (!contacts.delete(auto)) contacts.set(auto, 'ArrowUp');
    update();
  };

  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  pad.addEventListener('pointerdown', (e) => {
    const button = e.target.closest('[data-code]');
    if (!button || !riding() || e.button !== 0) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, button.dataset.code);
    update(button.dataset.code);
  });
  pad.addEventListener('pointermove', (e) => {
    if (!contacts.has(e.pointerId)) return;
    // Slide between directions or pedals, but never fire a strike by dragging across it.
    const group = e.target.closest('[data-slide]');
    if (!group) return;
    const next = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-code]');
    if (!next || !group.contains(next) || next.dataset.code === contacts.get(e.pointerId)) return;
    contacts.set(e.pointerId, next.dataset.code);
    update();
  });
  const release = (e) => {
    if (contacts.delete(e.pointerId)) update();
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(name, release);
  matchMedia('(orientation: portrait)').addEventListener('change', () => {
    if (!riding()) return;
    contacts.clear();
    update();
  });
}
