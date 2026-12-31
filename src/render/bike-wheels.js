import { T, V, geo, mat } from './device.js';
import { PI, sin, cos, randomSource } from '../config.js';
import { mesh, group, tube, shell, sidePanel, bake, piping, join } from './geometry.js';
import { canvasMap } from './textures.js';
import { FRONT, REAR, RADIUS, FRONT_WIDTH, REAR_WIDTH, tread } from '../race/motion.js';
import { swingarm } from './bike-mechanics.js';
import { bikeKit } from './player-assets.js';

function revolve(profile, steps, start = 0, arc = PI * 2) {
  return new T.LatheGeometry(
    profile.map(([r, x]) => new T.Vector2(r, x)),
    steps,
    start,
    arc
  ).rotateZ(PI / 2);
}

function tyre(width, steps = 72) {
  const profile = tread.map(([r, k]) => [r, -k * width]);
  for (let i = tread.length - 2; i >= 0; i--) profile.push([tread[i][0], tread[i][1] * width]);
  return revolve(profile, steps);
}

export function tyreMaterial() {
  const rand = randomSource(122);
  const map = canvasMap(
    1024,
    (c, n) => {
      const base = c.createLinearGradient(0, 0, 0, n);
      for (const [stop, tint] of [
        [0, '#292929'],
        [0.17, '#636363'],
        [0.3, '#393939'],
        [0.5, '#888888'],
        [0.7, '#393939'],
        [0.83, '#636363'],
        [1, '#292929']
      ])
        base.addColorStop(stop, tint);
      c.fillStyle = base;
      c.fillRect(0, 0, n, n);
      for (let i = 0; i < 43000; i++) {
        c.fillStyle = rand() > 0.5 ? '#ffffff18' : '#00000027';
        c.fillRect(rand() * n, rand() * n, rand() * 8, 1 + rand() * 3);
      }
      for (const k of [-1, 1]) {
        c.save();
        c.translate(0, 512);
        c.scale(1, k);
        for (let i = -2; i < 17; i++) {
          const x = i * 64 + k * 11;
          const cut = new Path2D();
          cut.moveTo(x, 17);
          cut.bezierCurveTo(x + 8, 104, x + 37, 123, x + 42, 220);
          cut.quadraticCurveTo(x + 41, 167, x + 26, 145);
          cut.lineTo(x + 5, 80);
          cut.closePath();
          cut.moveTo(x + 32, 63);
          cut.quadraticCurveTo(x + 62, 166, x + 61, 240);
          cut.lineTo(x + 46, 128);
          cut.closePath();
          c.lineWidth = 1.75;
          c.strokeStyle = '#9a9a9a';
          c.stroke(cut);
          c.fillStyle = '#111';
          c.fill(cut);
        }
        for (const h of [260, 278, 402, 439, 472]) {
          c.fillStyle = '#292929';
          c.fillRect(0, h, n, 5);
          c.fillStyle = '#717171';
          c.fillRect(0, h + 5, n, 2);
        }
        c.font = 'italic 900 71px sans-serif';
        c.fillStyle = '#989898';
        for (const x of [10, 522]) {
          c.fillText('VOLT   /   ZR', x, 377, 126);
          c.fillText('RADIAL     17', x + 257, 373, 96);
        }
        c.restore();
      }
    },
    false
  );
  const wear = canvasMap(
    256,
    (c, n) => {
      // The worn contact band is smoother than the surrounding sidewalls.
      const rubber = c.createLinearGradient(0, 0, 0, n);
      for (const [at, color] of [
        [0, '#eee'],
        [0.31, '#e6e6e6'],
        [0.46, '#aaa'],
        [0.54, '#aaa'],
        [0.69, '#e6e6e6'],
        [1, '#eee']
      ])
        rubber.addColorStop(at, color);
      c.fillStyle = rubber;
      c.fillRect(0, 0, n, n);
      c.globalAlpha = 0.16;
      c.drawImage(map.image, 0, 0, n, n);
    },
    false
  );
  return new T.MeshStandardMaterial({
    color: 0x3c3d40,
    map,
    bumpMap: map,
    bumpScale: 0.008,
    roughnessMap: wear,
    roughness: 0.99
  });
}

function brakeDisc() {
  const disc = new T.Shape();
  disc.absarc(0, 0, 0.17, 0, 2 * PI, false);
  function bore(x, y, r) {
    const hole = new T.Path();
    hole.absarc(x, y, r, 0, 2 * PI, true);
    disc.holes.push(hole);
  }
  bore(0, 0, 0.103);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    bore(0.152 * cos(a), 0.152 * sin(a), 0.006);
    if (i % 2) bore(0.129 * cos(a + 0.08), 0.129 * sin(a + 0.08), 0.005);
  }
  return new T.ShapeGeometry(disc, 12);
}

function mudguard(rear) {
  const profile = [];
  const w = rear ? 0.13 : 0.085;
  for (const [x, r] of [
    [-1, 0.302],
    [-0.94, 0.329],
    [-0.76, 0.35],
    [-0.5, 0.358],
    [0, 0.362],
    [0.5, 0.358],
    [0.76, 0.35],
    [0.94, 0.329],
    [1, 0.302]
  ])
    profile.push([r, x * w]);
  for (const [r, x] of profile.slice().reverse()) profile.push([r - 0.008, x * 0.96]);
  profile.push(profile[0]);
  return revolve(profile, 26, PI / 2 - (rear ? 0.16 : 0.87), rear ? 1.29 : 1.96);
}

export function wheelGeometries() {
  // Traffic can fall back independently and still needs its brake disc.
  if (bikeKit()) return { disc: brakeDisc() };
  return {
    rearTyre: tyre(REAR_WIDTH),
    frontTyre: tyre(FRONT_WIDTH),
    farTyre: tyre(0.102, 18),
    frontGuard: mudguard(false),
    hugger: mudguard(true),
    disc: brakeDisc(),
    rim: revolve(
      [
        [0.222, -1],
        [0.228, -1],
        [0.228, -0.91],
        [0.207, -0.76],
        [0.205, 0.76],
        [0.228, 0.91],
        [0.228, 1],
        [0.222, 1],
        [0.199, 0.86],
        [0.199, -0.86],
        [0.222, -1]
      ],
      64
    ),
    rimLip: new T.TorusGeometry(0.222, 0.0038, 5, 56).rotateY(PI / 2),
    discLip: new T.TorusGeometry(0.167, 0.0031, 4, 48).rotateY(PI / 2),
    drive: new T.TorusGeometry(0.111, 0.013, 5, 40).rotateY(PI / 2),
    nut: new T.CylinderGeometry(1, 1, 1, 6).rotateZ(PI / 2)
  };
}

function spokes(wheel, kind, rear) {
  const finish = kind === 'sport' ? mat.bronze : kind === 'gt' ? mat.alloy : mat.gunmetal;
  const count = kind === 'street' ? 12 : kind === 'gt' ? 7 : 5;
  const w = rear ? 0.064 : 0.036;
  for (let i = 0; i < count; i++) {
    const angle = (2 * PI * i) / count;
    if (kind === 'street') {
      for (const k of [-1, 1]) {
        const a = angle + k * 0.44;
        tube(
          wheel,
          mat.steel,
          [k * 0.042, sin(angle) * 0.048, cos(angle) * 0.048],
          [k * 0.022, sin(a) * 0.207, cos(a) * 0.207],
          0.0045
        );
      }
      continue;
    }
    const root = shell(
      wheel,
      finish,
      [
        [0.027, w, -0.022, 0.022],
        [0.057, w, -0.021, 0.026],
        [0.108, w * 0.65, -0.003, 0.024],
        [0.135, w * 0.57, 0.004, 0.025]
      ],
      0.46,
      10
    );
    root.rotation.x = angle;
    for (const k of [-1, 1]) {
      const sweep = kind === 'gt' ? 0.012 : 0.035;
      const y = 0.017 + k * sweep;
      const branch = shell(
        wheel,
        finish,
        [
          [0.108, w * 0.58, 0, 0.02],
          [0.144, w * 0.51, 0.006 + k * 0.011, 0.019 + k * 0.011],
          [0.192, w * 0.49, y - 0.007, y + 0.007],
          [0.208, w * 0.65, y - 0.012, y + 0.011]
        ],
        0.51,
        8
      );
      branch.rotation.x = angle;
    }
  }
}

function rotor(wheel, k, rear) {
  const x = (rear ? 0.104 : 0.074) * k;
  const scale = rear ? 0.75 : 1;
  const disc = mesh(wheel, geo.disc, mat.rotor, x);
  disc.rotation.y = (k * PI) / 2;
  disc.scale.setScalar(scale);
  mesh(wheel, geo.discLip, mat.chrome, x).scale.setScalar(scale);
  mesh(wheel, geo.drive, mat.gunmetal, x - k * 0.003).scale.setScalar(scale);
  for (let i = 0; i < 7; i++) {
    const angle = (2 * PI * i) / 7;
    const y = 0.11 * scale * sin(angle),
      z = 0.11 * scale * cos(angle);
    tube(wheel, mat.gunmetal, [x * 0.8, z * 0.3, -y * 0.3], [x, y, z], 0.011);
    mesh(wheel, geo.nut, mat.gold, x + k * 0.005, y, z).scale.set(0.009, 0.013, 0.009);
  }
}

// Reuse machined assemblies and buffers; only wheel transforms change during a race.
const assemblies = new Map();
function assembly(kind, rear) {
  const key = `${kind}:${rear}`;
  if (assemblies.has(key)) return assemblies.get(key).clone();
  const wheel = new T.Group();
  const w = rear ? 0.088 : 0.052;
  mesh(wheel, rear ? geo.rearTyre : geo.frontTyre, mat.tyre);
  mesh(wheel, geo.rim, mat.gunmetal).scale.x = w;
  tube(wheel, mat.gunmetal, [-0.118, 0, 0], [0.119, 0, 0], 0.052);
  spokes(wheel, kind, rear);
  for (const k of [-1, 1]) {
    mesh(wheel, geo.rimLip, kind === 'sport' ? mat.bronze : mat.chrome, k * w);
    if (!rear || k > 0) rotor(wheel, k, rear);
    if (rear && k < 0) {
      mesh(wheel, geo.drive, mat.bronze, -0.132);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        tube(
          wheel,
          mat.bronze,
          [-0.116, 0.025 * sin(a), 0.025 * cos(a)],
          [-0.131, 0.11 * sin(a + 0.27), 0.11 * cos(a + 0.27)],
          0.013
        );
      }
    }
    tube(wheel, mat.alloy, [k * 0.105, 0, 0], [k * 0.126, 0, 0], 0.044);
    mesh(wheel, geo.nut, mat.bronze, k * 0.133).scale.set(0.031, 0.022, 0.031);
    tube(wheel, mat.rubber, [k * 0.144, 0, 0], [k * 0.146, 0, 0], 0.016);
  }
  bake(wheel);
  for (const part of wheel.children) part.castShadow = part.material === mat.tyre;
  assemblies.set(key, wheel);
  return wheel.clone();
}

function pivot(part, origin) {
  bake(part);
  part.position.copy(origin);
  for (const m of part.children) m.position.sub(origin);
}

function classicSpring(gear, side) {
  const coil = group(gear);
  const radius = side ? 0.039 : 0.052;
  const path = [];
  for (let i = 0; i <= 56; i++) {
    const a = (i * PI) / 4;
    path.push([radius * cos(a), 0.18 + i * 0.013, radius * sin(a)]);
  }
  tube(coil, mat.chrome, [0, 0, 0], [0, 1, 0], radius * 0.52);
  for (const y of [0.13, 0.92]) tube(coil, mat.gunmetal, [0, y, 0], [0, y + 0.05, 0], radius * 1.15);
  piping(coil, side ? mat.bronze : mat.gold, path, 0.008);
  bake(coil);
  return coil;
}

function shock(gear, side, custom) {
  const coil = custom ? custom.copy('Spring') : classicSpring(gear, side);
  if (custom) gear.add(coil);
  const lower = side ? new V(side * 0.15, 0.349, 0.731) : new V(0, 0.427, 0.351);
  const upper = side ? new V(side * 0.16, 0.756, 0.556) : new V(0, 0.767, 0.151);
  return { coil, lower, upper };
}

function classicSuspension(sliders, forks, arm, spec, rake) {
  mesh(sliders, geo.frontGuard, spec.paint, 0, RADIUS, FRONT);
  for (const k of [-1, 1]) {
    // Upside-down forks, polished stanchions, fork seals and a separate brake hose.
    const x = k * 0.115;
    const leg = (part, lo, hi, r, metal) => {
      const foot = (y) => [x, y, FRONT + (y - RADIUS) * rake];
      tube(part, metal, foot(lo), foot(hi), r);
    };
    leg(sliders, 0.296, 0.43, 0.042, mat.gunmetal);
    leg(sliders, 0.42, 0.684, 0.025, mat.chrome);
    leg(forks, 0.601, 1.061, 0.035, spec.street || spec.police ? mat.alloy : mat.gold);
    for (const y of [0.586, 0.636, 0.878, 0.99]) leg(forks, y, y + 0.021, 0.039, mat.gunmetal);
    sidePanel(sliders, spec.paint, k, [
      [-0.897, 0.006, 0.657, 0.677, 0.08],
      [-0.819, 0.015, 0.606, 0.686, 0.084],
      [-0.731, 0.016, 0.444, 0.669, 0.097],
      [-0.685, 0.013, 0.457, 0.632, 0.106],
      [-0.642, 0.008, 0.575, 0.616, 0.097]
    ]);
    sidePanel(sliders, spec.street ? mat.alloy : mat.brake, k, [
      [-0.693, 0.023, 0.404, 0.457, 0.082],
      [-0.66, 0.034, 0.322, 0.455, 0.091],
      [-0.616, 0.038, 0.283, 0.412, 0.092],
      [-0.597, 0.022, 0.301, 0.354, 0.09]
    ]);
    for (const y of [0.34, 0.402])
      mesh(sliders, geo.nut, mat.steel, k * 0.131, y, -0.637).scale.setScalar(0.01);
    piping(
      sliders,
      mat.rubber,
      [
        [k * 0.105, 0.435, -0.645],
        [k * 0.154, 0.55, -0.667],
        [k * 0.146, 0.736, -0.601],
        [k * 0.13, 0.922, -0.518]
      ],
      0.007
    );
  }
  swingarm(arm, spec);
}

function fittedWheel(spec, rear, { copy }) {
  const wheel = new T.Group();
  const rim = copy('Wheel');
  const spokes = copy(spec.street ? 'WireSpokes' : 'ForgedSpokes');
  if (!rear) rim.scale.x = spokes.scale.x = FRONT_WIDTH / REAR_WIDTH;
  wheel.add(rim, spokes);
  for (const k of [-1, 1]) {
    if (rear && k < 0) {
      const drive = copy('Sprocket');
      drive.position.x = -0.131;
      wheel.add(drive);
    } else {
      const disc = copy('Rotor');
      const radius = rear ? 0.75 : 1;
      disc.position.x = k * (rear ? 0.104 : 0.074);
      disc.scale.set(k, radius, radius);
      wheel.add(disc);
    }
  }
  return wheel;
}

export function runningGear(root, lean, spec, custom) {
  const contacts = group(root);
  const gear = group(lean),
    sliders = group(gear),
    forks = group(gear),
    arm = group(gear);
  const wheels = [FRONT, REAR].map((z) => {
    const rear = z === REAR;
    const contact = mesh(contacts, geo.plane, mat.shadow, 0, 0.012, z);
    contact.rotation.x = -PI / 2;
    contact.scale.set(rear ? 0.49 : 0.38, 0.87, 1);
    const wheel = custom ? fittedWheel(spec, rear, custom) : assembly(spec.kind, rear);
    wheel.position.set(0, RADIUS, z);
    lean.add(wheel);
    return wheel;
  });
  const rake = 0.414;
  const crown = new V(0, 1.061, FRONT + (1.061 - RADIUS) * rake);
  const hinge = new V(0, 0.45, 0.163);
  if (custom) {
    // Blender pivots are already local to the axle and clamp, including the fenders.
    sliders.add(custom.copy('Sliders'));
    sliders.position.copy(wheels[0].position);
    forks.add(custom.copy('Fork'));
    arm.add(custom.copy('Swingarm'));
    arm.position.copy(wheels[1].position);
    const rail = custom.copy('SwingRail');
    rail.scale.x = -1;
    arm.add(rail);
    if (spec.kind !== 'sport') arm.add(custom.copy('SwingRail'));
  } else {
    classicSuspension(sliders, forks, arm, spec, rake);
    pivot(forks, crown);
    pivot(sliders, wheels[0].position);
    pivot(arm, wheels[1].position);
  }
  const shocks = (spec.street ? [-1, 1] : [0]).map((k) => shock(gear, k, custom));
  const anchor = new V(),
    end = new V();
  const armAngle = Math.atan2(hinge.z - REAR, hinge.y - RADIUS);
  function articulate(sprung, steer = 0) {
    // The fork telescopes between the ground-fixed axle and the moving upper clamp.
    sprung.updateMatrix();
    forks.position.copy(crown).applyMatrix4(sprung.matrix);
    const angle = Math.atan2(forks.position.z - FRONT, forks.position.y - RADIUS);
    sliders.rotation.x = forks.rotation.x = angle - Math.atan(rake);
    if (steer || wheels[0].rotation.y) {
      wheels[0].rotation.order = 'YXZ';
      wheels[0].rotation.y = sliders.rotation.y = forks.rotation.y = steer;
    }
    anchor.copy(hinge).applyMatrix4(sprung.matrix);
    arm.rotation.x = Math.atan2(anchor.z - REAR, anchor.y - RADIUS) - armAngle;
    for (const { coil, lower, upper } of shocks) {
      anchor.copy(lower).sub(arm.position).applyQuaternion(arm.quaternion).add(arm.position);
      join(coil, anchor, end.copy(upper).applyMatrix4(sprung.matrix), 1);
    }
  }
  return { wheels, contacts, gear, articulate };
}
