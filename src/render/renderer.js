import { game, touch } from '../state.js';
import { clamp, FINISH, PI, roster, PLAYER_COLOR, fleet, rivalSkill } from '../config.js';
import { playerFit, patrolFit, rivalFits } from '../race/motion.js';
import { nativeResolution, wallet } from '../storage.js';
import { roadWindow, finish, track } from './road.js';
import { pose } from './animation.js';
import { camera, renderer, initDevice, T, scene, geo, mat, renderSize, phoneSize, hdr } from './device.js';
import { roadPoint, standard, hot, place } from './geometry.js';
import {
  sky,
  range,
  sea,
  valleys,
  sunlight,
  sunDirection,
  reflect,
  resizeReflection,
  environment,
  wetRoad,
  setAtmosphere
} from './environment.js';
import { route, hill } from '../tracks.js';
import { updateCamera, clearSightline } from './camera.js';
import { cockpit, screenGeometry } from './cockpit.js';
import { hud, resizeHud } from '../ui/hud.js';
import { audioUpdate } from '../audio.js';
import { $ } from '../ui/dom.js';
import { lensPass } from './lens.js';
import { bike } from './bike.js';
import { wheelGeometries, tyreMaterial } from './bike-wheels.js';
import { riderGeometries } from './rider.js';
import { surface, fadedPaint, radialMap } from './textures.js';
import { positionVehicle, vehicle } from './traffic.js';
import { initParticles } from './particles.js';
import { vehicleFinishes } from './finishes.js';
import { createRoadProbe } from './reflections.js';

let composer, lens, fxaa, loadedCourse, instruments, headlamp, roadProbe;
let displayLimit = Infinity;
export function prepareCourse() {
  if (loadedCourse === route) return;
  setAtmosphere();
  roadWindow(0, true);
  place(finish, FINISH, 0);
  loadedCourse = route;
}
function draw(dt) {
  const p = game.player,
    s = p.s,
    ratio = clamp(p.speed / (game.online ? 190 : 190 + 15 * wallet.Engine), 0, 1);
  roadWindow(s);
  finish.visible = !game.endless && s > FINISH - 400;
  for (const a of game.actors) pose(a, dt);
  for (const car of game.traffic) positionVehicle(car, car.s - s, dt, game.helmetView);
  const speedBlur = clamp((p.speed - 82) / 108, 0, 1) ** 2;
  const firstPerson = updateCamera(dt, ratio, speedBlur);
  const night = route.biome === 'city';
  const b = p.model;
  headlamp.intensity = p.crash ? 0 : night ? 490 : 76;
  b.sprung.localToWorld(headlamp.position.set(0, 0.912, -1.15));
  headlamp.target.position.copy(roadPoint(s + 13, p.x - 9 * p.motion.yaw, 0.23));
  sky.position.copy(camera.position);
  range.position.set(-camera.position.x * 0.85, -camera.position.y * 0.8, 0);
  sea.position.z = -s;
  sea.material.map.offset.y = s / 100;
  sea.material.normalMap.offset.y = ((game.clock * 0.21 + s) * 56) / 1300;
  for (const [index, mist] of valleys.entries()) {
    const distance = (Math.floor(s / 45) + index + 1) * 45;
    const gap = distance - s;
    mist.position.set(-32, hill(distance) + 3, -distance);
    mist.visible = mist.position.y <= 4 && gap > 15 && gap < 290;
    mist.material.opacity = 0.24 * clamp((gap - 15) / 45, 0, 1);
  }
  sunlight.target.position.copy(roadPoint(s + 8));
  sunlight.position.copy(sunlight.target.position).addScaledVector(sunDirection, 56);
  if (roadProbe) {
    roadProbe.capture(p);
    reflect();
  }
  if (firstPerson) instruments.render(p);
  else clearSightline(p);
  if (lens) {
    const projectedSun = sunDirection.clone().add(camera.position).project(camera);
    lens.uniforms.sunUV.value.set(
      projectedSun.z > 1 ? -1 : projectedSun.x * 0.5 + 0.5,
      projectedSun.y * 0.5 + 0.5
    );
    lens.uniforms.focalLength.value = camera.projectionMatrix.elements[5] * 0.5;
    lens.uniforms.speedBlur.value = speedBlur;
    lens.uniforms.tDepth.value = composer.readBuffer.depthTexture;
  }
  composer.render(dt);
  roadProbe?.release();
  if (firstPerson) instruments.show(false);
  hud();
  audioUpdate();
}

function resize() {
  const view = $('view').getBoundingClientRect();
  const { width, height } = touch
    ? phoneSize(view, devicePixelRatio, displayLimit)
    : renderSize(view.width, devicePixelRatio, nativeResolution, displayLimit);
  $('resolutionLabel').textContent = nativeResolution ? 'Native' : '1080p cap';
  $('resolution').setAttribute('aria-pressed', String(nativeResolution));
  const label = `${nativeResolution ? 'Native' : 'Performance'} / ${width} x ${height}`;
  $('resolution').title = `${label}. Press R to switch resolution.`;
  if (!renderer || !composer) return label;
  // On wide phones expand the field of view instead of stretching the bike.
  if (touch) camera.aspect = width / height;
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  fxaa.uniforms.resolution.value.set(1 / width, 1 / height);
  resizeHud(width, height);
  const detail = touch ? 0.5 : clamp(width / 1920, 1, 2);
  resizeReflection(detail);
  instruments.resize(detail);
  if (game.paused && game.ready) draw(0);
  return label;
}
function reflectable(obj) {
  if (!obj.userData.road && !obj.userData.detail) obj.layers.enable(1);
}

// A human's bike, paint and number must look the same from every seat.
export function followRider(slot, humans = slot + 1) {
  const local = game.actors[slot];
  for (const [index, a] of game.actors.entries()) {
    a.name = a.defaultName;
    a.human = index < humans;
    a.tag.hidden = true;
    const model = a.modelFor(a.human);
    if (model !== a.model) {
      a.model?.root.removeFromParent();
      a.model = model;
      if (!model.root.parent) scene.add(model.root);
    }
    model.distant.visible = a !== local;
    for (const group of [model.lean, model.rider]) {
      group.traverse((m) => {
        if (a === local && !m.userData.detail) m.layers.enable(1);
        else m.layers.disable(1);
      });
    }
    for (const part of model.distant.children) {
      part.layers.set(1);
      if (!model.lean.visible) part.layers.enable(0);
    }
  }
  game.player = local;
  game.rivals = game.actors.filter((a) => a !== local && a !== game.cop);
  local.cockpit ??= cockpit(local.model);
  instruments = local.cockpit;
  instruments.resize(touch ? 0.5 : clamp(renderer.domElement.width / 1920, 1, 2));
}

function setup(modules, gl) {
  const [
    three,
    { EffectComposer },
    { RenderPass },
    bloom,
    { OutputPass },
    utils,
    { ShaderPass },
    { FXAAShader }
  ] = modules;

  initDevice(three, utils, gl);
  const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  displayLimit = Math.min(
    renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    maxWidth,
    Math.floor((maxHeight * 16) / 9)
  );
  // WebGL 2 does not guarantee renderable floating-point textures on a phone.
  composer = new EffectComposer(renderer, hdr ? undefined : new T.WebGLRenderTarget(1, 1));
  composer.addPass(new RenderPass(scene, camera));
  if (!touch && hdr) {
    // Attach after cloning: sampling a shared depth attachment would create a WebGL feedback loop.
    for (const target of [composer.readBuffer, composer.writeBuffer]) {
      target.depthTexture = new T.DepthTexture(target.width, target.height);
    }
    lens = lensPass(ShaderPass);
    composer.addPass(lens);
    composer.addPass(new bloom.UnrealBloomPass(new T.Vector2(1280, 720), 0.305, 0.32, 0.96));
  }
  composer.addPass(new OutputPass());
  fxaa = new ShaderPass(FXAAShader);
  composer.addPass(fxaa);
  Object.assign(geo, {
    plane: new T.PlaneGeometry(),
    box: new T.BoxGeometry(),
    ball: new T.SphereGeometry(1, touch ? 16 : 24, touch ? 10 : 16),
    low: new T.SphereGeometry(1, 10, 7),
    pipe: new T.CylinderGeometry(1, 1, 1, touch ? 10 : 16),
    ...wheelGeometries(),
    ...riderGeometries(),
    carTyre: new T.LatheGeometry(
      [
        [0.219, -0.1],
        [0.26, -0.129],
        [0.327, -0.137],
        [0.354, -0.11],
        [0.36, -0.091],
        [0.36, 0.091],
        [0.354, 0.11],
        [0.327, 0.137],
        [0.26, 0.129],
        [0.219, 0.1]
      ].map(([x, y]) => new T.Vector2(x, y)),
      48
    ),
    wheelLip: new T.TorusGeometry(0.226, 0.011, 6, 40),
    jet: new T.LatheGeometry(
      [
        [0.026, 0],
        [0.038, 0.08],
        [0.031, 0.3],
        [0.023, 0.46],
        [0.026, 0.51],
        [0.014, 0.76],
        [0, 1]
      ].map(([r, z]) => new T.Vector2(r, z)),
      12
    ).rotateX(PI / 2),
    cap: new T.CylinderGeometry(0.081, 0.081, 0.012, 36),
    halo: new T.TorusGeometry(0.108, 0.011, 6, 40),
    roundTail: new T.TorusGeometry(0.042, 0.009, 6, 28),
    bikeScreen: screenGeometry(),
    shard: new T.TetrahedronGeometry(1),
    link: new T.TorusGeometry(0.05, 0.011, 5, 10)
  });
  Object.assign(mat, {
    ...vehicleFinishes(),
    asphalt: surface('asphalt', [70, 73, 76]),
    rock: surface('rock', [107, 96, 89]),
    dirt: surface('dirt', [151, 113, 81]),
    grass: surface('grass', [89, 105, 64]),
    stripe: fadedPaint(),
    rail: standard(0xa89a99, 0.39, 0.4),
    soft: radialMap(),
    rotor: standard(0xc5c0b0, 0.32, 0.81),
    tyre: tyreMaterial(),
    amber: hot(0xff820b, 2),
    black: standard(0x13121c),
    gold: standard(0xffb54b, 0.29, 0.6),
    brake: standard(0xd72416, 0.27, 0.38),
    white: standard(0xf6eee2),
    visor: standard(0x183755, 0.12, 0.43),
    running: hot(0xff0302, 4.7),
    tail: hot(0xff2312, 8),
    blue: hot(0x1288ff, 9),
    light: hot(0xffedbd, 5),
    daylight: hot(0xc9e6ff, 4.4),
    fire: hot(0x29caff, 8),
    spark: hot(0xff9432, 9),
    debris: standard(0x483844, 0.43, 0.51)
  });
  const flame = geo.jet.attributes.uv;
  const tint = new T.BufferAttribute(new Float32Array(flame.count * 3), 3);
  for (let i = 0; i < flame.count; i++) {
    const t = flame.getY(i);
    tint.setXYZ(i, (1 - t) ** 5, (1 - t) ** 2, 1 - t ** 3);
  }
  geo.jet.setAttribute('color', tint);
  mat.fire.color.setRGB(7, 4, 9);
  mat.fire.vertexColors = true;
  mat.fire.transparent = true;
  mat.fire.depthWrite = false;
  mat.fire.blending = T.AdditiveBlending;
  for (const [kind, color, opacity] of [
    ['dust', 0xe8a165, 0.46],
    ['smoke', 0xcbbccc, 0.24]
  ]) {
    mat[kind] = new T.MeshBasicMaterial({
      map: mat.soft,
      color,
      transparent: true,
      opacity,
      depthWrite: false
    });
  }
  mat.rail.side = T.DoubleSide;
  mat.visor.side = T.DoubleSide;
  // Neutralize the aggregate so the Blender cliff, snow and arch pigments supply the colour.
  mat.strata = mat.rock.clone();
  mat.strata.color.setRGB(5.4, 6.8, 8);
  mat.strata.vertexColors = true;
  mat.shadow = new T.MeshBasicMaterial({
    map: mat.soft,
    color: 0x090713,
    transparent: true,
    opacity: 0.86,
    depthWrite: false
  });
  environment();
  headlamp = new T.SpotLight(0xd5edff, 0, 28, 0.315, 0.73);
  scene.add(headlamp, headlamp.target);
  wetRoad();
  track();
  function actor([name, color], id, fit) {
    const tag = document.createElement('span');
    tag.className = 'name';
    tag.hidden = true;
    tag.style.setProperty('--color', '#' + color.toString(16).padStart(6, '0'));
    $('names').append(tag);
    let rivalModel, playerModel;
    function makeModel(human) {
      const model = bike(color, fit, human);
      model.root.traverse(reflectable);
      roadProbe?.include(model.root);
      return model;
    }
    return {
      id,
      name,
      defaultName: name,
      fit,
      tag,
      modelFor(human) {
        if (this.model && !this.model.custom) return this.model;
        if (human) return (playerModel ??= makeModel(true));
        return (rivalModel ??= makeModel(false));
      },
      skill: rivalSkill(id)
    };
  }
  game.player = actor(['You', PLAYER_COLOR], 13, playerFit);
  game.rivals = roster.map((entry, i) => actor(entry, i, rivalFits[i]));
  game.cop = actor(['Police', 0xeaeafa], 14, patrolFit);
  game.actors = [game.player, ...game.rivals, game.cop];
  game.traffic = fleet.map((_, i) => vehicle(i));
  initParticles();
  scene.traverse(reflectable);
  followRider(0);
  // A change in light count recompiles every lit shader mid-pursuit while the server keeps racing.
  scene.add(game.cop.model.spill);
  if (!touch && hdr) roadProbe = createRoadProbe();
  resize();
  game.ready = true;
}

export { draw, setup, resize };
