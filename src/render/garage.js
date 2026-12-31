import { T, renderer, mat, geo, hdr } from './device.js';
import { group, mesh, ambient, standard, hot } from './geometry.js';
import { reflectionStudio } from './finishes.js';
import { canvasMap } from './textures.js';
import { PI, randomSource } from '../config.js';
import { held, touch } from '../state.js';
import { kit } from './assets.js';

function brushedDeck() {
  const rand = randomSource(994);
  const map = canvasMap(512, (c) => {
    c.fillStyle = '#434850';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7500; i++) {
      c.fillStyle = rand() < 0.4 ? '#05070b18' : '#e7ebfb0e';
      c.fillRect(rand() * 512, rand() * 512, 1 + rand() * 160, 1);
    }
  });
  map.repeat.set(3, 3);
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.003,
    roughness: 0.37,
    metalness: 0.51
  });
}

function workshop(room, stand, deck, warm, white) {
  const parts = kit('garage', ['MotorLab', 'Turntable']);
  if (parts) {
    const map = canvasMap(512, (c) => {
      c.scale(1, 4);
      c.fillStyle = '#111520';
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = '#ff5221';
      c.fill(new Path2D('M20 105 68 22H94L46 105ZM59 105 107 22H133L85 105Z'));
      c.fillStyle = '#fff6de';
      c.font = 'italic 1000 67px sans-serif';
      c.fillText('APEX', 141, 89, 178);
      c.font = 'bold 31px sans-serif';
      c.fillText('MOTOR LAB', 335, 84, 155);
    });
    map.flipY = false;
    const materials = {
      Machined: deck,
      Ice: white,
      SignalRed: warm,
      ShopMark: new T.MeshBasicMaterial({ map })
    };
    for (const [parent, source] of [
      [room, parts.MotorLab],
      [stand, parts.Turntable]
    ]) {
      const assembly = source.clone();
      assembly.traverse((part) => {
        if (!part.isMesh) return;
        part.material = materials[part.material.name] ?? part.material;
        part.receiveShadow = true;
      });
      parent.add(assembly);
    }
    return;
  }
  const trim = standard(0x565665, 0.29, 0.62);
  const platform = mesh(stand, new T.CylinderGeometry(1.5, 1.56, 0.15, 96), deck, 0, -0.075);
  platform.receiveShadow = true;
  for (const [r, material] of [
    [1.44, warm],
    [1.385, trim],
    [1.18, trim]
  ]) {
    mesh(stand, new T.RingGeometry(r, r + 0.013, 96), material, 0, 0.003).rotation.x = -PI / 2;
  }
  for (let i = 0; i < 48; i++) {
    const angle = (i * PI) / 24;
    const marker = mesh(
      stand,
      geo.box,
      i % 4 ? trim : white,
      Math.sin(angle) * 1.29,
      0.003,
      Math.cos(angle) * 1.29
    );
    marker.scale.set(0.014, 0.003, i % 4 ? 0.05 : 0.108);
    marker.rotation.y = angle;
  }

  const floor = mesh(room, geo.plane, mat.black, 0, -0.154);
  floor.rotation.x = -PI / 2;
  floor.scale.setScalar(20);
  floor.receiveShadow = true;
  for (let i = -9; i <= 5; i++) {
    mesh(room, geo.box, deck, i + 0.2, 2.1, -3.2).scale.set(0.98, 4.5, 0.17);
    mesh(room, geo.box, i % 3 ? trim : warm, i - 0.28, 2.1, -3.09).scale.set(0.024, 4.3, 0.05);
  }
  for (const y of [0.03, 2.32, 2.41]) {
    mesh(room, geo.box, y < 1 ? warm : white, 0, y, -3.077).scale.set(16, 0.032, 0.07);
  }
}

export function createGarage(model) {
  const room = new T.Scene();
  room.background = new T.Color(0x11131e);
  const camera = new T.PerspectiveCamera(38, 16 / 9, 0.04, 26);
  camera.position.set(0, 1.175, 3.91);
  camera.lookAt(0, 0.63, 0);
  camera.setViewOffset(16, 9, -3.55, 0, 16, 9);
  const stand = group(room);
  const bike = group(stand);
  // A garage entered under braking should still show the parked, unloaded machine.
  model.articulate(new T.Object3D());
  for (const part of [model.chassis, model.gear, ...model.wheels, model.tail, model.contacts]) {
    const copy = part.clone();
    copy.rotation.set(0, 0, 0);
    if (part === model.contacts) {
      copy.visible = true;
      for (const patch of copy.children) patch.position.x = 0;
    }
    if (part === model.tail) copy.material = mat.running;
    bike.add(copy);
  }
  ambient(bike, 1.7, 3.35);
  const warm = hot(0xff4819, 3);
  const white = hot(0xcbeaff, 2.4);
  workshop(room, stand, brushedDeck(), warm, white);
  const studio = new T.Scene();
  studio.background = new T.Color(0x555d6a);
  const disposeStudio = reflectionStudio(studio, false);
  for (const [x, y, z, light] of [
    [1, 3, 0, white],
    [3, 1, -2, warm],
    [-3, 1, 2, white]
  ]) {
    const strip = mesh(studio, geo.plane, light, x, y, z);
    strip.scale.set(4, 0.9, 1);
    strip.lookAt(0, 0, 0);
  }
  if (hdr) {
    const pmrem = new T.PMREMGenerator(renderer);
    room.environment = pmrem.fromScene(studio).texture;
    pmrem.dispose();
  }
  disposeStudio();
  room.environmentIntensity = 0.9;
  const key = new T.DirectionalLight(0xffebd5, 3.23);
  key.position.set(-3, 4, 3);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -2, right: 2, bottom: -2, top: 2, near: 0.1, far: 12 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.006;
  const rim = new T.DirectionalLight(model.custom ? 0x94caff : 0xff7e49, 3.24);
  rim.position.set(2, 2, -4);
  const fill = new T.PointLight(0xadcfff, 5.1, 5);
  fill.position.set(1.95, 1.71, 1.45);
  if (model.custom) {
    key.position.set(-2.4, 3.7, 2.9);
    fill.position.set(1.5, 1.35, 1.9);
  }
  room.add(key, rim, fill, new T.HemisphereLight(0xc7e4ff, 0x827480, 1.44));

  let angle = -2.22;
  let manual = false;
  return (dt) => {
    const { width, height } = renderer.domElement;
    if (touch && camera.aspect !== width / height)
      camera.setViewOffset(width, height, -width * 0.22, 0, width, height);
    const direction = +held('KeyD') - held('KeyA');
    if (direction) manual = true;
    angle += dt * (manual ? direction * 1.65 : -0.21);
    stand.rotation.y = angle;
    renderer.render(room, camera);
  };
}
