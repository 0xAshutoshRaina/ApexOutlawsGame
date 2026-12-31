import { T, mat, geo } from './device.js';
import { PI, sin } from '../config.js';
import { WEAPON_LENGTH } from '../race/rider-pose.js';
import { graphic, lacquer, hideFinish } from './finishes.js';
import { mesh, shell, sculpt, tube, oval, group, piping, bake, sidePanel } from './geometry.js';
import { bikeKit } from './player-assets.js';

// Endpoints are at -/+ 0.5 so the same fitted sleeves work through the entire reach.
function garment(profile, depth) {
  const shape = new T.LatheGeometry(
    profile.map(([y, r]) => new T.Vector2(r, y)),
    18
  );
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const folds = 0.01 * sin(9 * x + 4 * z + 12 * y) * (1 - 4 * y * y);
    p.setXYZ(i, x, y + folds, z * depth);
  }
  shape.computeVertexNormals();
  return shape;
}

export function riderGeometries() {
  if (bikeKit()) return {};
  return {
    sleeve: garment(
      [
        [-0.55, 0.76],
        [-0.39, 1],
        [-0.21, 0.98],
        [-0.07, 0.91],
        [0.13, 0.86],
        [0.18, 0.92],
        [0.217, 0.85],
        [0.33, 0.86],
        [0.41, 0.81],
        [0.54, 0.68]
      ],
      1.06
    ),
    forearm: garment(
      [
        [-0.54, 0.84],
        [-0.36, 1],
        [-0.27, 0.97],
        [-0.19, 1],
        [0.07, 0.87],
        [0.134, 0.81],
        [0.16, 0.89],
        [0.45, 0.71],
        [0.54, 0.66]
      ],
      1.03
    ),
    thigh: garment(
      [
        [-0.56, 0.81],
        [-0.424, 1.06],
        [-0.305, 1.04],
        [-0.24, 1.09],
        [0, 1],
        [0.24, 0.84],
        [0.32, 0.88],
        [0.355, 0.83],
        [0.54, 0.75]
      ],
      1.09
    ),
    shin: garment(
      [
        [-0.53, 0.84],
        [-0.384, 0.91],
        [-0.331, 1],
        [-0.266, 0.95],
        [-0.228, 0.99],
        [-0.124, 1],
        [0.112, 0.82],
        [0.32, 0.703],
        [0.528, 0.69]
      ],
      1.15
    )
  };
}

function helmetFinish({ hex, id, police, street }) {
  const map = graphic((c) => {
    const ink = police ? '#112449' : '#11141a';
    const accent = police ? '#4896da' : street ? '#f2dbb1' : '#f2eee6';
    c.fillStyle = street ? ink : hex;
    c.fillRect(0, 0, 512, 512);
    function paint(path, tint) {
      c.fillStyle = tint;
      c.fill(new Path2D(path));
    }
    if (street) {
      c.fillStyle = hex;
      c.fillRect(201, 0, 110, 512);
      for (const x of [181, 322]) c.fillRect(x, 0, 9, 512);
    } else {
      paint('M0 177 139 227 249 291 355 227 512 166V512H0Z', ink);
      paint('M0 231 143 257 246 318 375 248 512 216V239L378 271 246 333 140 280 0 260Z', accent);
      paint('M0 256 179 321 253 373 355 301 512 254V292L357 324 256 382 123 317 0 276Z', hex);
      if (id % 2 || police) {
        paint('M136 0H243L266 119 221 243 173 112Z', ink);
        paint('M154 0H196L231 122 220 203 209 131Z', accent);
        paint('M276 0H327L296 177 264 213Z', accent);
      } else {
        paint('M0 53 256 198 512 53V83L256 248 0 84Z', accent);
      }
    }
    c.fillStyle = ink;
    c.fillRect(0, 368, 512, 144);
    c.fillStyle = '#f6f5f0';
    c.textAlign = 'center';
    c.font = 'italic 1000 34px sans-serif';
    c.fillText(police ? 'POLICE' : 'VOLT', 256, 401);
    c.fillStyle = police ? '#4da7ff' : hex;
    c.fillRect(204, 412, 104, 5);
  });
  return lacquer(0xffffff, map);
}

function helmet(head, spec) {
  const { rubber, carbon, steel, gunmetal } = mat;
  const lid = sculpt(
    head,
    helmetFinish(spec),
    [
      [-0.202, 0.052, -0.112, -0.055],
      [-0.167, 0.108, -0.141, 0.053],
      [-0.111, 0.132, -0.149, 0.117],
      [-0.052, 0.145, -0.151, 0.148],
      [0.006, 0.15, -0.142, 0.159],
      [0.078, 0.143, -0.117, 0.15],
      [0.125, 0.124, -0.097, 0.125],
      [0.161, 0.088, -0.068, 0.084],
      [0.178, 0.038, -0.014, 0.052],
      [0.181, 0.009, 0, 0.021]
    ],
    0.855
  );
  const { uv, position } = lid.geometry.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 0.304, 0.49 + position.getY(i) / 0.328);
  shell(
    head,
    carbon,
    [
      [-0.21, 0.053, -0.117, -0.068],
      [-0.191, 0.085, -0.138, -0.062],
      [-0.164, 0.111, -0.139, -0.094],
      [-0.143, 0.103, -0.125, -0.108]
    ],
    0.52
  );
  sculpt(
    head,
    mat.shield,
    [
      [-0.199, 0.047, -0.046, 0.041],
      [-0.184, 0.092, -0.052, 0.063],
      [-0.148, 0.127, -0.044, 0.085],
      [-0.091, 0.149, -0.033, 0.078],
      [-0.034, 0.156, -0.013, 0.061],
      [0.018, 0.148, 0.003, 0.029]
    ],
    0.68
  );
  shell(head, rubber, [
    [-0.191, 0.052, -0.134, -0.115],
    [-0.118, 0.112, -0.154, -0.122],
    [-0.01, 0.124, -0.15, -0.119],
    [0.106, 0.113, -0.112, -0.082]
  ]);
  if (!spec.street) {
    shell(
      head,
      carbon,
      [
        [0.085, 0.131, 0.08, 0.105],
        [0.143, 0.119, 0.089, 0.111],
        [0.182, 0.088, 0.087, 0.099],
        [0.194, 0.062, 0.082, 0.09]
      ],
      0.45
    );
  }
  for (const k of [-1, 1]) {
    const pivot = [k * 0.154, 0.01, -0.02];
    tube(head, gunmetal, [k * 0.142, 0.01, -0.02], pivot, 0.023);
    tube(head, steel, pivot, [k * 0.157, 0.01, -0.02], 0.01);
    piping(
      head,
      rubber,
      [
        [k * 0.031, 0.056, -0.178],
        [k * 0.095, 0.076, -0.15],
        [k * 0.14, 0.067, -0.07],
        [k * 0.15, 0.011, -0.019]
      ],
      0.006
    );
    piping(
      head,
      carbon,
      [
        [k * 0.124, 0.047, 0.113],
        [k * 0.099, 0.03, 0.151],
        [k * 0.063, 0.028, 0.173]
      ],
      0.008
    );
    for (const y of [-0.087, -0.101])
      tube(head, rubber, [k * 0.005, y, -0.213], [k * 0.068, y, -0.201], 0.005);
    oval(head, rubber, k * 0.069, 0.141, 0.047, 0.017, 0.009, 0.032, 0.18, geo.low);
  }
  bake(head);
}

function jacketFinish({ hex, police, street, id }) {
  const map = graphic((c) => {
    c.scale(0.5, 1);
    const ink = police ? '#15243a' : street ? '#302723' : '#1b1c23';
    const accent = police ? '#c4deea' : hex;
    const white = '#ece7d9';
    c.fillStyle = ink;
    c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = '#b9b6b052';
    c.setLineDash([3, 3]);
    c.lineWidth = 1.5;
    for (let x = 236; x < 280; x += 28) c.strokeRect(x, 0, 9, 512);
    c.translate(512, 0);
    c.textAlign = 'center';
    function insert(path, color) {
      const panel = new Path2D(path);
      c.fillStyle = color;
      c.fill(panel);
      c.stroke(panel);
    }
    insert('M0 0H512V111L392 89 256 120 119 89 0 111Z', accent);
    for (const k of [-1, 1]) {
      c.save();
      c.translate(256, 0);
      c.scale(k, 1);
      insert('M272 108 151 112 111 224 123 330 166 437 263 411Z', police ? '#0f1827' : '#34343b');
      if (!street && !police) {
        insert('M273 95 143 108 79 245 134 375 126 272 180 158 267 164Z', hex);
        insert('M148 123 68 234 109 319 91 237Z', white);
      }
      for (let x = 14; x < 67; x += 8)
        for (let y = 244; y < 366; y += 8) {
          c.fillStyle = '#08090ed9';
          c.fillRect(x, y, 3, 4);
        }
      c.restore();
    }
    if (police) {
      c.fillStyle = '#d7e8de';
      c.fillRect(0, 279, 512, 24);
      c.font = '1000 69px sans-serif';
      c.fillText('POLICE', 256, 221, 268);
      c.font = 'bold 26px sans-serif';
      c.fillText('H I G H W A Y', 256, 257, 192);
    } else if (street) {
      c.lineWidth = 5;
      c.strokeStyle = accent;
      c.beginPath();
      c.arc(256, 221, 92, 0, 2 * PI);
      c.stroke();
      c.fillStyle = white;
      c.font = 'italic 1000 99px sans-serif';
      c.fillText(String(id).padStart(2, '0'), 256, 255);
    } else {
      c.fillStyle = white;
      c.font = 'italic 1000 58px sans-serif';
      c.fillText('APEX', 256, 183, 193);
      c.font = 'italic bold 19px sans-serif';
      c.fillText('R A C I N G   /   ' + String(id).padStart(2, '0'), 256, 211, 132);
      insert('M185 279 261 228 238 270 219 270 203 292ZM223 300 277 230 315 285 262 263Z', accent);
    }
    for (let i = 0; i < 6; i++) {
      const y = i * 11 + 367;
      const fold = c.createLinearGradient(0, y, 0, y + 11);
      fold.addColorStop(0, '#07080c');
      fold.addColorStop(0.38, '#3a3a40');
      fold.addColorStop(1, ink);
      c.fillStyle = fold;
      c.fillRect(138, y, 236, 11);
    }
    c.fillStyle = accent;
    c.fillRect(94, 447, 324, 7);
  });
  return hideFinish(0xffffff, map);
}

function jacket(body, trim, spec) {
  const coat = shell(
    body,
    jacketFinish(spec),
    [
      [-0.039, 0.156, -0.124, 0.117],
      [0.019, 0.173, -0.145, 0.124],
      [0.083, 0.178, -0.147, 0.122],
      [0.119, 0.17, -0.137, 0.119],
      [0.152, 0.164, -0.139, 0.115],
      [0.226, 0.174, -0.15, 0.119],
      [0.326, 0.202, -0.153, 0.139],
      [0.396, 0.227, -0.138, 0.135],
      [0.439, 0.224, -0.114, 0.117],
      [0.478, 0.164, -0.088, 0.1],
      [0.512, 0.091, -0.076, 0.083]
    ],
    0.81,
    44
  );
  coat.rotation.x = -PI / 2;
  const { position, uv } = coat.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getZ(i) + 0.039) / 0.551);
  const belt = shell(
    body,
    mat.black,
    [
      [0.007, 0.179, -0.15, 0.141],
      [0.027, 0.182, -0.152, 0.137],
      [0.061, 0.183, -0.151, 0.137]
    ],
    0.64
  );
  belt.rotation.x = -PI / 2;
  oval(body, mat.black, 0, 0.535, -0.015, 0.09, 0.117, 0.09);
  oval(body, mat.leather, 0, 0.493, 0, 0.129, 0.055, 0.117);
  for (const k of [-1, 1]) {
    piping(
      body,
      mat.rubber,
      [
        [k * 0.11, 0.069, 0.115],
        [k * 0.141, 0.201, 0.093],
        [k * 0.167, 0.331, 0.101],
        [k * 0.203, 0.413, 0.068]
      ],
      0.005
    );
    if (!spec.police && !spec.street)
      piping(
        body,
        trim,
        [
          [k * 0.073, 0.476, 0.059],
          [k * 0.155, 0.46, 0.064],
          [k * 0.2, 0.432, 0.057]
        ],
        0.018
      );
    if (spec.police) {
      sidePanel(body, mat.rubber, k, [
        [0.05, 0.046, 0.012, 0.078, 0.148],
        [0.121, 0.046, 0.015, 0.111, 0.155],
        [0.165, 0.04, 0.021, 0.088, 0.142]
      ]);
      oval(body, mat.steel, k * 0.145, 0.071, 0.167, 0.009, 0.008, 0.006, 0, geo.low);
    }
  }
  if (spec.police) {
    piping(
      body,
      mat.black,
      [
        [-0.126, 0.078, 0.161],
        [-0.187, 0.215, 0.119],
        [-0.179, 0.392, 0.107],
        [-0.151, 0.471, 0.005]
      ],
      0.011
    );
    mesh(body, geo.box, mat.gunmetal, -0.142, 0.447, 0.073).scale.set(0.06, 0.087, 0.041);
  }
  bake(body);
}

function hand(rider, k, trim) {
  const glove = group(rider);
  oval(glove, mat.leather, 0, 0.009, 0.022, 0.063, 0.048, 0.086);
  for (let i = 0; i < 4; i++) {
    const x = k * (0.043 - i * 0.028);
    const z = -0.044 - 0.008 * sin(i);
    oval(glove, mat.black, x, 0.018, z, 0.017, 0.028, 0.046, -0.17, geo.low);
    oval(glove, mat.leather, x, -0.016, z - 0.025, 0.015, 0.035, 0.018, 0.22, geo.low);
    oval(glove, mat.carbon, x, 0.052, -0.013, 0.016, 0.014, 0.026, -0.31, geo.low);
  }
  oval(glove, mat.black, -k * 0.058, -0.016, -0.009, 0.026, 0.026, 0.052, 0.42, geo.low);
  oval(glove, mat.carbon, 0, 0.051, 0.029, 0.053, 0.017, 0.047);
  piping(
    glove,
    trim,
    [
      [-0.05, 0.042, 0.048],
      [0, 0.068, 0.056],
      [0.05, 0.042, 0.048]
    ],
    0.006
  );
  bake(glove);
  return glove;
}

function boot(rider, k, trim) {
  const shoe = group(rider);
  shell(
    shoe,
    mat.black,
    [
      [-0.186, 0.035, -0.043, -0.012],
      [-0.157, 0.061, -0.052, 0.016],
      [-0.078, 0.066, -0.052, 0.036],
      [-0.025, 0.064, -0.053, 0.098],
      [0.016, 0.068, -0.053, 0.122],
      [0.067, 0.066, -0.051, 0.095],
      [0.093, 0.047, -0.052, 0.024]
    ],
    0.56,
    18
  );
  shell(
    shoe,
    mat.rubber,
    [
      [-0.189, 0.042, -0.063, -0.039],
      [-0.147, 0.067, -0.072, -0.042],
      [-0.035, 0.068, -0.069, -0.046],
      [0.013, 0.07, -0.081, -0.042],
      [0.095, 0.056, -0.082, -0.047]
    ],
    0.4,
    16
  );
  sidePanel(shoe, mat.carbon, k, [
    [-0.095, 0.009, -0.033, 0.023, 0.056],
    [0, 0.012, -0.023, 0.089, 0.061],
    [0.078, 0.01, -0.042, 0.041, 0.054]
  ]);
  tube(shoe, mat.gunmetal, [k * 0.057, 0.037, 0], [k * 0.076, 0.037, 0], 0.026);
  piping(
    shoe,
    trim,
    [
      [k * 0.068, 0.02, -0.068],
      [k * 0.07, -0.007, 0.029],
      [k * 0.049, -0.017, 0.089],
      [0, -0.013, 0.098]
    ],
    0.008
  );
  bake(shoe);
  return shoe;
}

function fittedLimb(rider, k, spec, custom) {
  const { copy, suit } = custom;
  const bones = custom.limbs();
  const joint = (material, x, y, z) => {
    const part = copy('Joint', { Leather: material });
    part.scale.set(x, y, z);
    return part;
  };
  const shoulder = joint(spec.street ? mat.leather : suit, 0.088, 0.096, 0.106);
  const elbow = joint(mat.black, 0.076, 0.08, 0.079);
  const hip = joint(mat.leather, 0.107, 0.104, 0.115);
  const knee = joint(mat.black, 0.085, 0.088, 0.091);
  const armor = copy('ShoulderGuard');
  const pad = copy('KneeSlider');
  const glove = copy('Glove');
  const shoe = copy('Boot');
  armor.scale.x = glove.scale.x = shoe.scale.x = k;
  // Bands inherit the IK stretch. Their range along each normalized limb is fixed.
  function strap(bone, start, end, radius, material) {
    const band = copy('Strap', { Suit: material });
    band.scale.set(radius, end - start, radius);
    band.position.y = (start + end - 1) / 2;
    bone.add(band);
    return band;
  }
  const band = strap(
    bones[0],
    0.37,
    spec.police ? 0.51 : 0.446,
    0.098 / 0.092,
    spec.street ? suit : mat.white
  );
  const cuff = strap(bones[1], 0.64, 0.756, 0.073 / 0.076, suit);
  const shin = strap(bones[3], 0.28, 0.34, 0.094 / 0.079, spec.police ? mat.gunmetal : suit);
  rider.add(...bones, shoulder, armor, elbow, hip, knee, pad, glove, shoe);
  return { k, bones, shoulder, armor, elbow, cuff, band, hip, knee, pad, shin, glove, shoe };
}

export function riderRig(root, spec, custom) {
  const pilot = group(root),
    body = group(pilot),
    rider = group(pilot);
  const trim = custom ? custom.suit : hideFinish(spec.police ? 0x243957 : spec.color);
  let sleeve;
  if (custom) body.add(custom.torso);
  else {
    sleeve = mat.garment.clone();
    sleeve.color.copy(spec.street ? mat.garment.color : trim.color);
    jacket(body, trim, spec);
  }
  const head = group(body);
  head.position.set(0, 0.657, -0.061);
  if (custom) head.add(custom.helmet);
  else helmet(head, spec);
  const footShadow = mesh(root, geo.plane, mat.shadow);
  footShadow.rotation.x = -PI / 2;
  footShadow.visible = false;
  const limbs = [];
  for (const k of [-1, 1]) {
    if (custom) {
      limbs.push(fittedLimb(rider, k, spec, custom));
      continue;
    }
    const upper = spec.street ? mat.leather : trim;
    const bones = [
      mesh(rider, geo.sleeve, sleeve),
      mesh(rider, geo.forearm, mat.garment),
      mesh(rider, geo.thigh, mat.garment),
      mesh(rider, geo.shin, mat.black)
    ];
    const shoulder = oval(rider, upper, 0, 0, 0, 0.088, 0.096, 0.106);
    const armor = oval(rider, mat.carbon, 0, 0, 0, 0.041, 0.079, 0.094);
    const elbow = oval(rider, mat.black, 0, 0, 0, 0.076, 0.08, 0.079, 0, geo.low);
    const cuff = mesh(rider, geo.pipe, trim);
    const band = mesh(rider, geo.pipe, spec.street ? trim : mat.white);
    const hip = oval(rider, mat.leather, 0, 0, 0, 0.107, 0.104, 0.115, 0, geo.low);
    const knee = oval(rider, mat.black, 0, 0, 0, 0.085, 0.088, 0.091);
    const pad = oval(rider, mat.carbon, 0, 0, 0, 0.067, 0.096, 0.039);
    const shin = mesh(rider, geo.pipe, spec.police ? mat.gunmetal : trim);
    const glove = hand(rider, k, trim),
      shoe = boot(rider, k, trim);
    for (const m of bones) m.castShadow = m.receiveShadow = true;
    limbs.push({ k, bones, shoulder, armor, elbow, cuff, band, hip, knee, pad, shin, glove, shoe });
  }
  const weapon = new T.InstancedMesh(custom ? custom.link : geo.link, mat.steel, 16);
  weapon.instanceMatrix.setUsage(T.DynamicDrawUsage);
  weapon.frustumCulled = false;
  rider.add(weapon);
  const club = custom ? custom.copy('Club') : group(rider);
  if (custom) rider.add(club);
  else {
    tube(club, mat.black, [-0.08, 0, 0], [0.19, 0, 0], 0.032);
    tube(club, mat.gold, [0.19, 0, 0], [0.72, 0, 0], 0.052);
    tube(club, mat.steel, [0.68, 0, 0], [WEAPON_LENGTH.Club, 0, 0], 0.056);
    bake(club);
  }
  return { rider: pilot, extremities: rider, body, head, footShadow, limbs, weapon, club };
}
