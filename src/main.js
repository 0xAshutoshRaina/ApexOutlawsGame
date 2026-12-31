import { inGame, game, touch } from './state.js';
import { simulation, resetRace } from './race/simulation.js';
import { draw, setup, resize, prepareCourse } from './render/renderer.js';
import { loadAssets } from './render/assets.js';
import { route } from './tracks.js';
import { note, fail, $ } from './ui/dom.js';
import { save, persistent, toggleResolution } from './storage.js';
import { sound } from './audio.js';
import { pause, bindInput, lostFocus } from './input.js';
import { poster, lettering } from './ui/poster.js';
import { openMenu, screen } from './ui/menu.js';
import { configureHud } from './ui/hud.js';
import { createGarage } from './render/garage.js';
import { emit } from './render/particles.js';
import { createMultiplayer } from './network/multiplayer.js';
import { inviteCode } from './network/link.js';

function frame(now) {
  if (!inGame()) return;
  if (touch && now - game.last < 32) {
    game.frameId = requestAnimationFrame(frame);
    return;
  }
  const dt = Math.max(0, Math.min(0.1, (now - game.last) / 1000));
  game.last = now;
  if (!game.paused) {
    if (game.online) multiplayer.update(now, dt);
    else {
      let remaining = dt;
      while (remaining > 0 && inGame()) {
        const step = Math.min(1 / 90, remaining);
        simulation(step);
        remaining -= step;
      }
      if (!inGame()) {
        save();
        screen(game.state);
        return;
      }
    }
    draw(dt);
  }
  game.frameId = requestAnimationFrame(frame);
}

async function loadRenderer() {
  if (!gl) return false;
  try {
    const imports = await modules;
    if (!game.ready) setup(imports, gl);
    return true;
  } catch (error) {
    fail(
      'Unable to start the 3D engine. Check WebGL 2 and your connection to cdn.jsdelivr.net. ' + error.message
    );
    return false;
  }
}

let showroom, garageFrame;
async function previewGarage() {
  if (!(await loadRenderer()) || game.state !== 'garage') return;
  showroom ??= createGarage(game.player.model);
  $('poster').hidden = true;
  cancelAnimationFrame(garageFrame);
  let last = performance.now();
  function display(now) {
    if (game.state !== 'garage') return;
    showroom(Math.min(0.1, (now - last) / 1000));
    last = now;
    garageFrame = requestAnimationFrame(display);
  }
  display(last);
}

async function start() {
  if (game.loading || !gl) return;
  if (!game.ready) {
    game.loading = true;
    note(`Preparing ${route.name}...`);
    const ready = await loadRenderer();
    game.loading = false;
    $('notice').hidden = true;
    if (!ready) return;
  }
  prepareCourse();
  resetRace();
  beginRace();
}

function beginRace() {
  document.title = `Apex Outlaws | ${route.name}`;
  configureHud();
  $('front').hidden = $('poster').hidden = true;
  $('hud').hidden = false;
  $('view').focus({ preventScroll: true });
  draw(0);
  sound('tick');
  game.last = performance.now();
  if (document.hidden || !document.hasFocus()) pause(true);
  game.frameId = requestAnimationFrame(frame);
}

Object.assign(game, { sound, emit });
document.documentElement.classList.toggle('touch', touch);
poster();
lettering();
resize();
const multiplayer = createMultiplayer(loadRenderer, beginRace);
bindInput(() => {
  const saved = toggleResolution();
  const label = resize();
  note(saved ? label : `${label} / Storage unavailable, session only`);
}, multiplayer);
const gl = $('view').getContext('webgl2', {
  alpha: false,
  antialias: !touch,
  powerPreference: 'high-performance'
});
if (!gl) fail('WebGL 2 is unavailable. Enable hardware acceleration in Chrome, Edge or Firefox and reload.');
$('view').addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  lostFocus();
  fail('WebGL context lost. Reload the page to restart the game.');
});
const modules =
  gl &&
  Promise.all([
    import('three'),
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    touch ? null : import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/OutputPass.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/postprocessing/ShaderPass.js'),
    import('three/addons/shaders/FXAAShader.js'),
    loadAssets()
  ]);
if (gl)
  modules.catch(() =>
    fail('Three.js could not load. Connect to the internet and allow cdn.jsdelivr.net, then reload.')
  );
window.addEventListener('resize', resize);
openMenu(start, previewGarage, multiplayer.open);
if (inviteCode(location.hash)) multiplayer.open();
if (!persistent) note('Saved progress unavailable. Using a new session.');
