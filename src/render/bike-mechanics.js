import { geo, mat, V } from './device.js';
import { mesh, oval, tube, shell, sidePanel, piping, join } from './geometry.js';
import { FRONT, REAR, RADIUS } from '../race/motion.js';
import { PI, cos, sin } from '../config.js';

function motor(frame, spec) {
  const { steel, gunmetal, carbon, alloy, bronze, rubber } = mat;
  shell(
    frame,
    gunmetal,
    [
      [-0.405, 0.138, 0.423, 0.704],
      [-0.286, 0.201, 0.249, 0.799],
      [-0.052, 0.19, 0.198, 0.792],
      [0.124, 0.176, 0.228, 0.655],
      [0.239, 0.119, 0.321, 0.542]
    ],
    0.38
  );
  const radiator = shell(
    frame,
    mat.grille,
    [
      [-0.476, 0.147, 0.491, 0.725],
      [-0.431, 0.186, 0.441, 0.749],
      [-0.391, 0.171, 0.461, 0.727]
    ],
    0.32
  );
  radiator.rotation.x = 0.13;
  for (const k of [-1, 1]) {
    const axis = (finish, x, length, r, y = 0.428, z = 0.009) =>
      tube(frame, finish, [k * x, y, z], [k * (x + length), y, z], r);
    axis(gunmetal, 0.163, 0.067, 0.15);
    axis(alloy, 0.224, 0.009, 0.131);
    axis(spec.street ? steel : bronze, 0.233, 0.016, 0.126);
    axis(gunmetal, 0.249, 0.006, 0.094);
    axis(bronze, 0.255, 0.004, 0.081);
    axis(gunmetal, 0.259, 0.003, 0.04);
    axis(gunmetal, 0.191, 0.05, 0.077, 0.389, -0.159);
    for (let j = 0; j < 9; j++) {
      const angle = (j * 2 * PI) / 9;
      const y = 0.428 + 0.112 * cos(angle),
        z = 0.009 + 0.112 * sin(angle);
      mesh(frame, geo.nut, steel, k * 0.252, y, z).scale.set(0.009, 0.014, 0.009);
    }
    for (let i = 0; i < 6; i++) {
      const y = 0.565 + i * 0.026;
      tube(frame, i % 2 ? gunmetal : alloy, [k * 0.189, y, -0.263], [k * 0.193, y + 0.056, -0.044], 0.01);
    }
    piping(
      frame,
      rubber,
      [
        [k * 0.201, 0.54, -0.011],
        [k * 0.214, 0.656, 0.013],
        [k * 0.201, 0.692, -0.124],
        [k * 0.17, 0.74, -0.307]
      ],
      0.019
    );
    // Separate headers curve under the sump before the collector.
    for (let i = 0; i < 2; i++) {
      const x = k * (0.038 + 0.071 * i);
      piping(
        frame,
        mat.titanium,
        [
          [x, 0.52, -0.304],
          [x, 0.429, -0.388],
          [x, 0.298, -0.363],
          [x, 0.183, -0.222],
          [x * 0.93, 0.175, 0.02],
          [k * 0.068, 0.225, 0.203]
        ],
        0.03
      );
    }
    if (spec.street) {
      const upper = [k * 0.166, 0.813, -0.464],
        pivot = [k * 0.21, 0.545, 0.15];
      const corner = [k * 0.237, 0.537, -0.248],
        spine = [k * 0.198, 0.762, 0.045];
      for (const [a, b] of [
        [upper, corner],
        [corner, spine],
        [spine, upper],
        [spine, pivot],
        [pivot, corner]
      ])
        tube(frame, spec.paint, a, b, 0.021);
      tube(frame, gunmetal, corner, [k * 0.221, 0.689, -0.174], 0.019);
      tube(frame, gunmetal, [k * 0.221, 0.689, -0.174], [k * 0.222, 0.536, -0.05], 0.019);
    } else {
      sidePanel(frame, gunmetal, k, [
        [-0.51, 0.022, 0.799, 0.872, 0.144],
        [-0.291, 0.051, 0.713, 0.849, 0.196],
        [-0.026, 0.049, 0.621, 0.775, 0.204],
        [0.149, 0.034, 0.394, 0.726, 0.203, -0.024],
        [0.207, 0.035, 0.392, 0.709, 0.188],
        [0.242, 0.024, 0.517, 0.681, 0.183]
      ]);
      sidePanel(frame, carbon, k, [
        [-0.227, 0.011, 0.732, 0.759, 0.247],
        [-0.032, 0.012, 0.65, 0.73, 0.246],
        [0.149, 0.008, 0.473, 0.576, 0.244, -0.009],
        [0.175, 0.007, 0.449, 0.481, 0.249]
      ]);
    }
    const tip = [k * 0.132, spec.street ? 0.747 : 0.845, 0.561];
    tube(frame, gunmetal, [k * 0.143, 0.682, 0.067], tip, 0.029);
    tube(frame, spec.street ? spec.paint : gunmetal, [k * 0.176, 0.47, 0.154], tip, 0.023);
    tube(frame, gunmetal, [k * 0.152, 0.603, 0.316], [k * 0.169, 0.75, 0.264], 0.016);
    axis(alloy, 0.159, 0.084, 0.043, 0.455, 0.173);
    mesh(frame, geo.nut, gunmetal, k * 0.251, 0.455, 0.173).scale.setScalar(0.027);
    sidePanel(frame, alloy, k, [
      [0.118, 0.014, 0.448, 0.482, 0.222],
      [0.203, 0.019, 0.354, 0.462, 0.231],
      [0.328, 0.014, 0.393, 0.505, 0.222],
      [0.381, 0.012, 0.489, 0.52, 0.205]
    ]);
    axis(gunmetal, 0.171, 0.155, 0.018, 0.37, 0.221);
    axis(steel, 0.303, 0.013, 0.021, 0.37, 0.221);
    tube(frame, alloy, [k * 0.27, 0.377, 0.226], [k * 0.27, 0.346, 0.078], 0.012);
    axis(rubber, 0.258, 0.051, 0.014, 0.346, 0.076);
  }
}

export function swingarm(frame, spec) {
  const { carbon, gunmetal, alloy, steel } = mat;
  mesh(frame, geo.hugger, carbon, 0, RADIUS, REAR);
  for (const k of [-1, 1]) {
    if (k === 1 && spec.kind === 'sport') continue;
    piping(
      frame,
      carbon,
      [
        [k * 0.125, 0.603, 0.537],
        [k * 0.142, 0.503, 0.464],
        [k * 0.151, 0.431, 0.424]
      ],
      0.013
    );
    sidePanel(
      frame,
      gunmetal,
      k,
      [
        [0.102, 0.059, 0.411, 0.505, 0.117],
        [0.229, 0.075, 0.324, 0.523, 0.127],
        [0.407, 0.049, 0.29, 0.519, 0.166],
        [0.517, 0.038, 0.28, 0.47, 0.174],
        [0.728, 0.029, 0.277, 0.406, 0.169],
        [0.815, 0.028, 0.304, 0.382, 0.162]
      ],
      0.36
    );
    sidePanel(frame, carbon, k, [
      [0.205, 0.01, 0.383, 0.412, 0.2],
      [0.406, 0.012, 0.342, 0.481, 0.208],
      [0.626, 0.01, 0.331, 0.396, 0.2],
      [0.707, 0.009, 0.34, 0.36, 0.192]
    ]);
    tube(frame, alloy, [k * 0.139, RADIUS, REAR], [k * 0.196, RADIUS, REAR], 0.052);
    mesh(frame, geo.nut, steel, k * 0.205, RADIUS, REAR).scale.set(0.027, 0.022, 0.027);
  }
  for (const k of [-1, 1]) {
    tube(frame, mat.bronze, [-0.131, 0.45 + k * 0.061, 0.163], [-0.131, RADIUS + k * 0.12, REAR], 0.011);
    tube(frame, steel, [-0.131, 0.45 + k * 0.064, 0.163], [-0.131, RADIUS + k * 0.123, REAR], 0.006);
  }
  piping(
    frame,
    carbon,
    [
      [-0.164, 0.549, 0.233],
      [-0.163, 0.511, 0.591],
      [-0.156, 0.485, 0.793]
    ],
    0.016
  );
  sidePanel(frame, mat.brake, 1, [
    [0.606, 0.011, 0.342, 0.388, 0.114],
    [0.632, 0.024, 0.3, 0.415, 0.119],
    [0.666, 0.022, 0.294, 0.41, 0.118],
    [0.681, 0.011, 0.316, 0.389, 0.116]
  ]);
  tube(frame, gunmetal, [0.115, 0.351, 0.663], [0.117, RADIUS, REAR], 0.018);
  piping(
    frame,
    mat.rubber,
    [
      [0.123, 0.409, 0.632],
      [0.132, 0.425, 0.462],
      [0.145, 0.519, 0.226]
    ],
    0.006
  );
}

function exhaust(frame, spec) {
  const exits = [];
  // A stacked short exhaust exposes the single-sided swingarm. Tourers carry a silencer each side.
  const compact = spec.kind === 'sport';
  const sides = spec.kind === 'gt' || spec.police ? [-1, 1] : [1];
  const [x, y, end] = spec.pipe;
  for (const k of sides) {
    const h = compact ? 0.109 : 0.084;
    const tilt = (y - (compact ? 0.321 : 0.304)) / (end - 0.321);
    const offset = (z) => x - Math.max(0, 0.52 - z) * 0.26;
    piping(
      frame,
      mat.titanium,
      [
        [k * 0.064, 0.207, 0.073],
        [k * 0.113, 0.229, 0.219],
        [k * 0.158, 0.282, 0.302],
        [k * offset(0.345), 0.326, 0.345]
      ],
      0.044
    );
    const ring = (z, r) => {
      const centre = y + (z - end) * tilt;
      return [z, r * 0.067, centre - r * h, centre + r * h, offset(z), r * 0.023];
    };
    const finish = spec.kind === 'sprint' ? mat.carbon : spec.street ? mat.steel : mat.titanium;
    sidePanel(
      frame,
      finish,
      k,
      [ring(0.311, 0.62), ring(0.399, 1), ring(end - 0.105, 1.04), ring(end - 0.044, 0.94)],
      0.56
    );
    for (const z of [0.393, end - 0.136]) {
      sidePanel(frame, mat.steel, k, [ring(z, 1.055), ring(z + 0.022, 1.06)], 0.56);
      mesh(
        frame,
        geo.nut,
        mat.gunmetal,
        k * (offset(z) + 0.073),
        y + (z - end) * tilt,
        z + 0.011
      ).scale.setScalar(0.01);
    }
    sidePanel(
      frame,
      mat.carbon,
      k,
      [ring(end - 0.103, 1.046), ring(end - 0.064, 1.042), ring(end - 0.017, 0.947), ring(end, 0.893)],
      0.47
    );
    if (!compact) {
      const z = 0.558,
        a = y + tilt * (z - end);
      tube(frame, mat.gunmetal, [k * (x + 0.049), a, z], [k * 0.134, 0.736, 0.453], 0.014);
    }
    for (const dy of compact ? [-0.047, 0.047] : [0]) {
      const tip = new V(k * (x + dy * 0.23), y + dy, end + 0.016);
      const r = compact ? 0.04 : 0.056;
      for (const [material, scale, dz] of [
        [mat.alloy, 1.12, -0.014],
        [mat.gunmetal, 1, -0.011],
        [mat.chrome, 0.88, -0.006],
        [mat.bore, 0.8, -0.004]
      ]) {
        tube(frame, material, [tip.x, tip.y, tip.z - 0.037], [tip.x, tip.y, tip.z + dz], r * scale);
      }
      exits.push(tip);
    }
  }
  return exits;
}

function controls(frame, spec) {
  const [width, y, z] = spec.grip;
  const { black, steel, gunmetal, visor, mirror } = mat;
  tube(frame, gunmetal, [-0.145, 0.971, -0.516], [0.145, 0.971, -0.516], 0.06);
  for (const k of [-1, 1]) {
    const hand = [k * width, y, z];
    tube(frame, steel, [k * 0.113, 0.989, FRONT + 0.277], hand, 0.019);
    tube(frame, black, [k * (width - 0.08), y, z], [k * (width + 0.08), y, z], 0.027);
    tube(frame, mat.alloy, [k * (width + 0.079), y, z], [k * (width + 0.095), y, z], 0.023);
    tube(frame, gunmetal, [k * 0.114, 1.055, -0.485], [k * 0.114, 1.079, -0.485], 0.044);
    piping(
      frame,
      steel,
      [
        [k * (width - 0.106), y, z],
        [k * (width - 0.071), y + 0.014, z - 0.089],
        [k * (width + 0.082), y + 0.006, z - 0.078]
      ],
      0.009
    );
    if (spec.street) {
      tube(frame, mirror, [k * (width + 0.061), y, z], [k * 0.508, y + 0.101, z - 0.06], 0.011);
      oval(frame, mirror, k * 0.517, y + 0.138, z - 0.058, 0.071, 0.071, 0.024);
      oval(frame, visor, k * 0.517, y + 0.138, z - 0.043, 0.064, 0.064, 0.015);
    } else {
      const h = spec.police ? 1.268 : 1.162;
      piping(
        frame,
        mirror,
        [
          [k * 0.237, 1.018, -0.757],
          [k * 0.318, h - 0.066, -0.696],
          [k * 0.444, h, -0.631]
        ],
        0.016
      );
      sidePanel(frame, mirror, k, [
        [-0.682, 0.055, h - 0.016, h + 0.031, 0.467],
        [-0.634, 0.107, h - 0.046, h + 0.05, 0.477, 0.019],
        [-0.598, 0.109, h - 0.044, h + 0.05, 0.483, 0.022]
      ]);
      sidePanel(frame, visor, k, [
        [-0.603, 0.102, h - 0.037, h + 0.044, 0.482, 0.02],
        [-0.594, 0.097, h - 0.036, h + 0.042, 0.482, 0.02]
      ]);
    }
  }
}

function fittedHardware(chassis, spec, { mechanical, mirrors, copy }) {
  const { kind, street, police, grip } = spec;
  const sport = kind === 'sport';
  mechanical.add(copy('Engine'), copy(street ? 'Trellis' : 'Frame'), mirrors);
  for (const k of [-1, 1]) {
    const bar = copy('ClipOn');
    bar.scale.x = k;
    bar.position.set(k * grip[0], grip[1], grip[2]);
    mechanical.add(bar);
  }
  const sign = copy('Plate');
  const mount = copy('PlateMount');
  sign.position.set(0, street ? 0.635 : sport ? 0.777 : 0.739, street ? 1.127 : sport ? 1.044 : 1.128);
  sign.rotation.x = -0.31;
  mount.position.copy(sign.position);
  if (street) mount.rotation.x = 0.28;
  chassis.add(mechanical, sign, mount);
  const [x, y, z] = spec.pipe;
  if (sport) {
    mechanical.add(copy('TwinExhaust'));
    return [-0.047, 0.047].map((dy) => new V(x + dy * 0.23, y + dy, z + 0.016));
  }
  return (kind === 'gt' || police ? [-1, 1] : [1]).map((k) => {
    const tip = new V(k * x, y, z + 0.016);
    const pipe = copy('Silencer');
    mechanical.add(join(pipe, new V(k * 0.113, 0.231, 0.211), tip, 1));
    return tip;
  });
}

export function mechanicals(chassis, spec, custom) {
  if (custom) return fittedHardware(chassis, spec, custom);
  motor(chassis, spec);
  controls(chassis, spec);
  return exhaust(chassis, spec);
}
