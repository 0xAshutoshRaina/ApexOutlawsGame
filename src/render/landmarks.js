import { T, geo, mat } from './device.js';
import { batch, kit } from './assets.js';
import { PI, sin, cos } from '../config.js';
import { heading, route } from '../tracks.js';
import { bake, group, hot, mesh, oval, piping, roadPoint, standard, tube } from './geometry.js';

const offsets = {
  lighthouse: -26,
  turbines: -34,
  waterTower: -21,
  lookout: 19,
  gondolas: 0,
  wheel: -34,
  crane: -33
};
export function reserveView(landmark, side, local) {
  return landmark && local > 18 && local < 148 && side * offsets[landmark] >= 0;
}

function box(root, material, x, y, z, w, h, depth) {
  const m = mesh(root, geo.box, material, x, y, z);
  m.scale.set(w, h, depth);
  return m;
}
function drum(root, material, x, y, z, r, height, top = r) {
  return mesh(root, new T.CylinderGeometry(top, r, height, 32), material, x, y, z);
}
function ring(root, material, radius, y, thickness) {
  const hoop = new T.TorusGeometry(radius, thickness, 6, 48);
  mesh(root, hoop, material, 0, y).rotation.x = PI / 2;
}

function trestle(root, material, height, width, levels) {
  for (let j = 0; j < 4; j++) {
    const corner = (t, i = j) => {
      const span = width * (1.22 - 0.32 * t);
      return [span * (i % 4 < 2 ? 1 : -1), height * t, span * (i % 4 === 1 || i % 4 === 2 ? 1 : -1)];
    };
    const [x, , z] = corner(0);
    box(root, mat.rail, x, -0.92, z, 0.91, 3.2, 0.91);
    tube(root, material, corner(0), corner(1), 0.21);
    for (let row = 0; row < levels; row++) {
      const a = row / levels,
        b = (row + 1) / levels;
      tube(root, material, corner(a), corner(b, j + 1), 0.072);
      tube(root, material, corner(a, j + 1), corner(b), 0.072);
      tube(root, material, corner(b), corner(b, j + 1), 0.14);
    }
  }
}

function cableY(x) {
  return 11.8 + 0.009 * x * x;
}

function classicLandmarks() {
  const ivory = standard(0xf5edda, 0.53),
    red = standard(0xcd3827, 0.36, 0.32);
  const iron = standard(0x303c49, 0.41, 0.58),
    teal = standard(0x306a69, 0.43, 0.48);
  const wood = standard(0x855537),
    ochre = standard(0xe69731, 0.49, 0.34);
  const gold = hot(0xffbd65, 3.4),
    pink = hot(0xff297e, 4.2),
    cyan = hot(0x45dcff, 4.1);
  const beacon = hot(0xff3121, 5),
    glass = standard(0x1f4051, 0.19, 0.35);

  function lighthouse(body, root) {
    drum(body, mat.rock, 0, -10.7, 0, 11.6, 22, 6.4);
    drum(body, iron, 0, 0.51, 0, 4.4, 0.94);
    for (let i = 0; i < 5; i++) {
      const r = 3.23 - 0.28 * i;
      drum(body, i % 2 ? red : ivory, 0, 2.64 + 3.31 * i, 0, r, 3.32, r - 0.28);
      const window = box(body, glass, 0, 2.42 + 3.31 * i, r - 0.096, 0.59, 1.13, 0.19);
      window.rotation.x = -0.084;
    }
    drum(body, iron, 0, 17.86, 0, 1.89, 0.78, 3.05);
    drum(body, red, 0, 18.56, 0, 1.86, 0.68);
    drum(body, gold, 0, 20.01, 0, 1.51, 2.28);
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      drum(body, iron, 2.86 * cos(a), 18.85, 2.86 * sin(a), 0.055, 1.25);
      if (i % 2 === 0) drum(body, iron, 1.57 * cos(a), 19.98, 1.57 * sin(a), 0.092, 2.42);
    }
    for (const y of [18.91, 19.46]) ring(body, iron, 2.86, y, 0.052);
    drum(body, iron, 0, 21.21, 0, 1.99, 0.21);
    drum(body, red, 0, 21.97, 0, 1.98, 1.36, 0.42);
    drum(body, iron, 0, 23.34, 0, 0.071, 1.7);
    const lens = group(root);
    lens.position.y = 20;
    lens.userData.sweep = true;
    for (const k of [-1, 1]) oval(lens, mat.light, 0, 0, k * 1.57, 0.54, 0.71, 0.3);
    bake(lens);
    box(body, ivory, -4.1, 1.46, 1.1, 3.18, 2.79, 4.2);
    for (const k of [-1, 1])
      box(body, red, -4.1 + k * 0.9, 3.3, 1.1, 2.25, 0.23, 4.62).rotation.z = -k * 0.44;
  }

  function turbines(body, root) {
    for (let i = 0; i < 3; i++) {
      const x = i === 1 ? -28 : -i * 5,
        z = -29 * i;
      const h = 21 + i * 3;
      drum(body, iron, x, -10, z, 2.48, 23);
      drum(body, ivory, x, h / 2, z, 1.14, h, 0.46);
      box(body, ivory, x, h, z, 1.81, 1.73, 4.42);
      oval(body, beacon, x, h + 0.97, z - 1.58, 0.14, 0.14, 0.14, 0, geo.low);
      const blades = group(root);
      blades.position.set(x, h, z + 2.31);
      blades.userData.rotor = 0.82 - i * 0.08;
      blades.userData.phase = i * 1.8;
      oval(blades, ivory, 0, 0, 0, 1.15, 1.15, 1.44);
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * PI) / 3;
        const segment = (material, lo, hi, base, tip) => {
          const r = (lo + hi) / 2;
          const blade = drum(blades, material, -sin(a) * r, cos(a) * r, 0, base, hi - lo, tip);
          blade.rotation.z = a;
          blade.scale.z = 0.43;
        };
        segment(ivory, 0.85, 3.9, 0.22, 0.64);
        segment(ivory, 3.9, 10.6, 0.64, 0.19);
        segment(red, 10.6, 11.8, 0.19, 0.12);
      }
      bake(blades);
    }
  }

  function lookout(body) {
    trestle(body, wood, 13.4, 2.45, 3);
    box(body, wood, 0, 13.55, 0, 7.8, 0.4, 7.8);
    box(body, teal, 0, 14.22, 0, 5.61, 1.11, 5.61);
    box(body, gold, 0, 15.69, 0, 5.52, 1.89, 5.52);
    for (const k of [-1, 1]) {
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.924;
        box(body, wood, x, 15.72, k * 2.78, 0.14, 1.98, 0.16);
        box(body, wood, k * 2.78, 15.72, x, 0.16, 1.98, 0.14);
        box(body, iron, j * 1.22, 14.34, k * 3.66, 0.083, 1.2, 0.083);
        box(body, iron, k * 3.66, 14.34, j * 1.22, 0.083, 1.2, 0.083);
      }
      box(body, iron, 0, 14.91, k * 3.66, 7.4, 0.088, 0.088);
      box(body, iron, k * 3.66, 14.91, 0, 0.088, 0.088, 7.4);
    }
    mesh(body, new T.ConeGeometry(5.75, 2.46, 4), teal, 0, 17.78).rotation.y = PI / 4;
    drum(body, iron, 0, 20.36, 0, 0.084, 3.66);
    oval(body, beacon, 0, 22.21, 0, 0.16, 0.21, 0.16);
    for (let f = 0; f < 3; f++) {
      const side = f % 2 ? -1 : 1;
      const rise = 13.4 / 3;
      for (let i = 0; i < 15; i++)
        box(body, wood, side * (i * 0.31 - 2.23), (f + i / 15) * rise + 0.13, 3.18, 0.38, 0.14, 1.05);
      tube(body, iron, [-side * 2.35, f * rise + 1, 3.7], [side * 2.35, (f + 1) * rise + 1, 3.7], 0.065);
    }
  }

  function waterTower(body) {
    trestle(body, iron, 10.8, 2.9, 3);
    drum(body, iron, 0, 10.18, 0, 0.62, 2.3, 3.72);
    drum(body, red, 0, 14.26, 0, 3.72, 6);
    drum(body, ivory, 0, 14.66, 0, 3.75, 2.45);
    for (const h of [11.32, 12.85, 16.3, 17.28]) ring(body, iron, 3.76, h, 0.107);
    drum(body, iron, 0, 18.14, 0, 4.16, 1.85, 0.54);
    drum(body, red, 0, 19.31, 0, 0.54, 0.6);
    for (const x of [-0.4, 0.4]) drum(body, iron, x, 8.72, 3.86, 0.075, 17.6);
    for (let j = 0; j < 34; j++) box(body, iron, 0, j * 0.51, 3.86, 0.87, 0.063, 0.087);
  }

  function gondolas(body, root) {
    for (const k of [-1, 1]) {
      const x = k * 23;
      drum(body, iron, x, 4.21, 0, 1.05, 25.1, 0.45);
      box(body, red, x, 16.68, 0, 1.82, 0.52, 6.6);
      const cable = [];
      for (let i = -25; i <= 25; i += 5) cable.push([i, cableY(i), k * 2.7]);
      piping(body, iron, cable, 0.053);
      const cabin = group(root);
      cabin.userData.cable = k;
      tube(cabin, iron, [0, 0, 0], [0, -1.2, 0], 0.11);
      box(cabin, red, 0, -2.37, 0, 3.2, 2.43, 2.34);
      box(cabin, glass, 0, -2.18, 0, 3.26, 1.32, 2.39);
      box(cabin, ivory, 0, -1.24, 0, 3.52, 0.18, 2.52);
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) box(cabin, iron, 1.47 * i, -2.18, 1.2 * side, 0.091, 1.4, 0.081);
        box(cabin, gold, side * 1.29, -3.16, 1.175, 0.18, 0.093, 0.081);
      }
      bake(cabin);
    }
  }

  function pier(body) {
    box(body, iron, 0, 0, 0, 31, 1.4, 17);
    for (const z of [-6, 6]) for (let x = -13; x < 14; x += 6.5) drum(body, iron, x, -11, z, 0.9, 22);
    for (let x = -14; x <= 14; x += 2) box(body, gold, x, 0.48, 8.51, 0.44, 0.21, 0.09);
  }

  function wheel(body, root) {
    pier(body);
    const rotor = group(root);
    rotor.position.y = 16.7;
    rotor.userData.rotor = 0.113;
    for (const k of [-1, 1]) {
      for (const x of [-6, 6]) {
        tube(body, teal, [x, 0, 4.5 * k], [0, 16.7, k * 2], 0.42);
        tube(body, cyan, [x, 0, 4.96 * k], [0, 16.7, k * 2.46], 0.11);
      }
      for (const [r, material] of [
        [12.4, pink],
        [11.6, cyan],
        [2.18, pink]
      ]) {
        mesh(rotor, new T.TorusGeometry(r, 0.126, 6, 84), material, 0, 0, k * 1.5);
      }
    }
    tube(body, iron, [0, 16.7, -2.45], [0, 16.7, 2.45], 1.51);
    oval(body, cyan, 0, 16.7, 2.49, 1.27, 1.27, 0.28);
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12,
        x = cos(a),
        y = sin(a);
      tube(rotor, i % 3 ? teal : cyan, [0, 0, 1.15], [x * 12.41, y * 12.41, 1.42], 0.071);
      tube(rotor, iron, [x * 12.41, y * 12.41, -1.5], [x * 12.41, y * 12.41, 1.5], 0.164);
      oval(rotor, i % 2 ? pink : gold, 13 * x, 13 * y, 0, 0.91, 0.91, 1.14, 0, geo.low);
      oval(rotor, glass, 13 * x, 13 * y, 0.63, 0.81, 0.81, 0.86, 0, geo.low);
    }
    bake(rotor);
  }

  function crane(body) {
    pier(body);
    for (const z of [-2, 2]) {
      for (const x of [-6, 6]) tube(body, ochre, [x, 0, z], [0, 15, z], 0.55);
      tube(body, ochre, [0, 12, z], [0, 30, z], 0.48);
      tube(body, ochre, [-21, 17, z], [11, 17, z], 0.48);
      tube(body, ochre, [-21, 15, z], [11, 15, z], 0.32);
      for (let i = 0; i < 16; i++)
        tube(body, red, [-21 + i * 2, 15 + (i % 2) * 2, z], [-19 + i * 2, 17 - (i % 2) * 2, z], 0.15);
      for (const x of [-21, -11, 11]) tube(body, iron, [0, 29, z], [x, 17, z], 0.105);
      for (const x of [5, 9]) tube(body, iron, [x, 15, z], [x, 10, z], 0.073);
    }
    box(body, red, 7, 8, 0, 6, 4, 4.1);
    for (let j = 0; j < 9; j++) box(body, ochre, 4.2 + j * 0.69, 8, 2.05, 0.09, 3.91, 0.09);
    box(body, gold, -1.7, 18.47, 0, 3.8, 2.18, 4.6);
    box(body, red, 0, 29.88, 0, 1.51, 0.95, 5.4);
    oval(body, beacon, 0, 30.63, 0, 0.34, 0.34, 0.34);
    for (let i = 0; i < 3; i++) box(body, [teal, red, ochre][i], -10.7, 1.92 + i * 2.51, i, 7.83, 2.41, 3.9);
  }

  const models = { lighthouse, turbines, lookout, waterTower, gondolas, wheel, crane };
  const cache = new Map();
  return (name) => {
    if (!cache.has(name)) {
      const root = new T.Group();
      const body = group(root);
      models[name](body, root);
      bake(body);
      root.traverse((part) => {
        if (part.material?.isMeshBasicMaterial) part.castShadow = false;
      });
      cache.set(name, root);
    }
    return cache.get(name).clone();
  };
}

function wheelPods(rim, source) {
  const radius = 12.72;
  const pods = new T.InstancedMesh(source.geometry, source.material, 16);
  pods.name = source.name;
  pods.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // A first-frame bound would rotate off centre with the rim.
  pods.boundingSphere = new T.Sphere(new T.Vector3(), radius + 3);
  rim.add(pods);
  const pins = Array.from({ length: pods.count }, (_, i) => {
    const a = (2 * PI * i) / pods.count;
    return new T.Vector3(radius * cos(a), radius * sin(a), 0);
  });
  // Each pin moves with the rim, but gravity keeps the cabins level.
  const matrix = new T.Matrix4();
  function level(angle) {
    matrix.makeRotationZ(-angle);
    pins.forEach((pin, i) => pods.setMatrixAt(i, matrix.setPosition(pin)));
    pods.instanceMatrix.needsUpdate = true;
  }
  level(0);
  return level;
}

function landmarkKit(parts, name) {
  const root = new T.Group();
  function add(source, x = 0, y = 0, z = 0) {
    const part = source.clone();
    part.position.set(x, y, z);
    root.add(part);
    return part;
  }
  if (name === 'lighthouse') {
    add(parts.Lighthouse);
    add(parts.Beacon, 0, 20).userData.sweep = true;
  } else if (name === 'turbines') {
    const towers = [];
    for (let i = 0; i < 3; i++) {
      const x = i === 1 ? -28 : -i * 5;
      const y = 21 + i * 3;
      const z = -29 * i;
      towers.push(new T.Matrix4().makeScale(1, y / 21, 1).setPosition(x, 0, z));
      const blades = add(parts.WindRotor, x, y, z + 2.42);
      blades.userData.rotor = 0.82 - i * 0.08;
      blades.userData.phase = i * 1.8;
    }
    batch(parts.WindTower, towers, root);
  } else if (name === 'lookout') {
    add(parts.Lookout);
    add(route.biome === 'alpine' ? parts.SnowRoof : parts.FireRoof);
  } else if (name === 'waterTower') {
    add(parts.TankFrame);
    add(route.biome === 'forest' ? parts.CedarTank : parts.CanyonTank);
  } else if (name === 'gondolas') {
    add(parts.CableLift);
    for (const side of [-1, 1]) add(parts.CableCar).userData.cable = side;
  } else if (name === 'wheel') {
    add(parts.Quay);
    add(parts.WheelFrame);
    const rim = add(parts.WheelRim, 0, 16.7);
    rim.userData.rotor = 0.113;
    rim.userData.levelPods = wheelPods(rim, parts.WheelPod);
  } else if (name === 'crane') {
    add(parts.Quay);
    add(parts.Crane);
  } else {
    throw Error(`Unknown landmark: ${name}`);
  }
  root.traverse((part) => {
    if (part.isMesh) part.castShadow = part.receiveShadow = part.material.emissive.getHex() === 0;
  });
  return root;
}

export function createLandmarks() {
  const parts = kit('structures', [
    'Lighthouse',
    'Beacon',
    'WindTower',
    'WindRotor',
    'Lookout',
    'FireRoof',
    'SnowRoof',
    'TankFrame',
    'CedarTank',
    'CanyonTank',
    'CableLift',
    'CableCar',
    'Quay',
    'WheelFrame',
    'WheelRim',
    'WheelPod',
    'Crane'
  ]);
  const build = parts ? (name) => landmarkKit(parts, name) : classicLandmarks();
  return (chunk, begin, name) => {
    const model = build(name);
    const s = begin + 109;
    model.position.copy(roadPoint(s, offsets[name]));
    model.rotation.y = heading(s) + (name === 'gondolas' ? 0 : -Math.sign(offsets[name]) * 0.22);
    chunk.add(model);
    const moving = model.children.filter((p) => p.userData.rotor || p.userData.sweep || p.userData.cable);
    if (moving.length)
      chunk.userData.animate = (time) => {
        for (const part of moving) {
          const { rotor, phase = 0, sweep, cable } = part.userData;
          if (rotor) {
            part.rotation.z = phase + time * rotor;
            part.userData.levelPods?.(part.rotation.z);
          }
          if (sweep) part.rotation.y = time * 1.8;
          if (cable) {
            const x = 21 * sin(time * 0.23 + begin) * cable;
            part.position.set(x, cableY(x), 2.7 * cable);
          }
        }
      };
  };
}
