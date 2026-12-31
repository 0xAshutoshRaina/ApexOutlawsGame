import { T, mat, geo, scene } from './device.js';
import { PI } from '../config.js';
import { shell, tube, oval, bake, mesh, group, ambient } from './geometry.js';
import { lacquer, roadGlow } from './finishes.js';
import { runningGear } from './bike-wheels.js';
import { FRONT, REAR, RADIUS, playerFit } from '../race/motion.js';
import { mechanicals } from './bike-mechanics.js';
import { bodywork } from './bike-trim.js';
import { patrolKit } from './patrol.js';
import { riderRig } from './rider.js';
import { bikeKit, playerParts } from './player-assets.js';

// Bake obstruction from the wheels, engine and seat into the fixed parts only.
// Shared finishes are also used by the cars and cockpit, which have no vertex colours.
const shaded = new WeakMap();
function finishFrame(frame, spec) {
  bake(frame);
  const occluders = [
    [RADIUS, FRONT, 0.26],
    [RADIUS, REAR, 0.282],
    [0.5, -0.135, 0.314],
    [0.895, -0.261, 0.224],
    [spec.seat, 0.228, 0.19]
  ];
  for (const part of frame.children) {
    const finish = part.material;
    part.castShadow = finish === spec.paint || finish === mat.gunmetal || finish === mat.carbon;
    part.userData.detail =
      !part.castShadow &&
      !finish.isMeshBasicMaterial &&
      !finish.map &&
      ![mat.black, mat.tintedScreen, mat.mirror].includes(finish);
    if (finish.isMeshBasicMaterial || finish.transparent || finish === mat.visor || finish === mat.mirror)
      continue;
    if (!shaded.has(finish)) {
      const copy = finish.clone();
      copy.vertexColors = true;
      shaded.set(finish, copy);
    }
    part.material = shaded.get(finish);
    const { position, normal } = part.geometry.attributes;
    const colors = new T.BufferAttribute(new Uint8Array(position.count * 3), 3, true);
    for (let i = 0; i < position.count; i++) {
      const dx = -position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const nx = normal.getX(i),
        ny = normal.getY(i),
        nz = normal.getZ(i);
      let light = 1 - 0.22 * Math.max(0, -ny);
      for (const [height, depth, radius] of occluders) {
        const dy = height - y,
          dz = depth - z;
        const d2 = dx * dx + dy * dy + dz * dz;
        const facing = dx * nx + dy * ny + dz * nz;
        if (facing > 0) light -= (0.68 * facing * Math.min(1, (radius * radius) / d2)) / Math.sqrt(d2);
      }
      const ao = Math.max(0.22, light);
      colors.setXYZ(i, ao, ao, ao);
    }
    part.geometry.setAttribute('color', colors);
  }
}

function rollingSilhouette(far, paint) {
  const { black } = mat;
  for (const z of [FRONT, REAR]) {
    mesh(far, geo.farTyre, black, 0, RADIUS, z);
    tube(far, black, [-0.055, RADIUS, z], [0.055, RADIUS, z], 0.207);
  }
  for (const k of [-1, 1]) {
    tube(far, black, [k * 0.105, RADIUS, FRONT], [k * 0.105, 0.971, -0.54], 0.04);
    tube(far, black, [k * 0.14, RADIUS, REAR], [k * 0.154, 0.43, 0.154], 0.061);
  }
  mesh(far, geo.frontGuard, paint, 0, RADIUS, FRONT);
  mesh(far, geo.hugger, black, 0, RADIUS, REAR);
}

function ridingSilhouette(far, spec) {
  const { seat, pitch, paint, grip } = spec;
  const spine = pitch + 0.13;
  for (const k of [-1, 1]) {
    const shoulder = [k * 0.195, seat + 0.073 + 0.4 * Math.cos(spine), 0.163 - 0.403 * Math.sin(spine)];
    const elbow = [k * 0.323, seat + 0.185, 0.064];
    oval(far, paint, ...shoulder, 0.095, 0.1, 0.105, 0, geo.low);
    tube(far, paint, shoulder, elbow, 0.087);
    tube(far, mat.black, elbow, [k * grip[0], grip[1], grip[2]], 0.074);
    tube(far, mat.black, [k * 0.121, seat + 0.04, 0.182], [k * 0.302, 0.687, -0.134], 0.105);
    tube(far, mat.black, [k * 0.302, 0.687, -0.134], [k * 0.247, 0.416, 0.224], 0.089);
    oval(far, mat.black, k * 0.247, 0.446, 0.193, 0.071, 0.081, 0.139, 0, geo.low);
  }
}

// Outside combat range, keep the real moving torso, helmet, fairings and lamps.
// Batch the subpixel parts into two assemblies rather than drawing each spoke, joint and bolt.
function rideDetail(lean, rig, chassis, running, spec, custom) {
  const wheels = group(lean);
  const limbs = group(rig.rider);
  if (custom) {
    wheels.add(custom.copy('RollingLOD'));
    limbs.add(custom.copy('LimbsLOD'));
    limbs.position.y = spec.seat - playerFit.seat;
  } else {
    rollingSilhouette(wheels, spec.paint);
    ridingSilhouette(limbs, spec);
    bake(wheels);
    bake(limbs);
  }
  const small = [...running.wheels, running.gear, rig.extremities];
  if (custom) small.push(custom.mechanical);
  for (const m of chassis.children) if (m.userData.detail) small.push(m);
  for (const m of [...rig.head.children, ...rig.body.children]) {
    if (!m.isMesh) continue;
    m.castShadow = !!m.material.map && m.material !== mat.carbon;
    if (!m.castShadow && m.material !== mat.shield && m.material !== mat.black) small.push(m);
  }
  rig.extremities.traverse((m) => {
    if (!m.isMesh) return;
    if (m.parent !== rig.extremities) m.castShadow = false;
    if (!m.castShadow) m.userData.detail = true;
  });
  running.gear.traverse((m) => {
    m.castShadow = false;
    m.userData.detail = true;
  });
  for (const wheel of running.wheels)
    for (const m of wheel.children) m.userData.detail = m.material !== mat.tyre;
  wheels.visible = limbs.visible = false;
  let full = true;
  return (distance, range) => {
    const near = distance < range * (full ? 1.15 : 1);
    if (full !== near) {
      full = near;
      for (const part of small) part.visible = full;
      wheels.visible = limbs.visible = !full;
    }
    return full;
  };
}

// Smaller views keep the same wheelbase, rider posture, lamps and class-specific silhouette.
function approachBike(root, spec, exits) {
  const far = group(root);
  const { seat, pitch, paint, street, police } = spec;
  const { black, running, light } = mat;
  const form = (material, rows) => shell(far, material, rows, 0.6, 8);
  rollingSilhouette(far, paint);
  ridingSilhouette(far, spec);
  form(black, [
    [-0.48, 0.125, 0.24, 0.68],
    [-0.15, 0.241, 0.16, 0.933],
    [0.25, 0.189, 0.252, seat],
    [0.56, 0.143, 0.656, seat]
  ]);
  form(paint, [
    [street ? -0.911 : -1.078, 0.14, 0.8, 0.99],
    [-0.691, 0.303, 0.69, 1.094],
    [-0.412, 0.291, street ? 0.613 : 0.264, 1.05],
    [-0.055, 0.201, street ? 0.712 : 0.222, 0.906]
  ]);
  const tailY = street ? 0.815 : spec.kind === 'sprint' ? 1.01 : 0.95;
  form(paint, [
    [0.124, 0.14, 0.664, seat],
    [0.56, 0.212, tailY - 0.16, tailY + 0.029],
    [0.987, 0.162, tailY - 0.047, tailY + 0.046]
  ]);
  const spine = pitch + 0.195;
  const body = form(black, [
    [0, 0.17, -0.135, 0.128],
    [0.18, 0.16, -0.123, 0.12],
    [0.407, 0.223, -0.136, 0.119],
    [0.51, 0.108, -0.071, 0.092]
  ]);
  body.position.set(0, seat + 0.045, 0.161);
  body.rotation.x = -PI / 2 - spine;
  const helmetY = seat + 0.059 + 0.651 * Math.cos(spine);
  const helmetZ = 0.116 - 0.651 * Math.sin(spine);
  oval(far, paint, 0, helmetY, helmetZ, 0.158, 0.162, 0.183, 0, geo.low);
  oval(far, black, 0, helmetY, helmetZ - 0.106, 0.15, 0.061, 0.102, 0, geo.low);
  for (const k of [-1, 1]) {
    tube(far, running, [0, tailY - 0.016, 0.998], [k * 0.166, tailY + 0.026, 0.976], 0.018);
    tube(far, light, [0, 0.87, -1.088], [k * 0.189, 0.933, -1.008], 0.023);
    if (police)
      form(paint, [
        [0.38, 0.115, 0.469, 0.835],
        [0.9, 0.15, 0.501, 0.916],
        [1.061, 0.118, 0.558, 0.898]
      ]).position.x = k * 0.336;
  }
  if (police)
    form(black, [
      [0.59, 0.187, 0.951, 1.226],
      [1.107, 0.211, 0.96, 1.213]
    ]);
  for (const tip of exits) tube(far, black, [tip.x, 0.217, 0.31], tip.toArray(), 0.067);
  bake(far);
  return far;
}

// BIKE FACTORY
export function bike(color, fit, human = false) {
  const assets = bikeKit();
  const spec = {
    ...fit,
    // The fairings fit the VXR frame. Keep the seat and hand positions of the assigned slot.
    ...(human && assets && { kind: playerFit.kind, street: false, pipe: playerFit.pipe }),
    color,
    hex: '#' + color.toString(16).padStart(6, '0'),
    paint: lacquer(color)
  };
  const custom = assets && playerParts(assets, spec, human);
  const root = group(scene),
    lean = group(root),
    sprung = group(lean),
    chassis = group(sprung);
  ambient(root, 1.36, 3);
  const running = runningGear(root, lean, spec, custom);
  running.articulate(sprung);
  const exits = mechanicals(chassis, spec, custom);
  const tail = custom ? custom.tail : bodywork(chassis, sprung, spec);
  const { lamps, spill } = spec.police
    ? patrolKit(chassis, sprung, spec.paint, custom)
    : { lamps: [], spill: null };
  if (custom) {
    chassis.add(custom.chassis);
    sprung.add(tail);
  } else finishFrame(chassis, spec);
  const glow = roadGlow(root, 0xff1709, 1.27, 1.18, 1.83, 0.075);
  const flames = exits.map((tip) => {
    const flame = mesh(sprung, geo.jet, mat.fire);
    flame.position.copy(tip);
    flame.rotation.x = -0.217;
    flame.visible = false;
    return flame;
  });
  const rig = riderRig(root, spec, custom);
  const distant = custom ? custom.distant : approachBike(root, spec, exits);
  if (custom) root.add(distant);
  const detail = rideDetail(lean, rig, chassis, running, spec, custom);
  return {
    root,
    lean,
    sprung,
    chassis,
    spec,
    custom,
    distant,
    detail,
    ...rig,
    ...running,
    flames,
    exits,
    lamps,
    spill,
    glow,
    tail
  };
}
