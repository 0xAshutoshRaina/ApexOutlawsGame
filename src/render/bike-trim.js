import { T, mat, geo } from './device.js';
import { shell, sculpt, sidePanel, mesh, tube, piping, oval, group, bake } from './geometry.js';
import { graphic, lacquer } from './finishes.js';
import { PI, sin, cos } from '../config.js';

function fairingFinish({ hex, id, police, kind }) {
  const map = graphic((c) => {
    const night = police ? '#101e37' : '#161b22';
    const white = '#f6f4eb';
    const stripe = kind === 'sport' ? '#edaa63' : id % 2 ? '#eff1f1' : '#eb5621';
    const base = c.createLinearGradient(0, 65, 0, 512);
    base.addColorStop(0, hex);
    base.addColorStop(0.48, hex);
    base.addColorStop(0.99, night);
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    const ink = (d, fill) => {
      c.fillStyle = fill;
      c.fill(new Path2D(d));
    };
    if (police) {
      c.fillStyle = white;
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = night;
      c.fillRect(0, 177, 512, 120);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 32; i++) if ((i + j) % 2) c.fillRect(i * 16, 302 + j * 16, 16, 16);
      c.fillStyle = white;
      c.textAlign = 'center';
      c.font = 'italic 1000 73px sans-serif';
      c.fillText('POLICE', 253, 262, 239);
      return;
    }
    if (kind === 'gt') {
      ink('M0 310 L308 218 182 338 512 257V512H0Z', white);
      ink('M0 372 L242 273 147 363 512 284V512H0Z', night);
      ink('M0 379 L182 326 141 366 512 313 512 334 118 389 140 354 0 400Z', stripe);
    } else if (kind === 'sprint') {
      ink('M0 40L276 319 512 287V512H0Z', night);
      ink('M0 97L267 338 0 236ZM300 331L512 300 512 328Z', white);
      ink('M0 193L232 330 0 260ZM0 290L256 372 0 323Z', hex);
    } else {
      ink('M0 282 181 334 512 178V512H0Z', night);
      ink('M0 250 181 320 512 163 512 174 182 331 0 269Z', white);
      ink('M0 264 181 332 512 173 512 179 181 340 0 273Z', stripe);
      ink('M0 338 164 376 512 223 512 245 148 401 0 355Z', hex);
      for (let i = 0; i < 3; i++) ink(`M${192 + i * 21} 412l16 -7 -8 17 -16 7Z`, stripe);
    }
    c.save();
    c.translate(231, kind === 'gt' ? 215 : 249);
    c.rotate(-0.19);
    c.fillStyle = white;
    c.font = 'italic 1000 46px sans-serif';
    c.fillText(kind === 'gt' ? 'GTS' : kind === 'sprint' ? 'RS' : 'VXR', -42, 9);
    c.font = 'italic 900 21px sans-serif';
    c.fillText(kind === 'gt' ? '1200' : kind === 'sprint' ? '675' : '950', kind === 'sprint' ? 29 : 61, 8);
    c.font = 'bold 11px sans-serif';
    c.fillText('FACTORY   //   ' + String(id).padStart(2, '0'), -38, 27);
    c.restore();
    c.fillStyle = white;
    c.font = 'italic 900 27px sans-serif';
    c.fillText('APEX', 238, 462);
  });
  return lacquer(0xffffff, map);
}

function tank(frame, spec) {
  const { street, paint } = spec;
  const rise = street ? 0.028 : 0;
  const fuel = sculpt(
    frame,
    paint,
    [
      [-0.596, 0.086, 0.836, 0.929],
      [-0.538, 0.174, 0.801, 0.984],
      [-0.456, 0.228, 0.763, 1.035],
      [-0.364, 0.255, 0.766, 1.061],
      [-0.294, 0.26, 0.77, 1.067],
      [-0.226, 0.25, 0.774, 1.063],
      [-0.144, 0.211, 0.778, 1.033],
      [-0.068, 0.171, 0.78, 0.97],
      [0.012, 0.137, 0.789, 0.864],
      [0.088, 0.094, 0.786, 0.826]
    ],
    street ? 0.91 : 0.68
  );
  fuel.position.y = rise;
  for (const k of [-1, 1]) {
    sidePanel(frame, mat.carbon, k, [
      [-0.365, 0.005, 0.782, 0.797, 0.205],
      [-0.23, 0.014, 0.743, 0.844, 0.227, 0.022],
      [-0.137, 0.016, 0.732, 0.911, 0.202, 0.016],
      [-0.045, 0.008, 0.769, 0.937, 0.161],
      [0.046, 0.006, 0.786, 0.824, 0.129]
    ]).position.y = rise;
    if (street) {
      for (let i = 0; i < 3; i++) {
        const z = -0.357 + i * 0.051;
        const x = k * (0.258 - i * 0.004);
        tube(frame, mat.alloy, [x, 0.931, z], [x, 0.988, z - 0.028], 0.006);
      }
    } else {
      sidePanel(frame, paint, k, [
        [-0.544, 0.009, 0.901, 0.935, 0.17],
        [-0.469, 0.025, 0.85, 0.986, 0.214, 0.011],
        [-0.35, 0.026, 0.82, 1.002, 0.251],
        [-0.228, 0.019, 0.868, 0.988, 0.249, -0.011],
        [-0.145, 0.009, 0.955, 0.978, 0.204]
      ]);
      piping(
        frame,
        mat.gunmetal,
        [
          [k * 0.161, 0.992, -0.461],
          [k * 0.163, 1.042, -0.328],
          [k * 0.141, 1.037, -0.213],
          [k * 0.092, 1.011, -0.12]
        ],
        0.004
      );
    }
  }
  for (const [finish, scale, y] of [
    [mat.gunmetal, 1, 1.066],
    [mat.alloy, 0.93, 1.069],
    [mat.black, 0.684, 1.071],
    [mat.steel, 0.59, 1.073]
  ])
    mesh(frame, geo.cap, finish, 0, y + rise, -0.297).scale.set(scale, 0.42, scale);
  for (let j = 0; j < 6; j++) {
    const a = (PI * j) / 3;
    const screw = mesh(frame, geo.nut, mat.gunmetal, cos(a) * 0.064, 1.073 + rise, -0.297 + sin(a) * 0.064);
    screw.rotation.z = PI / 2;
    screw.scale.setScalar(0.006);
  }
  mesh(frame, geo.box, mat.gunmetal, 0, 1.078 + rise, -0.297).scale.set(0.016, 0.005, 0.035);
  if (!street) {
    for (const [z, y, w] of [
      [-0.16, 1.042, 0.077],
      [-0.113, 1.011, 0.068],
      [-0.074, 0.973, 0.052]
    ]) {
      for (const k of [-1, 1])
        tube(frame, mat.rubber, [0, y - 0.013, z + 0.018], [k * w, y, z - 0.014], 0.011);
    }
  }
}

function sportNose(frame, spec) {
  const { paint, kind, police } = spec;
  const wide = kind === 'gt' || police;
  const skin = fairingFinish(spec);
  const screen = mesh(frame, geo.bikeScreen, mat.tintedScreen);
  if (wide) {
    const scale = police ? 1.54 : 1.17;
    screen.scale.set(1.1, scale, 1);
    screen.position.y = 1.04 * (1 - scale);
  }
  sculpt(
    frame,
    mat.carbon,
    [
      [-1.087, 0.077, 0.832, 0.865],
      [-1.033, 0.157, 0.786, 0.926],
      [-0.92, 0.249, 0.765, 0.992],
      [-0.78, 0.281, 0.792, 1.049],
      [-0.654, 0.242, 0.773, 0.985],
      [-0.535, 0.163, 0.784, 0.87]
    ],
    0.52
  );
  sculpt(
    frame,
    paint,
    [
      [-1.122, 0.057, 0.864, 0.887],
      [-1.087, 0.111, 0.869, 0.925],
      [-1.022, 0.177, 0.908, 0.992],
      [-0.93, 0.226, 0.961, 1.052],
      [-0.829, 0.255, 0.997, 1.106],
      [-0.737, 0.223, 1.011, 1.094],
      [-0.622, 0.14, 0.996, 1.036]
    ],
    0.64
  );
  shell(
    frame,
    mat.grille,
    [
      [-1.104, 0.038, 0.834, 0.863],
      [-1.054, 0.068, 0.804, 0.901],
      [-1.025, 0.079, 0.783, 0.897]
    ],
    0.49
  );
  for (const k of [-1, 1]) {
    // Swept brows, recessed projectors and a lit edge in front of the dark lens.
    sidePanel(frame, mat.glass, k, [
      [-1.105, 0.017, 0.87, 0.884, 0.078],
      [-1.065, 0.077, 0.843, 0.923, 0.125, 0.015],
      [-0.992, 0.073, 0.852, 0.972, 0.178, 0.033],
      [-0.895, 0.051, 0.916, 1.017, 0.224, 0.028],
      [-0.817, 0.018, 0.968, 1.037, 0.254]
    ]);
    oval(frame, mat.chrome, k * 0.131, 0.881, -1.067, 0.035, 0.029, 0.022);
    oval(frame, mat.light, k * 0.132, 0.883, -1.08, 0.024, 0.022, 0.016);
    piping(
      frame,
      mat.daylight,
      [
        [k * 0.054, 0.883, -1.113],
        [k * 0.133, 0.921, -1.085],
        [k * 0.2, 0.948, -1.035],
        [k * 0.258, 0.99, -0.937],
        [k * 0.284, 1.02, -0.858]
      ],
      wide ? 0.013 : 0.008
    );
    piping(
      frame,
      mat.carbon,
      [
        [k * 0.024, 0.905, -1.117],
        [k * 0.072, 0.976, -1.041],
        [k * 0.143, 1.047, -0.928],
        [k * 0.21, 1.071, -0.864]
      ],
      0.005
    );
    sidePanel(frame, paint, k, [
      [-1.085, 0.015, 0.892, 0.904, 0.106],
      [-1.018, 0.04, 0.939, 0.978, 0.166, -0.018],
      [-0.932, 0.069, 0.984, 1.039, 0.196],
      [-0.829, 0.084, 1.014, 1.085, 0.218],
      [-0.687, 0.082, 0.96, 1.104, 0.227],
      [-0.552, 0.026, 0.905, 1.027, 0.261]
    ]);
    sidePanel(frame, paint, k, [
      [-1.112, 0.017, 0.831, 0.855, 0.064],
      [-1.015, 0.056, 0.798, 0.851, 0.159, 0.013],
      [-0.926, 0.056, 0.771, 0.901, 0.229, 0.022],
      [-0.816, 0.062, 0.684, 0.999, 0.253, 0.027],
      [-0.681, 0.063, 0.61, 1.051, 0.259, 0.018],
      [-0.521, 0.057, 0.76, 1.017, 0.247, 0.011],
      [-0.302, 0.015, 0.882, 0.943, 0.265],
      [-0.198, 0.009, 0.903, 0.918, 0.249]
    ]);
    // The two skins leave a recessed extraction duct between the tank and belly pan.
    const panel = sidePanel(
      frame,
      skin,
      k,
      [
        [-0.811, 0.011, 0.697, 0.784, 0.252],
        [-0.688, 0.034, 0.491, 0.863, 0.271, 0.012],
        [-0.574, 0.045, 0.339, 0.831, 0.266, 0.018],
        [-0.491, 0.045, 0.264, 0.781, 0.23, 0.071],
        [-0.362, 0.045, 0.193, 0.735, 0.215, 0.096],
        [-0.237, 0.041, 0.182, 0.602, 0.209, 0.093],
        [-0.111, 0.033, 0.173, wide ? 0.541 : 0.358, 0.195, 0.076],
        [0.036, 0.026, 0.18, 0.291, 0.18, 0.057],
        [0.17, 0.011, 0.205, 0.251, 0.16, 0.014]
      ],
      0.32
    );
    const { uv, position } = panel.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, 0.5 - k * (position.getZ(i) + 0.345), (position.getY(i) - 0.142) / 0.711);
    const vent = sidePanel(frame, mat.grille, k, [
      [-0.698, 0.015, 0.76, 0.839, 0.279],
      [-0.536, 0.018, 0.716, 0.871, 0.282],
      [-0.381, 0.016, 0.716, 0.872, 0.268, -0.009],
      [-0.186, 0.011, 0.756, 0.826, 0.234]
    ]);
    const duct = vent.geometry.attributes;
    for (let i = 0; i < duct.uv.count; i++)
      duct.uv.setXY(i, duct.position.getZ(i) * 2.8, duct.position.getY(i) * 8);
    sidePanel(frame, paint, k, [
      [-0.661, 0.032, 0.826, 0.978, 0.27],
      [-0.521, 0.025, 0.843, 0.93, 0.281],
      [-0.379, 0.019, 0.84, 0.893, 0.272],
      [-0.24, 0.009, 0.802, 0.887, 0.249]
    ]);
    for (let i = 0; i < (wide ? 3 : 2); i++) {
      const h = i * 0.032;
      sidePanel(frame, mat.carbon, k, [
        [-0.649, 0.005, 0.699 + h, 0.713 + h, 0.306],
        [-0.522, 0.016, 0.77 + h, 0.783 + h, 0.31],
        [-0.397, 0.018, 0.769 + h, 0.782 + h, 0.295],
        [-0.249, 0.008, 0.753 + h, 0.759 + h, 0.25]
      ]);
    }
    if (kind === 'sport') {
      sidePanel(frame, mat.carbon, k, [
        [-1.024, 0.012, 0.799, 0.81, 0.162],
        [-0.948, 0.071, 0.772, 0.801, 0.259, -0.023],
        [-0.856, 0.061, 0.738, 0.786, 0.313, -0.018],
        [-0.777, 0.041, 0.718, 0.78, 0.313],
        [-0.669, 0.014, 0.694, 0.715, 0.281]
      ]);
    }
    for (const [x, y, z] of [
      [0.318, 0.619, -0.551],
      [0.244, 0.315, -0.149],
      [0.317, 0.874, -0.667]
    ])
      mesh(frame, geo.nut, mat.steel, k * x, y, z).scale.setScalar(0.009);
    if (kind === 'sport') {
      for (let i = 0; i < 3; i++) {
        const z = -0.657 + 0.039 * i;
        const x = 0.321 - i * 0.004;
        sidePanel(frame, mat.carbon, k, [
          [z, 0.006, 0.879, 0.898, x],
          [z + 0.035, 0.008, 0.918, 0.951, x - 0.002],
          [z + 0.064, 0.004, 0.977, 0.986, x - 0.006]
        ]);
      }
    }
  }
  shell(
    frame,
    mat.carbon,
    [
      [-0.442, 0.109, 0.207, 0.27],
      [-0.312, 0.155, 0.15, 0.214],
      [-0.041, 0.153, 0.148, 0.207],
      [0.161, 0.158, 0.17, 0.224]
    ],
    0.51
  );
}

function streetNose(frame, { paint }) {
  const { gunmetal, chrome, daylight, carbon } = mat;
  tube(frame, gunmetal, [0, 0.947, -0.698], [0, 0.907, -0.917], 0.152);
  tube(frame, chrome, [0, 0.914, -0.9], [0, 0.905, -0.935], 0.147);
  tube(frame, mat.glass, [0, 0.91, -0.907], [0, 0.904, -0.945], 0.131);
  mesh(frame, geo.halo, daylight, 0, 0.904, -0.947);
  tube(frame, daylight, [-0.113, 0.903, -0.951], [0.113, 0.903, -0.951], 0.01);
  oval(frame, mat.light, 0, 0.937, -0.947, 0.051, 0.019, 0.015);
  shell(
    frame,
    paint,
    [
      [-0.96, 0.088, 1.011, 1.034],
      [-0.876, 0.158, 1.004, 1.082],
      [-0.757, 0.192, 1.016, 1.144],
      [-0.596, 0.154, 1.051, 1.12]
    ],
    0.7
  );
  shell(
    frame,
    carbon,
    [
      [-0.426, 0.113, 0.234, 0.289],
      [-0.302, 0.198, 0.144, 0.241],
      [-0.056, 0.172, 0.14, 0.219],
      [0.183, 0.139, 0.184, 0.221]
    ],
    0.39
  );
  for (const k of [-1, 1]) {
    sidePanel(frame, paint, k, [
      [-0.61, 0.017, 0.692, 0.731, 0.192],
      [-0.476, 0.043, 0.508, 0.826, 0.203, 0.016],
      [-0.38, 0.035, 0.662, 0.855, 0.224, 0.014],
      [-0.266, 0.009, 0.798, 0.835, 0.233]
    ]);
    oval(frame, mat.amber, k * 0.191, 0.923, -0.812, 0.049, 0.012, 0.025);
  }
}

function saddle(frame, spec) {
  const h = spec.seat;
  const bench = spec.street || spec.police;
  const long = spec.police || spec.kind === 'gt';
  shell(
    frame,
    mat.black,
    [
      [-0.026, 0.125, 0.695, h - 0.044],
      [0.198, 0.167, 0.648, h - 0.033],
      [0.357, 0.169, 0.706, h + 0.017],
      [0.576, 0.165, bench ? 0.761 : 0.795, h + 0.076],
      [bench ? 0.821 : 0.931, 0.11, bench ? 0.772 : 0.881, h + 0.124]
    ],
    0.54
  );
  sculpt(
    frame,
    mat.leather,
    [
      [-0.04, 0.111, h - 0.066, h + 0.017],
      [0.056, 0.134, h - 0.07, h + 0.005],
      [0.178, 0.165, h - 0.071, h],
      [0.269, 0.177, h - 0.063, h + 0.008],
      [0.352, 0.179, h - 0.041, h + 0.037],
      [0.423, 0.172, h - 0.02, h + (bench ? 0.051 : 0.117)],
      [0.497, 0.143, h + 0.012, h + (bench ? 0.063 : 0.132)]
    ],
    0.54
  );
  if (bench || long) {
    const y = h + (bench ? 0.07 : 0.137);
    shell(frame, mat.leather, [
      [0.397, 0.171, y - 0.085, y - 0.009],
      [0.504, 0.191, y - 0.081, y + 0.018],
      [0.685, 0.18, y - 0.056, y + 0.023],
      [long ? 0.877 : 0.779, 0.152, y - 0.043, y + 0.01]
    ]);
    for (let i = 0; i < 5; i++) {
      const z = 0.484 + 0.054 * i;
      piping(
        frame,
        mat.rubber,
        [
          [-0.166, y, z],
          [0, y + 0.018, z],
          [0.166, y, z]
        ],
        0.005
      );
    }
  }
}

function tailpiece(frame, lamps, spec) {
  const { carbon, running, lens, black } = mat;
  const { paint, street } = spec;
  if (street) {
    sculpt(frame, paint, [
      [0.285, 0.094, 0.677, 0.773],
      [0.481, 0.167, 0.689, 0.833],
      [0.692, 0.174, 0.766, 0.872],
      [0.811, 0.158, 0.77, 0.889],
      [0.894, 0.078, 0.792, 0.834]
    ]);
    tube(frame, black, [0, 0.814, 0.828], [0, 0.814, 0.912], 0.074);
    tube(frame, lens, [0, 0.814, 0.909], [0, 0.814, 0.925], 0.061);
    mesh(lamps, geo.roundTail, running, 0, 0.814, 0.927);
    tube(lamps, running, [-0.042, 0.814, 0.927], [0.042, 0.814, 0.927], 0.007);
    return;
  }
  if (spec.kind === 'sprint') {
    sculpt(
      frame,
      paint,
      [
        [0.262, 0.139, 0.725, 0.811],
        [0.466, 0.199, 0.776, 0.948],
        [0.563, 0.209, 0.833, 1.011],
        [0.697, 0.185, 0.907, 1.064],
        [0.865, 0.138, 0.944, 1.059],
        [0.972, 0.097, 0.993, 1.045]
      ],
      0.51
    );
    shell(
      frame,
      carbon,
      [
        [0.51, 0.085, 0.968, 1],
        [0.682, 0.119, 1.017, 1.075],
        [0.858, 0.07, 1.024, 1.064]
      ],
      0.55
    );
    shell(
      frame,
      lens,
      [
        [0.876, 0.146, 0.945, 1.034],
        [0.959, 0.131, 0.959, 1.034],
        [0.999, 0.073, 0.97, 1.032]
      ],
      0.38
    );
    for (const k of [-1, 1]) {
      piping(
        lamps,
        running,
        [
          [k * 0.024, 1.022, 1.003],
          [k * 0.044, 0.983, 1.004],
          [k * 0.117, 0.996, 0.975],
          [k * 0.151, 1.026, 0.896]
        ],
        0.011
      );
      tube(lamps, running, [k * 0.063, 1.021, 1.004], [k * 0.103, 1.021, 0.991], 0.008);
    }
    return;
  }
  if (spec.kind === 'gt' || spec.police) {
    sculpt(
      frame,
      paint,
      [
        [0.338, 0.157, 0.733, 0.838],
        [0.577, 0.229, 0.78, 0.936],
        [0.791, 0.233, 0.834, 0.965],
        [0.974, 0.182, 0.873, 0.956],
        [1.029, 0.137, 0.896, 0.934]
      ],
      0.38
    );
    shell(
      frame,
      lens,
      [
        [0.921, 0.194, 0.854, 0.934],
        [1.009, 0.181, 0.856, 0.934],
        [1.046, 0.129, 0.864, 0.927]
      ],
      0.36
    );
    for (const k of [-1, 1]) {
      for (const y of [0.882, 0.911])
        piping(
          lamps,
          running,
          [
            [k * 0.01, y, 1.049],
            [k * 0.117, y, 1.05],
            [k * 0.173, y + 0.006, 1.02],
            [k * 0.192, y + 0.015, 0.964]
          ],
          0.009
        );
      piping(
        frame,
        mat.alloy,
        [
          [k * 0.185, 0.896, 0.467],
          [k * 0.218, 0.99, 0.637],
          [k * 0.213, 1.006, 0.831],
          [k * 0.16, 0.944, 0.921]
        ],
        0.016
      );
    }
    return;
  }
  // Central spine, vent tunnels and two separate upswept, undercut tail blades.
  shell(
    frame,
    carbon,
    [
      [0.194, 0.136, 0.677, 0.805],
      [0.405, 0.184, 0.725, 0.897],
      [0.596, 0.163, 0.805, 0.953],
      [0.833, 0.117, 0.873, 0.948],
      [0.973, 0.058, 0.903, 0.934]
    ],
    0.49
  );
  sculpt(
    frame,
    paint,
    [
      [0.416, 0.139, 0.868, 0.962],
      [0.523, 0.158, 0.917, 1.013],
      [0.614, 0.142, 0.946, 1.036],
      [0.711, 0.092, 0.953, 1.014],
      [0.872, 0.045, 0.934, 0.96],
      [0.938, 0.016, 0.925, 0.941]
    ],
    0.56
  );
  for (const k of [-1, 1]) {
    sidePanel(frame, paint, k, [
      [0.191, 0.009, 0.738, 0.767, 0.152],
      [0.366, 0.03, 0.766, 0.852, 0.165, 0.015],
      [0.498, 0.052, 0.812, 0.955, 0.162, 0.014],
      [0.599, 0.061, 0.864, 0.994, 0.163, 0.013],
      [0.719, 0.044, 0.94, 1.011, 0.172, 0.014],
      [0.858, 0.043, 0.978, 1.029, 0.173, 0.013],
      [0.942, 0.036, 0.988, 1.024, 0.149],
      [0.978, 0.021, 0.978, 0.996, 0.127]
    ]);
    sidePanel(
      frame,
      carbon,
      k,
      [
        [0.364, 0.008, 0.747, 0.77, 0.172],
        [0.53, 0.018, 0.791, 0.852, 0.181],
        [0.764, 0.023, 0.856, 0.897, 0.168],
        [0.954, 0.016, 0.917, 0.954, 0.125]
      ],
      0.33
    );
    sidePanel(
      frame,
      lens,
      k,
      [
        [0.788, 0.015, 0.946, 0.997, 0.191],
        [0.898, 0.04, 0.921, 1.006, 0.159, 0.011],
        [0.962, 0.067, 0.911, 0.993, 0.103, 0.026],
        [0.986, 0.052, 0.917, 0.975, 0.078, 0.019]
      ],
      0.52
    );
    piping(
      lamps,
      running,
      [
        [k * 0.021, 0.935, 0.992],
        [k * 0.088, 0.941, 0.994],
        [k * 0.147, 0.97, 0.984],
        [k * 0.186, 0.993, 0.936],
        [k * 0.213, 0.987, 0.819]
      ],
      0.01
    );
    for (let i = 0; i < 5; i++) {
      const x = k * (0.047 + 0.022 * i);
      tube(lamps, running, [x, 0.917 + i * 0.007, 0.994], [x + k * 0.01, 0.921 + i * 0.008, 0.995], 0.005);
    }
    piping(
      frame,
      mat.alloy,
      [
        [k * 0.209, 0.887, 0.526],
        [k * 0.224, 0.957, 0.642],
        [k * 0.216, 0.988, 0.742],
        [k * 0.209, 1.008, 0.871]
      ],
      0.004
    );
  }
}

export function registration(spec, dark = false) {
  const map = graphic((c) => {
    c.fillStyle = dark ? '#172032' : '#e5e3ce';
    c.fillRect(0, 0, 256, 256);
    c.textAlign = 'center';
    c.fillStyle = dark ? '#ffb858' : '#972419';
    c.font = 'italic bold 40px sans-serif';
    c.fillText('Pacific', 128, 46);
    c.fillStyle = dark ? '#fff2d2' : '#162031';
    c.font = 'bold 142px sans-serif';
    c.fillText(
      spec.police ? 'HP 18' : `${String.fromCharCode(65 + spec.id)}X${300 + spec.id}`,
      128,
      202,
      225
    );
    c.fillRect(4, 219, 248, 5);
    c.fillStyle = '#d76922';
    c.fillRect(221, 14, 25, 29);
  }, 256);
  return new T.MeshStandardMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.23
  });
}

function plate(frame, spec) {
  const short = spec.kind === 'sport';
  const y = spec.street ? 0.635 : short ? 0.777 : 0.739;
  const z = spec.street ? 1.127 : short ? 1.044 : 1.128;
  const lip = mesh(frame, geo.box, mat.black, 0, y, z - 0.009);
  lip.scale.set(0.202, 0.117, 0.013);
  const sign = mesh(frame, geo.plane, registration(spec), 0, y, z);
  sign.scale.set(0.186, 0.098, 1);
  sign.rotation.x = lip.rotation.x = -0.31;
  for (const k of [-1, 1]) {
    const mount = spec.street ? [k * 0.157, 0.343, 0.767] : [k * 0.065, 0.837, 0.745];
    tube(frame, mat.gunmetal, mount, [k * 0.062, y + 0.045, z - 0.037], 0.013);
    tube(frame, mat.gunmetal, [k * 0.073, y + 0.053, z - 0.031], [k * 0.149, y + 0.071, z - 0.045], 0.009);
    oval(frame, mat.black, k * 0.174, y + 0.072, z - 0.042, 0.043, 0.015, 0.018, 0, geo.low);
    oval(frame, mat.amber, k * 0.174, y + 0.073, z - 0.032, 0.031, 0.009, 0.011, 0, geo.low);
    oval(frame, mat.steel, k * 0.078, y + 0.038, z - 0.011, 0.005, 0.005, 0.004, 0, geo.low);
  }
}

export function bodywork(frame, lean, spec) {
  tank(frame, spec);
  saddle(frame, spec);
  if (spec.street) streetNose(frame, spec);
  else sportNose(frame, spec);
  plate(frame, spec);
  const lamps = group(lean);
  tailpiece(frame, lamps, spec);
  bake(lamps);
  return lamps.children[0];
}
