import { playerFit } from '../race/motion.js';
import { T, mat } from './device.js';
import { kit } from './assets.js';
import { graphic, hideFinish } from './finishes.js';
import { registration } from './bike-trim.js';
import { policeMark } from './patrol.js';

const segments = ['UpperArm', 'Forearm', 'Thigh', 'Shin'];
const variants = { sport: 'Sport', sprint: 'Sprint', street: 'Street', gt: 'Tourer', patrol: 'Patrol' };
const fairings = ['Sprint', 'Street', 'Tourer'];
const shared = [
  'Wheel',
  'ForgedSpokes',
  'WireSpokes',
  'Rotor',
  'Sprocket',
  'Sliders',
  'Fork',
  'Swingarm',
  'SwingRail',
  'Spring',
  'Engine',
  'Frame',
  'Trellis',
  'TwinExhaust',
  'Silencer',
  'ClipOn',
  'Mirrors',
  'StreetMirrors',
  'Plate',
  'PlateMount',
  'PatrolCases',
  'StrobeRed',
  'StrobeBlue',
  'RollingLOD',
  'LimbsLOD',
  'NumberPanel',
  'Glove',
  'Boot',
  'Joint',
  'ShoulderGuard',
  'KneeSlider',
  'Strap',
  'Club',
  'Link',
  'Cockpit',
  ...fairings.flatMap((name) => [name, name + 'Lamp']),
  ...[...fairings, 'Officer'].flatMap((name) => [name + 'Suit', name + 'Helmet']),
  ...Object.values(variants).map((name) => 'Far' + name)
];

// Keep the mechanical and IK contracts atomic: do not mix a half-loaded rig with fallback geometry.
let templates, distanceLamp;
export function bikeKit() {
  if (templates !== undefined) return templates;
  const bikes = kit('bikes', shared);
  const player = kit('player-bike', ['Chassis', 'BrakeLight', 'Windscreen']);
  const rider = kit('player-rider', ['Torso', 'BibNumber', 'Helmet', ...segments]);
  templates = null;
  if (!bikes || !player || !rider) return null;
  if (
    player.BrakeLight.parent !== player.Chassis ||
    player.Windscreen.parent !== player.Chassis ||
    rider.BibNumber.parent !== rider.Torso ||
    !player.BrakeLight.isMesh ||
    !bikes.Link.isMesh ||
    !fairings.every((name) => bikes[name + 'Lamp'].isMesh)
  ) {
    console.warn('Unexpected motorcycle rig hierarchy; using original geometry.');
    return null;
  }
  distanceLamp = new T.MeshBasicMaterial({ color: new T.Color(4.4, 4.4, 4.4), vertexColors: true });
  templates = { ...bikes, ...player, ...rider };
  return templates;
}

function raceNumber(id) {
  const map = graphic((ctx, n) => {
    ctx.fillStyle = '#fff4da';
    ctx.textAlign = 'center';
    ctx.font = 'italic 1000 276px sans-serif';
    ctx.fillText(String(id).padStart(2, '0'), n / 2, 226, n - 28);
  }, 256);
  return new T.MeshStandardMaterial({ map, alphaTest: 0.28, roughness: 0.54 });
}

const shadowCasters = new Set(['Paint', 'Suit', 'Leather', 'Carbon', 'Tyre', 'Dark']);

// Clone nodes, not vertex buffers. Each player needs an independent brake lens and paint.
export function playerParts(assets, spec, human) {
  const { street, police, kind } = spec;
  const model = variants[kind];
  const vxr = kind === 'sport';
  const body = police ? 'Tourer' : model;
  const rider = police ? 'Officer' : model;
  const suit = hideFinish(police ? 0x243957 : spec.color);
  suit.roughness = 0.74;
  suit.sheen = 0.38;
  const visor = human ? mat.shield.clone() : mat.shield;
  const lens = human ? mat.lens.clone() : mat.lens;
  if (human) {
    visor.color.setHex(0x30506b);
    visor.iridescence = 0.45;
    lens.emissive.setHex(0xff0a02);
    lens.emissiveIntensity = 0.1;
  }
  const finishes = {
    Paint: spec.paint,
    Suit: suit,
    Accent: police ? mat.visor : spec.id % 2 ? mat.white : mat.gunmetal,
    Leather: mat.leather,
    Carbon: mat.carbon,
    Lens: lens,
    Visor: visor,
    Windscreen: mat.tintedScreen,
    Headlight: mat.daylight,
    BrakeLight: mat.running,
    Mirror: mat.visor,
    Tyre: mat.tyre,
    Caliper: street ? mat.alloy : mat.brake,
    Rim: vxr ? mat.bronze : kind === 'gt' ? mat.alloy : mat.gunmetal,
    ForkMetal: street || police ? mat.alloy : mat.gold,
    SpringMetal: street ? mat.bronze : mat.gold,
    Titanium: kind === 'sprint' ? mat.carbon : street ? mat.steel : mat.titanium,
    Steel: mat.steel,
    DistancePaint: new T.MeshStandardMaterial({
      color: spec.color,
      vertexColors: true,
      metalness: 0.16,
      roughness: 0.45
    }),
    DistanceLamp: distanceLamp,
    Indicator: mat.amber,
    Badge: police ? policeMark() : null,
    Registration: registration(spec, vxr)
  };
  function copy(name, overrides) {
    const node = assets[name].clone();
    node.traverse((part) => {
      if (!part.isMesh) return;
      const slot = part.material.name;
      part.material = overrides?.[slot] ?? finishes[slot] ?? part.material;
      part.castShadow = shadowCasters.has(slot) && name !== 'Joint' && name !== 'Strap';
      part.receiveShadow = !part.material.transparent && !part.material.isMeshBasicMaterial;
      part.userData.detail = !part.castShadow && !part.material.isMeshBasicMaterial;
    });
    return node;
  }
  const chassis = copy(vxr ? 'Chassis' : body);
  const tail = vxr ? chassis.getObjectByName('BrakeLight').removeFromParent() : copy(body + 'Lamp');
  if (human) tail.material = mat.running.clone();
  // Scale about the lower fairing seam to preserve ground clearance on alternate multiplayer fits.
  const seam = 0.22;
  const seat = vxr ? playerFit.seat : police ? 0.843 : spec.seat;
  chassis.scale.y = tail.scale.y = (spec.seat - seam) / (seat - seam);
  chassis.position.y = tail.position.y = seam * (1 - chassis.scale.y);
  const torso = copy(vxr ? 'Torso' : rider + 'Suit');
  if (!police && spec.id !== playerFit.id) {
    if (vxr) torso.getObjectByName('BibNumber').removeFromParent();
    torso.add(copy('NumberPanel', { RaceNumber: raceNumber(spec.id) }));
  }
  const distant = copy('Far' + model);
  distant.add(copy('RollingLOD'));
  return {
    human,
    copy,
    chassis,
    tail,
    suit,
    lens,
    distant,
    windscreen: chassis.getObjectByName('Windscreen'),
    mirrors: copy(street ? 'StreetMirrors' : 'Mirrors'),
    mechanical: new T.Group(),
    torso,
    helmet: copy(vxr ? 'Helmet' : rider + 'Helmet'),
    limbs: () => segments.map((name) => copy(name)),
    link: assets.Link.geometry
  };
}
