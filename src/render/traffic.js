import { T, scene, geo, mat } from './device.js';
import { group, mesh, tube, bake, ambient, place, oval } from './geometry.js';
import { lacquer, plateMaterial, roadGlow } from './finishes.js';
import { carBody } from './cars.js';
import { freightBody, freightLivery } from './trucks.js';
import { kit } from './assets.js';
import { PI, cos, sin, abs, clamp, fleet } from '../config.js';
import { curvature, route } from '../tracks.js';

const bodyNames = { fastback: 'Fastback', gt: 'GT', utility: 'Utility', freight: 'Freight' };
const templates = [
  ...Object.values(bodyNames).flatMap((name) => [name, `${name}Far`]),
  'CarAxle',
  'FreightAxle'
];

function blenderParts(models, i) {
  const [style, color, plate] = fleet[i];
  const name = bodyNames[style];
  const truck = style === 'freight';
  const finishes = {
    Paint: lacquer(color),
    Plate: plateMaterial(plate),
    Glass: mat.glass,
    Grille: mat.grille,
    Tyre: mat.tyre,
    Headlight: mat.daylight,
    TailLight: mat.running,
    Marker: mat.amber
  };
  if (truck) finishes.Livery = freightLivery(i);
  function copy(source) {
    const node = source.clone();
    node.traverse((part) => {
      if (!part.isMesh) return;
      const finish = part.material.name;
      part.material = finishes[finish] ?? part.material;
      part.castShadow = ['Paint', 'Glass', 'Trim', 'Tyre'].includes(finish) || (truck && finish === 'Ivory');
      part.receiveShadow = !part.material.isMeshBasicMaterial;
      part.userData.detail = ['Alloy', 'Cavity', 'Grille', 'Plate', 'Lens'].includes(finish);
    });
    return node;
  }
  const body = copy(models[name]);
  const axle = copy(truck ? models.FreightAxle : models.CarAxle);
  // The distance mesh includes both static wheelsets, glazing and the lamp signatures.
  return { body, axles: [axle, axle.clone()], farWheels: copy(models[`${name}Far`]), trim: [body] };
}

// Both wheels on an axle roll together. Share the baked geometry across all vehicles of a class.
const axleCache = new Map();
function rollingAxle(style) {
  if (axleCache.has(style)) return axleCache.get(style).clone();
  const axle = new T.Group();
  const truck = style === 'freight';
  const track = truck ? 0.963 : 0.895;
  const lip = track + 0.122;
  const spokes = truck ? 10 : style === 'gt' ? 5 : 7;
  for (const k of [-1, 1]) {
    mesh(axle, geo.carTyre, mat.tyre, k * track).rotation.z = PI / 2;
    tube(axle, mat.gunmetal, [k * (track - 0.1), 0, 0], [k * (lip - 0.044), 0, 0], 0.242);
    mesh(axle, geo.wheelLip, mat.chrome, k * (lip - 0.01)).rotation.y = PI / 2;
    if (truck) {
      tube(axle, mat.steel, [k * (lip - 0.03), 0, 0], [k * (lip - 0.01), 0, 0], 0.209);
      tube(axle, mat.gunmetal, [k * (lip - 0.01), 0, 0], [k * lip, 0, 0], 0.102);
    } else {
      mesh(axle, geo.disc, mat.rotor, k * (lip - 0.04), 0, 0).rotation.y = (k * PI) / 2;
    }
    for (let i = 0; i < spokes; i++) {
      const a = (2 * PI * i) / spokes;
      const hub = [k * (lip - 0.008), 0.056 * sin(a), 0.056 * cos(a)];
      if (truck) {
        oval(axle, mat.gunmetal, k * lip, 0.168 * sin(a), 0.168 * cos(a), 0.014, 0.029, 0.029, 0, geo.low);
      } else {
        for (const t of [-0.13, 0.13]) {
          const tip = [k * lip, 0.229 * sin(a + t), 0.229 * cos(a + t)];
          tube(axle, mat.gunmetal, hub, tip, style === 'gt' ? 0.022 : 0.017);
          tube(
            axle,
            mat.chrome,
            [k * (lip + 0.013), hub[1], hub[2]],
            [k * (lip + 0.016), tip[1], tip[2]],
            0.007
          );
        }
      }
      oval(axle, mat.chrome, k * (lip + 0.01), 0.048 * sin(a), 0.048 * cos(a), 0.01, 0.01, 0.01, 0, geo.low);
    }
    tube(axle, mat.gunmetal, [k * (lip - 0.023), 0, 0], [k * (lip + 0.01), 0, 0], 0.075);
    tube(axle, mat.chrome, [k * (lip + 0.01), 0, 0], [k * (lip + 0.017), 0, 0], 0.033);
  }
  bake(axle);
  axleCache.set(style, axle);
  return axle.clone();
}

function classicParts(i, wheelbase, track) {
  const [style, color, plate] = fleet[i];
  const body = new T.Group();
  const truck = style === 'freight';
  const paint = lacquer(color);
  const farWheels = new T.Group();
  function part(material, x, y, z, w, h, d) {
    const m = mesh(body, geo.box, material, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  const axles = [rollingAxle(style), rollingAxle(style)];
  for (const z of [-wheelbase, wheelbase]) {
    for (const k of [-1, 1]) {
      const x = k * track;
      tube(body, mat.rubber, [0, 0.389, z], [x, 0.389, z], 0.357);
      if (!truck)
        oval(
          body,
          style === 'gt' ? mat.brake : mat.gold,
          k * 0.995,
          0.389,
          z - 0.141,
          0.014,
          0.087,
          0.041,
          0.23,
          geo.low
        );
      tube(farWheels, mat.rubber, [x - 0.121, 0.36, z], [x + 0.121, 0.36, z], 0.36);
    }
  }
  if (truck) freightBody(body, part, paint, i);
  else carBody(body, part, paint, style, wheelbase);
  const y = truck ? 0.56 : 0.565;
  const z = truck ? 2.798 : 2.148;
  part(mat.rubber, 0, y, z - 0.018, 0.536, 0.18, 0.036);
  const tag = mesh(body, geo.plane, plateMaterial(plate), 0, y, z + 0.002);
  tag.scale.set(0.49, 0.146, 1);
  bake(body);
  bake(farWheels);
  // Small trim and spinning spokes are subpixel beyond the approach; keep the silhouette and light signatures.
  const trim = body.children.filter((m) =>
    [mat.chrome, mat.alloy, mat.brake, mat.gold, tag.material].includes(m.material)
  );
  for (const m of [...trim, ...axles.flatMap((axle) => axle.children)]) {
    m.castShadow = m.material === mat.tyre;
    m.userData.detail = m.material !== mat.tyre;
  }
  return { body, axles, farWheels, trim };
}

export function vehicle(i) {
  const truck = fleet[i][0] === 'freight';
  const wheelbase = truck ? 1.81 : 1.31;
  const track = truck ? 0.963 : 0.895;
  const models = kit('traffic', templates);
  const parts = models ? blenderParts(models, i) : classicParts(i, wheelbase, track);
  const root = group(scene);
  root.add(parts.body, parts.farWheels, ...parts.axles);
  const contacts = group(root);
  for (const [index, axle] of parts.axles.entries()) {
    axle.position.set(0, 0.36, index ? wheelbase : -wheelbase);
    for (const x of [-track, track]) {
      const contact = mesh(contacts, geo.plane, mat.shadow, x, 0.02, axle.position.z);
      contact.rotation.x = -PI / 2;
      contact.scale.set(0.72, 1.2, 1);
    }
  }
  ambient(root, 3.5, truck ? 7.3 : 5.84);
  const beams = [];
  for (const k of [-1, 1]) {
    const beam = roadGlow(root, 0xffdeb0, truck ? -4.87 : -4.25, 2.15, 5.6, 0.16);
    beam.position.x = k * 0.87;
    beams.push(beam);
    const lamp = roadGlow(root, 0xf51609, truck ? 3.04 : 2.33, 1.22, 1.95, 0.18);
    lamp.position.x = k * 0.74;
    beams.push(lamp);
  }
  root.visible = false;
  return {
    root,
    ...parts,
    beams,
    contacts,
    truck,
    wheelbase,
    track,
    s: -1000,
    x: 0,
    speed: 0
  };
}

export function positionVehicle(car, gap, dt, helmetView) {
  const { root, body, axles, beams, s, speed, x } = car;
  root.visible = gap > (helmetView ? -32 : -6) && gap < 365;
  if (!root.visible) return;
  place(root, s, x);
  if (speed < 0) root.rotateY(PI);
  const direction = Math.sign(speed);
  body.rotation.z = clamp(-curvature(s) * direction * 2.1, -0.033, 0.033);
  body.position.y = 0.007 * sin(s * 1.4);
  const detailed = abs(gap) < 48;
  car.farWheels.visible = !detailed;
  car.contacts.visible = detailed;
  for (const m of car.trim) m.visible = detailed;
  for (const axle of axles) {
    axle.visible = detailed;
    axle.rotation.x -= (abs(speed) * dt) / (3.6 * 0.36);
  }
  const spill = clamp((65 - abs(gap)) / 12, 0, 1) * (route.biome === 'city' ? 1.65 : 1);
  for (let i = 0; i < beams.length; i++) {
    const light = beams[i];
    light.visible = spill > 0;
    light.material.opacity = (i % 2 ? 0.18 : 0.16) * spill;
  }
}
