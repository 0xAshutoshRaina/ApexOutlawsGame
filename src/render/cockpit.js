import { T, V, scene, renderer, mat, geo, hdr } from './device.js';
import { group, mesh, tube, piping, bake, roadPoint } from './geometry.js';
import { canvasMap } from './textures.js';
import { clamp } from '../config.js';
import { bikeKit } from './player-assets.js';

// The gauges, windscreen and mirrors move with the fork, not with the screen.
function panel(parent, material, x, y, z, w, h, tilt) {
  const m = mesh(parent, geo.plane, material, x, y, z);
  m.rotation.x = tilt;
  m.scale.set(w, h, 1);
  return m;
}

function instrumentCluster(parent, housing, custom, silver) {
  const screen = canvasMap(512, (c) => c.scale(1, 2.5));
  screen.wrapS = screen.wrapT = T.ClampToEdgeWrapping;
  const c = screen.image.getContext('2d');
  const display = new T.MeshBasicMaterial({ map: screen });
  if (custom) {
    parent.add(custom.copy('Cockpit', { Display: display, RearView: silver, CockpitGlass: screenFinish() }));
  } else {
    panel(housing, mat.black, 0, 1.168, -0.495, 0.373, 0.164, -0.45);
    panel(housing, mat.rotor, 0, 1.17, -0.49, 0.35, 0.146, -0.45);
    panel(parent, display, 0, 1.173, -0.485, 0.34, 0.137, -0.45);
  }
  let lastSpeed, lastBoost;
  return (player) => {
    const speed = Math.round(player.speed);
    if (speed === lastSpeed && player.nitro === lastBoost) return;
    lastSpeed = speed;
    lastBoost = player.nitro;
    const gear = clamp(1 + Math.floor(speed / 42), 1, 6);
    const revs = clamp((speed - (gear - 1) * 42) / 60 + (gear === 1 ? 0.16 : 0.31), 0, 1);
    c.fillStyle = '#09121d';
    c.fillRect(0, 0, 512, 205);
    for (let i = 0; i < 30; i++) {
      c.fillStyle = i >= 30 * revs ? '#263846' : i > 23 ? '#ff432a' : '#8cfdff';
      c.fillRect(18 + i * 16, 18, 12, i % 5 ? 23 : 31);
    }
    c.fillStyle = '#ff5d21';
    c.fillRect(18, 65, 102, 122);
    c.fillStyle = '#100e13';
    c.font = 'italic 900 87px sans-serif';
    c.fillText(gear, 37, 155);
    c.fillStyle = '#efffff';
    c.font = 'italic 900 138px sans-serif';
    c.textAlign = 'right';
    c.fillText(speed, 386, 171);
    c.font = '900 28px sans-serif';
    c.fillText('KM/H', 492, 168);
    c.fillStyle = player.nitro ? '#64edff' : '#8498ae';
    c.fillText(player.nitro ? 'N2O' : 'APEX', 492, 97);
    c.textAlign = 'left';
    screen.needsUpdate = true;
  };
}

export function screenGeometry() {
  if (bikeKit()) return null;
  const glass = new T.PlaneGeometry(1, 1, 24, 5);
  const points = glass.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const u = 2 * points.getX(i),
      v = points.getY(i) + 0.5;
    const x = u * (0.27 + v * 0.055);
    const y = 1.04 + v * (0.313 - 0.193 * u ** 2);
    const z = -0.94 + v * 0.21 + 0.14 * u ** 2;
    points.setXYZ(i, x, y, z);
  }
  glass.computeVertexNormals();
  return glass;
}

function screenFinish() {
  return new T.MeshPhysicalMaterial({
    color: 0x43647b,
    roughness: 0.19,
    clearcoat: 1,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: T.DoubleSide
  });
}

function windscreen(parent, housing) {
  const glass = geo.bikeScreen;
  const points = glass.attributes.position;
  const rim = [];
  for (let i = 0; i <= glass.parameters.widthSegments; i++) {
    rim.push([points.getX(i), points.getY(i), points.getZ(i)]);
  }
  mesh(parent, glass, screenFinish());
  piping(housing, mat.black, rim, 0.005);
}

function mirrorPane(parent, housing, side, material) {
  const x = side * 0.49;
  const shape = new T.Shape();
  shape.moveTo(-0.49, -0.15);
  shape.quadraticCurveTo(-0.49, -0.48, -0.27, -0.48);
  shape.lineTo(0.27, -0.43);
  shape.quadraticCurveTo(0.49, -0.4, 0.49, -0.03);
  shape.lineTo(0.49, 0.26);
  shape.quadraticCurveTo(0.49, 0.48, 0.29, 0.48);
  shape.lineTo(-0.29, 0.44);
  shape.quadraticCurveTo(-0.49, 0.42, -0.49, 0.15);
  shape.closePath();
  const pane = new T.ShapeGeometry(shape);
  const uv = pane.attributes.uv;
  // Share one rear-facing render. Each mirror sees its own side and overlaps the center lane.
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 0.5 - side * 0.205 - uv.getX(i) * 0.56, 0.5 + uv.getY(i));
  }
  for (const [root, finish, size, depth] of [
    [housing, mat.black, 1.14, -0.557],
    [parent, material, 1, -0.541]
  ]) {
    const m = mesh(root, pane, finish, x, 1.222, depth);
    m.scale.set(0.254 * size, 0.126 * size, 1);
    m.rotation.set(-0.31, -side * 0.36, side * 0.12);
  }
  tube(housing, mat.black, [side * 0.28, 1.033, -0.47], [side * 0.437, 1.173, -0.579], 0.016);
}

function classicHousing(rig, housing, silver) {
  windscreen(rig, housing);
  for (const k of [-1, 1]) {
    mirrorPane(rig, housing, k, silver);
    const fork = k * 0.155;
    tube(housing, mat.black, [fork, 0.97, -0.39], [fork, 1.108, -0.39], 0.069);
    tube(housing, mat.gold, [fork, 1.107, -0.39], [fork, 1.12, -0.39], 0.057);
    tube(housing, mat.rotor, [fork, 1.119, -0.39], [fork, 1.137, -0.39], 0.026);
    tube(housing, mat.black, [fork, 1.074, -0.385], [k * 0.34, 1.027, -0.393], 0.041);
    tube(housing, mat.steel, [k * 0.29, 1.074, -0.39], [k * 0.48, 1.05, -0.52], 0.012);
    piping(
      housing,
      mat.black,
      [
        [k * 0.3, 1.034, -0.405],
        [k * 0.23, 1.16, -0.49],
        [k * 0.14, 1.135, -0.63]
      ],
      0.01
    );
  }
  bake(housing);
}

export function cockpit(model) {
  const rig = group(model.sprung);
  const housing = model.custom ? null : group(rig);
  const mirrors = new T.WebGLRenderTarget(512, 144, { type: hdr ? T.HalfFloatType : T.UnsignedByteType });
  const rear = new T.PerspectiveCamera(53, 512 / 144, 0.15, 900);
  const silver = new T.MeshBasicMaterial({ map: mirrors.texture, color: 0xd3e1ed, fog: false });
  const updateDisplay = instrumentCluster(rig, housing, model.custom, silver);
  if (housing) classicHousing(rig, housing, silver);
  rig.visible = false;
  const hidden = [
    model.body,
    ...model.chassis.children.filter((m) => [mat.visor, mat.mirror, mat.tintedScreen].includes(m.material))
  ];
  if (model.custom) hidden.push(model.custom.windscreen, model.custom.mirrors);
  for (const { bones, armor, elbow, shoulder, band } of model.limbs)
    hidden.push(bones[0], armor, elbow, shoulder, band);

  function show(visible) {
    for (const part of hidden) part.visible = !visible;
    rig.visible = visible;
  }
  function render(player) {
    updateDisplay(player);
    rear.position.copy(model.root.localToWorld(new V(0, 1.35, 0.87)));
    rear.lookAt(roadPoint(player.s - 11, player.x, 0.7));
    model.root.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mirrors);
    renderer.render(scene, rear);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    model.root.visible = true;
    show(true);
  }
  function resize(detail) {
    mirrors.setSize(Math.round(512 * detail), Math.round(144 * detail));
  }
  return { render, show, resize };
}
