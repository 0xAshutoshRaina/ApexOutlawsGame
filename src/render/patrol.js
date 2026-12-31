import { T, geo, mat } from './device.js';
import { mesh, group, shell, sidePanel, oval, piping, tube, bake } from './geometry.js';
import { graphic, lacquer } from './finishes.js';
import { PI } from '../config.js';

export function policeMark() {
  const map = graphic((c) => {
    c.fillStyle = '#111c2e';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#f4f8ff';
    c.textAlign = 'center';
    c.font = 'bold 58px sans-serif';
    c.fillText('H I G H W A Y', 256, 86, 403);
    c.font = 'italic 1000 229px sans-serif';
    c.fillText('POLICE', 248, 307, 458);
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 2; j++) if ((i + j) % 2) c.fillRect(32 * i, 356 + j * 64, 32, 64);
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.38, emissiveMap: map, emissive: 0x414765 });
}

export function patrolKit(frame, lean, paint, custom) {
  const spill = new T.PointLight(0x126eff, 0, 4.8);
  if (custom) {
    frame.add(custom.copy('PatrolCases'));
    const blue = custom.copy('StrobeBlue', { Strobe: mat.blue });
    const red = custom.copy('StrobeRed', { Strobe: mat.tail });
    lean.add(blue, red);
    return { lamps: [blue, red], spill };
  }
  const blue = lacquer(0x102445);
  const badge = policeMark();
  const { black, gunmetal, steel, rubber } = mat;
  const banks = [group(lean), group(lean)];
  function strobe(x, y, z, width, depth, phase) {
    const base = mesh(frame, geo.box, mat.glass, x, y, z);
    base.scale.set(width, 0.059, depth);
    const light = mesh(banks[phase], geo.box, phase ? mat.tail : mat.blue, x, y, z);
    light.scale.set(width + 0.004, 0.041, depth + 0.008);
  }
  // Wraparound engine guards, outboard hard cases and side strobes.
  for (const k of [-1, 1]) {
    sidePanel(frame, blue, k, [
      [-0.954, 0.02, 0.881, 0.929, 0.229],
      [-0.801, 0.083, 0.749, 1.073, 0.301, 0.023],
      [-0.644, 0.073, 0.739, 1.137, 0.319, 0.016],
      [-0.488, 0.036, 0.702, 1.069, 0.294]
    ]);
    tube(frame, steel, [k * 0.184, 0.741, -0.718], [k * 0.396, 0.741, -0.721], 0.016);
    oval(frame, black, k * 0.34, 0.804, -0.816, 0.068, 0.072, 0.068);
    oval(frame, mat.light, k * 0.34, 0.804, -0.87, 0.053, 0.056, 0.026);
    piping(
      frame,
      steel,
      [
        [k * 0.21, 0.632, -0.41],
        [k * 0.4, 0.637, -0.44],
        [k * 0.449, 0.582, -0.451],
        [k * 0.417, 0.362, -0.326],
        [k * 0.326, 0.29, -0.166],
        [k * 0.182, 0.26, 0.046]
      ],
      0.019
    );
    strobe(k * 0.368, 0.986, -0.787, 0.116, 0.091, k < 0 ? 1 : 0);
    sidePanel(frame, gunmetal, k, [
      [0.375, 0.097, 0.439, 0.683, 0.32],
      [0.484, 0.134, 0.422, 0.713, 0.326],
      [0.898, 0.133, 0.466, 0.768, 0.326],
      [1.056, 0.1, 0.517, 0.769, 0.329]
    ]);
    sidePanel(
      frame,
      paint,
      k,
      [
        [0.386, 0.077, 0.504, 0.772, 0.328],
        [0.459, 0.136, 0.485, 0.834, 0.333, 0.015],
        [0.51, 0.144, 0.476, 0.846, 0.331, 0.011],
        [0.94, 0.143, 0.523, 0.862, 0.332, 0.011],
        [1.047, 0.125, 0.562, 0.856, 0.333],
        [1.069, 0.114, 0.604, 0.827, 0.334]
      ],
      0.31
    );
    sidePanel(
      frame,
      blue,
      k,
      [
        [0.381, 0.091, 0.756, 0.822, 0.321],
        [0.453, 0.139, 0.771, 0.862, 0.336],
        [0.54, 0.154, 0.777, 0.899, 0.336],
        [0.963, 0.156, 0.797, 0.919, 0.334],
        [1.064, 0.115, 0.816, 0.884, 0.333]
      ],
      0.38
    );
    piping(
      frame,
      rubber,
      [
        [k * 0.474, 0.773, 0.47],
        [k * 0.486, 0.783, 0.72],
        [k * 0.479, 0.797, 0.954],
        [k * 0.433, 0.809, 1.055]
      ],
      0.008
    );
    piping(
      frame,
      steel,
      [
        [k * 0.196, 0.586, 0.325],
        [k * 0.478, 0.573, 0.345],
        [k * 0.489, 0.44, 0.463],
        [k * 0.482, 0.472, 0.949],
        [k * 0.204, 0.516, 1.051]
      ],
      0.014
    );
    for (let i = 0; i < 3; i++) {
      const chevron = mesh(frame, geo.box, i === 1 ? blue : mat.gold, k * (0.271 + 0.06 * i), 0.705, 1.071);
      chevron.scale.set(0.046, 0.102, 0.006);
      chevron.rotation.z = -k * 0.46;
    }
    const side = mesh(frame, geo.plane, badge, k * 0.483, 0.675, 0.728);
    side.rotation.y = (k * PI) / 2;
    side.scale.set(0.368, 0.161, 1);
    mesh(frame, geo.box, mat.lens, k * 0.336, 0.589, 1.062).scale.set(0.196, 0.035, 0.022);
    strobe(k * 0.366, 0.851, 1.053, 0.159, 0.064, k === 1 ? 1 : 0);
    strobe(k * 0.477, 0.847, 0.717, 0.033, 0.201, k === 1 ? 0 : 1);
    tube(frame, gunmetal, [k * 0.22, 0.874, 0.659], [k * 0.175, 1.032, 0.898], 0.021);
  }
  shell(
    frame,
    black,
    [
      [0.59, 0.185, 0.974, 1.157],
      [0.673, 0.241, 0.949, 1.224],
      [0.996, 0.246, 0.962, 1.209],
      [1.105, 0.206, 0.996, 1.188]
    ],
    0.3
  );
  shell(
    frame,
    paint,
    [
      [0.583, 0.182, 1.136, 1.203],
      [0.662, 0.251, 1.158, 1.241],
      [1.015, 0.249, 1.154, 1.231],
      [1.108, 0.209, 1.142, 1.194]
    ],
    0.36
  );
  mesh(frame, geo.plane, badge, 0, 1.074, 1.108).scale.set(0.313, 0.139, 1);
  for (let i = 0; i < 4; i++) strobe((i - 1.5) * 0.109, 1.249, 0.964, 0.096, 0.092, +(i > 1));
  tube(frame, black, [-0.188, 1.161, 0.732], [-0.207, 1.314, 0.763], 0.018);
  piping(
    frame,
    rubber,
    [
      [-0.207, 1.314, 0.763],
      [-0.211, 1.52, 0.815],
      [-0.212, 1.84, 0.941]
    ],
    0.005
  );
  for (const bank of banks) {
    bake(bank);
    bank.children[0].castShadow = false;
  }
  return { lamps: banks, spill };
}
