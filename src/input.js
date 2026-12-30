import { $, note } from './ui/dom.js';
import { initAudio, audioUpdate } from './audio.js';
import { keys, game, inGame, blocked } from './state.js';
import { attack } from './race/combat.js';
import { select, screen, changeClass } from './ui/menu.js';

const attacks = {
  Insert: 'punch',
  Numpad0: 'punch',
  KeyJ: 'punch',
  KeyZ: 'punch',
  Space: 'backhand',
  KeyK: 'backhand',
  KeyX: 'backhand',
  Enter: 'kick',
  KeyL: 'kick',
  KeyC: 'kick'
};
let multiplayer;
function activate() {
  $('focus').hidden = true;
  if (game.state !== 'multiplayer') $('view').focus({ preventScroll: true });
  initAudio();
}
function toggleFullscreen() {
  const request = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
  if (!request) note('Fullscreen is not supported here');
  else request.catch(() => note('Fullscreen unavailable - try F11'));
}
function pause(value) {
  if (game.online && !value && !multiplayer.connected()) return;
  keys.clear();
  game.player.queued = null;
  game.player.steering = 0;
  game.paused = value;
  if (game.online) {
    multiplayer.controls();
    if (value && multiplayer.connected()) {
      $('pauseLabel').textContent = 'Controls paused / Race continues';
      $('resumeHint').hidden = false;
    }
  }
  $('pause').hidden = !value;
  audioUpdate();
  if (!value) game.last = performance.now();
}
function lostFocus() {
  keys.clear();
  if (inGame()) pause(true);
  else $('focus').hidden = false;
}

function bindInput(changeResolution, network) {
  multiplayer = network;
  window.addEventListener('blur', lostFocus);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lostFocus();
  });
  window.addEventListener('pointerdown', activate);
  $('full').onclick = toggleFullscreen;
  $('resolution').onclick = changeResolution;
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (game.state === 'multiplayer') {
      activate();
      if (multiplayer.key(e)) return;
    }
    if (blocked.has(code) || code === 'Enter') e.preventDefault();
    if (e.repeat || keys.has(code) || e.metaKey || e.ctrlKey || e.altKey) return;
    activate();
    keys.add(code);
    if (code === 'KeyR' || (e.target === $('resolution') && (code === 'Enter' || code === 'Space'))) {
      changeResolution();
      return;
    }
    if (code === 'KeyF') {
      toggleFullscreen();
      return;
    }
    if (code === 'KeyM') {
      game.muted = !game.muted;
      $('sound').textContent = game.muted ? 'Sound off' : 'Sound on';
      audioUpdate();
      note(game.muted ? 'Muted' : 'Sound on');
      return;
    }
    if (inGame()) {
      if (game.paused && code === 'KeyB') {
        if (game.online) return multiplayer.quit();
        cancelAnimationFrame(game.frameId);
        $('notice').hidden = true;
        screen('menu');
      } else if (code === 'KeyP' || code === 'Escape') pause(!game.paused);
      else if (!game.paused && code === 'KeyV') {
        game.helmetView = !game.helmetView;
        note(game.helmetView ? 'Helmet camera' : 'Chase camera');
      } else if (!game.paused) {
        const strike = game.state === 'racing' ? attacks[code] : undefined;
        if (game.online) multiplayer.controls(strike);
        else if (strike) attack(strike);
      }
      return;
    }
    if (game.loading) return;
    if (game.state === 'tracks') {
      if (code === 'ArrowLeft' || code === 'KeyA') changeClass(-1);
      if (code === 'ArrowRight' || code === 'KeyD') changeClass(1);
    }
    if (code === 'ArrowUp' || code === 'KeyW' || (game.state === 'garage' && code === 'ArrowLeft'))
      select(game.selection - 1);
    if (code === 'ArrowDown' || code === 'KeyS' || (game.state === 'garage' && code === 'ArrowRight'))
      select(game.selection + 1);
    if (code === 'Enter') game.actions[game.selection][2]();
    if (code === 'Escape' && game.state !== 'menu') {
      if (game.state === 'garage') screen(game.origin, game.origin === 'finished' ? 1 : 2);
      else if (game.state === 'tracks') screen('menu', game.endless ? 3 : 4);
      else screen('menu', game.state === 'help' ? 1 : 0);
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (inGame() && game.online && !game.paused) multiplayer.controls();
  });
}
export { pause, bindInput, lostFocus };
