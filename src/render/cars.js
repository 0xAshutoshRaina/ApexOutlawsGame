import { geo, mat } from './device.js';
import { shell, tube, piping, oval } from './geometry.js';
import { PI, cos, sin } from '../config.js';
import { graphic, lacquer } from './finishes.js';

function sideFinish(paint, style) {
  const color = `#${paint.color.getHexString()}`;
  const map = graphic((c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 512, 512);
    const line = (path, stroke, width) => {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(new Path2D(path));
    };
    const ink = '#0b111a';
    const lower = c.createLinearGradient(0, 0, 0, 512);
    lower.addColorStop(0, '#ffffff26');
    lower.addColorStop(0.08, '#ffffff00');
    lower.addColorStop(0.24, '#03091d40');
    lower.addColorStop(0.67, '#fff3ed18');
    lower.addColorStop(1, '#020717a3');
    c.fillStyle = lower;
    c.fillRect(0, 0, 512, 512);
    line('M53 114Q257 133 458 81', '#ffffff42', 3);
    line('M53 119Q257 138 458 86', '#05051575', 4);
    line('M163 21L160 387Q159 418 172 417L325 417Q343 417 347 389L360 19', ink, 1.35);
    if (style !== 'gt') line('M262 10L260 415', ink, 1.3);
    if (style === 'gt') {
      c.fillStyle = ink;
      c.fill(new Path2D('M98 354L371 307 334 401 107 412Z'));
      c.fillStyle = '#f6f1d7';
      c.fill(new Path2D('M98 348L371 301 369 311 100 361Z'));
      for (let i = 0; i < 3; i++) c.fillRect(295 + i * 7, 337 - i, 4, 45);
    } else {
      line('M150 363L279 365 366 326', '#ffffff54', 5);
    }
  });
  return lacquer(0xffffff, map);
}

function bodyPanels(body, paint, wheelbase, style) {
  const utility = style === 'utility';
  const belt = utility ? 1.083 : 0.94;
  const sill = utility ? 0.237 : 0.165;
  const profile = [
    [-2.1, 0.827, sill + 0.042, belt - 0.203],
    [-2.07, 0.902, sill + 0.018, belt - 0.17],
    [-1.967, 0.96, sill, belt - 0.12],
    [-1.796, 0.997, sill, belt - 0.082]
  ];
  // Trace the wheel openings into the lower edge of the painted surface.
  for (const end of [-1, 1]) {
    const z = end * wheelbase;
    profile.push([z - 0.421, 1.005, sill, belt - 0.05]);
    for (let j = 0; j <= 18; j++) {
      const a = (PI * j) / 18;
      profile.push([
        z - 0.413 * cos(a),
        1.006 + 0.021 * sin(a),
        0.353 + 0.413 * sin(a),
        belt + 0.026 * sin(a) - 0.045 + 0.024 * end
      ]);
    }
    profile.push([z + 0.421, 1.005, sill, belt - 0.021]);
    if (end < 0) profile.push([-0.65, 0.987, sill, belt - 0.025], [0.35, 0.986, sill, belt + 0.005]);
    for (const k of [-1, 1]) {
      const edge = [];
      for (let j = 0; j <= 9; j++) {
        const a = (j * PI) / 9;
        edge.push([k * (1.008 + 0.019 * sin(a)), 0.348 + 0.413 * sin(a), z - 0.413 * cos(a)]);
      }
      piping(body, utility ? mat.gunmetal : paint, edge, utility ? 0.037 : 0.018);
    }
  }
  profile.push(
    [1.854, 0.989, sill + 0.011, belt + 0.018],
    [2.025, 0.975, sill + 0.068, belt - 0.004],
    [2.082, 0.941, sill + 0.11, belt - 0.035],
    [2.108, 0.878, sill + 0.138, belt - 0.063]
  );
  const bodySkin = shell(body, sideFinish(paint, style), profile, 0.32);
  const { position, uv } = bodySkin.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getZ(i) + 2.1) / 4.21, (position.getY(i) - sill) / (belt - sill));
  }
  shell(
    body,
    mat.black,
    [
      [-2.086, 0.884, sill - 0.02, 0.363],
      [-1.698, 0.856, sill - 0.014, 0.662],
      [1.61, 0.852, sill - 0.014, 0.668],
      [2.078, 0.912, sill + 0.047, 0.395]
    ],
    0.24
  );
  shell(
    body,
    paint,
    [
      [-2.06, 0.521, belt - 0.249, belt - 0.164],
      [-1.82, 0.57, belt - 0.19, belt - 0.094],
      [-1.49, 0.611, belt - 0.12, belt - 0.033],
      [-1.02, 0.706, belt - 0.111, belt + 0.01]
    ],
    0.54
  );
  for (const k of [-1, 1]) {
    piping(
      body,
      mat.carbon,
      [
        [k * 0.991, sill + 0.039, -0.911],
        [k * 1.012, sill + 0.006, -0.797],
        [k * 1.012, sill + 0.006, 0.79],
        [k * 0.99, sill + 0.034, 0.919]
      ],
      0.037
    );
  }
  return belt;
}

function cabin(body, part, paint, style, belt) {
  const utility = style === 'utility',
    gt = style === 'gt';
  const roof = utility ? 1.691 : gt ? 1.322 : 1.438;
  const back = utility ? 1.812 : gt ? 1.522 : 1.643;
  const end = utility ? 1.429 : gt ? 0.494 : 0.83;
  const front = gt ? -0.235 : -0.422;
  shell(
    body,
    mat.glass,
    [
      [-1.216, 0.832, belt - 0.094, belt + 0.032],
      [-1.091, 0.862, belt - 0.104, belt + 0.088],
      [front - 0.089, 0.814, belt - 0.088, roof - 0.077],
      [front + 0.049, 0.812, belt - 0.071, roof - 0.012],
      [end - 0.071, 0.822, belt - 0.035, roof - 0.017],
      [end + 0.072, 0.837, belt - 0.026, roof - 0.089],
      [back, 0.884, belt - 0.014, belt + 0.035]
    ],
    0.324
  );
  shell(
    body,
    utility ? mat.carbon : paint,
    [
      [front - 0.056, 0.66, roof - 0.068, roof - 0.031],
      [front + 0.09, 0.75, roof - 0.036, roof + 0.014],
      [0.176, 0.764, roof - 0.023, roof + 0.039],
      [end - 0.082, 0.755, roof - 0.043, roof + 0.004],
      [end + 0.05, 0.71, roof - 0.102, roof - 0.06]
    ],
    0.43
  );
  for (const k of [-1, 1]) {
    piping(
      body,
      paint,
      [
        [k * 0.866, belt - 0.024, -1.216],
        [k * 0.79, roof - 0.076, front - 0.062],
        [k * 0.76, roof - 0.01, front + 0.17],
        [k * 0.777, roof - 0.033, end - 0.04],
        [k * 0.884, belt + 0.006, back]
      ],
      0.042
    );
    piping(
      body,
      mat.gunmetal,
      [
        [k * 0.881, belt - 0.037, -1.214],
        [k * 0.877, belt - 0.037, -0.456],
        [k * 0.878, belt - 0.005, 0.727],
        [k * 0.889, belt + 0.006, back]
      ],
      0.024
    );
    tube(body, mat.rubber, [k * 0.84, belt - 0.012, 0.231], [k * 0.808, roof - 0.054, 0.125], 0.042);
    if (utility) {
      tube(body, paint, [k * 0.853, belt, 0.978], [k * 0.787, roof - 0.043, 0.997], 0.05);
      piping(
        body,
        mat.alloy,
        [
          [k * 0.607, roof - 0.01, front + 0.015],
          [k * 0.604, roof + 0.075, front + 0.26],
          [k * 0.611, roof + 0.076, end - 0.271],
          [k * 0.607, roof - 0.029, end]
        ],
        0.021
      );
    }
    for (const z of gt ? [0.573] : [-0.071, 0.627]) {
      part(mat.gunmetal, k * 0.978, belt - 0.197, z, 0.039, 0.031, 0.17);
      part(mat.chrome, k * 0.998, belt - 0.188, z, 0.009, 0.013, 0.137);
    }
    tube(body, mat.black, [k * 0.859, belt, -0.81], [k * 1.063, belt + 0.086, -0.741], 0.032);
    oval(body, paint, k * 1.055, belt + 0.093, -0.729, 0.143, 0.062, 0.069);
    oval(body, mat.visor, k * 1.062, belt + 0.096, -0.689, 0.13, 0.052, 0.038);
    tube(body, mat.light, [k * 1.11, belt + 0.085, -0.804], [k * 1.178, belt + 0.091, -0.774], 0.007);
  }
  if (gt) {
    for (const k of [-1, 1]) part(mat.gunmetal, k * 0.514, 1.051, 1.838, 0.042, 0.227, 0.106).rotation.x = 0.32;
    part(mat.carbon, 0, 1.164, 1.9, 1.94, 0.044, 0.234).rotation.x = -0.115;
    for (const k of [-1, 1]) part(mat.gunmetal, k * 0.958, 1.164, 1.9, 0.028, 0.12, 0.256);
  } else {
    part(mat.carbon, 0, utility ? roof - 0.069 : belt + 0.024, utility ? end + 0.11 : 1.971, 1.69, 0.045, 0.18);
  }
}

function nose(body, part, paint, utility, belt) {
  const { grille, chrome, light, black, amber, carbon, gunmetal } = mat;
  const y = belt - 0.293;
  shell(
    body,
    carbon,
    [
      [-2.179, 0.928, 0.159, 0.214],
      [-2.094, 0.997, 0.152, 0.237],
      [-1.827, 0.996, 0.16, 0.217]
    ],
    0.34
  );
  part(black, 0, y - 0.127, -2.103, 1.158, 0.328, 0.053);
  part(grille, 0, y - 0.132, -2.137, 1.06, 0.242, 0.019);
  if (utility) {
    for (let i = -4; i <= 4; i++) part(chrome, i * 0.115, y - 0.12, -2.153, 0.024, 0.239, 0.032);
  } else {
    for (let i = -1; i <= 1; i++) part(gunmetal, 0, y - 0.124 + i * 0.06, -2.152, 1.082, 0.011, 0.012);
  }
  for (const k of [-1, 1]) {
    const head = shell(
      body,
      black,
      [
        [-2.133, 0.219, y - 0.044, y + 0.045],
        [-2.1, 0.276, y - 0.065, y + 0.074],
        [-1.939, 0.195, y - 0.021, y + 0.074]
      ],
      0.46
    );
    head.position.x = k * 0.696;
    piping(
      body,
      light,
      [
        [k * 0.463, y + 0.031, -2.15],
        [k * 0.641, y + 0.053, -2.148],
        [k * 0.882, y + 0.06, -2.137],
        [k * 0.947, y + 0.08, -2.055]
      ],
      0.014
    );
    for (let j = 0; j < 3; j++)
      oval(body, light, k * (0.567 + 0.107 * j), y - 0.011, -2.137, 0.037, 0.021, 0.02, 0, geo.low);
    tube(body, amber, [k * 0.93, y + 0.046, -2.109], [k * 0.954, y - 0.017, -2.09], 0.012);
    part(grille, k * 0.797, 0.361, -2.112, 0.296, 0.203, 0.056);
    for (let i = 0; i < 3; i++) part(gunmetal, k * 0.794, 0.305 + i * 0.058, -2.148, 0.26, 0.018, 0.022);
    part(paint, k * 0.59, (y + 0.123) / 2, -2.126, 0.069, y - 0.258, 0.1).rotation.z = -k * 0.321;
    tube(body, chrome, [k * 0.524, y + 0.001, -2.145], [k * 0.074, y + 0.001, -2.145], 0.011);
    tube(body, chrome, [k * 0.068, y + 0.038, -2.157], [0, y - 0.022, -2.157], 0.014);
  }
}

function tail(body, part, paint, style, belt) {
  const { carbon, black, gunmetal, lens, tail: led, chrome } = mat;
  const y = belt - 0.138;
  part(black, 0, y, 2.109, 1.811, 0.151, 0.046);
  part(lens, 0, y, 2.134, 1.75, 0.103, 0.022);
  part(mat.running, 0, y + 0.027, 2.149, 1.649, 0.016, 0.018);
  part(paint, 0, y - 0.1, 2.104, 1.65, 0.044, 0.05);
  part(carbon, 0, 0.334, 2.088, 1.903, 0.185, 0.082);
  part(gunmetal, 0, 0.245, 2.092, 1.85, 0.043, 0.135);
  for (let i = -2; i <= 2; i++) part(black, i * 0.166, 0.309, 2.14, 0.031, 0.128, 0.1);
  for (const k of [-1, 1]) {
    if (style === 'gt') {
      for (let j = 0; j < 3; j++)
        tube(
          body,
          led,
          [k * (0.516 + j * 0.121), y - 0.046, 2.162],
          [k * (0.576 + j * 0.121), y + 0.046, 2.166],
          0.018
        );
    } else {
      piping(
        body,
        led,
        [
          [k * 0.46, y + 0.041, 2.16],
          [k * 0.872, y + 0.049, 2.16],
          [k * 0.864, y - 0.042, 2.157],
          [k * 0.622, y - 0.043, 2.158]
        ],
        0.016
      );
      if (style === 'utility') tube(body, led, [k * 0.873, y - 0.031, 2.143], [k * 0.905, y - 0.226, 2.087], 0.019);
    }
    tube(body, chrome, [k * 0.065, y + 0.031, 2.17], [0, y - 0.027, 2.17], 0.014);
    part(lens, k * 0.734, 0.469, 2.111, 0.274, 0.028, 0.032);
    const pipes = style === 'gt' ? [0.617, 0.778] : [0.728];
    for (const x of pipes) {
      tube(body, chrome, [k * x, 0.341, 2.118], [k * x, 0.341, 2.184], 0.076);
      tube(body, black, [k * x, 0.341, 2.18], [k * x, 0.341, 2.189], 0.061);
    }
  }
}

export function carBody(body, part, paint, style, wheelbase) {
  const utility = style === 'utility';
  const belt = bodyPanels(body, paint, wheelbase, style);
  cabin(body, part, paint, style, belt);
  nose(body, part, paint, utility, belt);
  tail(body, part, paint, style, belt);
}
