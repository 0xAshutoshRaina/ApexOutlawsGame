import { T, mat, geo } from './device.js';
import { mesh, shell, piping, tube, oval } from './geometry.js';
import { graphic } from './finishes.js';
import { PI } from '../config.js';

export function freightLivery(index) {
  const [name, sub, base, stripe] = [
    ['NORTHLINE', 'REFRIGERATED TRANSPORT', '#182741', '#36c6c4'],
    ['OCTANE', 'MOTORSPORT LOGISTICS', '#24212b', '#ff7929'],
    ['SUMMIT', 'PACIFIC FREIGHT CO.', '#063b43', '#cce350']
  ][index / 3];
  const map = graphic((c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = stripe;
    c.fill(new Path2D('M0 0H192L0 227ZM512 242V512H289Z'));
    c.fillStyle = '#faf3dd';
    c.fill(new Path2D('M0 247L209 0H220L0 260ZM512 220L267 512H253L512 202Z'));
    c.textAlign = 'center';
    c.font = 'italic 1000 112px sans-serif';
    c.fillText(name, 256, 278, 447);
    c.fillStyle = stripe;
    c.font = 'bold 28px sans-serif';
    c.fillText(sub, 256, 323, 313);
    c.fillStyle = '#ffffff26';
    for (let i = 0; i < 512; i += 16) c.fillRect(i, 0, 1, 512);
    c.fillStyle = '#0610204a';
    for (let i = 0; i < 512; i += 16) c.fillRect(i + 1, 0, 2, 512);
  });
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.38,
    metalness: 0.15,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.14
  });
}

function box(body, part, index) {
  const { alloy, gunmetal, chrome, white, black, amber } = mat;
  const wrap = freightLivery(index);
  part(white, 0, 1.976, 0.79, 2.147, 2.24, 3.816);
  for (const k of [-1, 1]) {
    const wall = mesh(body, geo.plane, wrap, k * 1.078, 1.98, 0.79);
    wall.rotation.y = (k * PI) / 2;
    wall.scale.set(3.81, 2.171, 1);
    for (const y of [0.846, 3.104]) part(alloy, k * 1.076, y, 0.79, 0.065, 0.103, 3.863);
    for (const z of [-1.09, 2.697]) part(alloy, k * 1.073, 1.964, z, 0.082, 2.219, 0.082);
    for (let j = 0; j < 12; j++) {
      part(j % 2 ? white : mat.lens, k * 1.114, 0.841, -0.951 + j * 0.314, 0.009, 0.064, 0.306);
      if (j % 4 === 0) part(amber, k * 1.119, 0.914, -0.951 + j * 0.314, 0.014, 0.041, 0.146);
    }
    part(gunmetal, k * 0.53, 1.967, 2.704, 1.037, 2.214, 0.024);
    part(white, k * 0.53, 1.961, 2.72, 0.986, 2.165, 0.022);
    part(chrome, k * 0.213, 1.955, 2.767, 0.043, 2.118, 0.035);
    for (let row = 0; row < 4; row++) {
      const y = 1.143 + row * 0.547;
      part(alloy, k * 0.213, y, 2.781, 0.116, 0.059, 0.035);
      part(alloy, k * 0.926, y, 2.764, 0.201, 0.076, 0.045);
      part(gunmetal, k * 1.018, y, 2.779, 0.054, 0.105, 0.045);
    }
    const sign = mesh(body, geo.plane, wrap, 0, 2.24, 2.737);
    sign.scale.set(2.032, 1.161, 1);
    part(gunmetal, 0, 2.24, 2.743, 0.034, 1.19, 0.011);
    part(black, k * 0.33, 1.457, 2.803, 0.301, 0.057, 0.038);
    part(amber, k * 0.94, 3.089, 2.763, 0.105, 0.055, 0.035);
    part(black, k * 0.902, 0.28, 2.271, 0.353, 0.399, 0.046);
  }
  part(alloy, 0, 3.076, 2.737, 2.094, 0.113, 0.059);
  part(gunmetal, 0, 0.824, 2.738, 2.141, 0.152, 0.079);
  for (let i = -5; i <= 5; i++) part(i % 2 ? mat.lens : white, i * 0.189, 0.823, 2.783, 0.183, 0.081, 0.013);
}

function cab(body, part, paint) {
  const { black, gunmetal, glass, chrome, amber, light, grille } = mat;
  shell(
    body,
    paint,
    [
      [-2.721, 0.89, 0.481, 1.422],
      [-2.664, 0.997, 0.415, 1.461],
      [-2.49, 1.025, 0.391, 1.483],
      [-2.217, 1.027, 0.814, 1.471],
      [-1.452, 1.03, 0.822, 1.448],
      [-1.212, 0.963, 0.511, 1.439]
    ],
    0.23
  );
  shell(
    body,
    glass,
    [
      [-2.708, 0.906, 1.416, 1.468],
      [-2.553, 0.973, 1.417, 2.266],
      [-2.44, 0.998, 1.378, 2.315],
      [-1.341, 1.008, 1.369, 2.324],
      [-1.216, 0.927, 1.371, 2.257]
    ],
    0.25
  );
  shell(
    body,
    paint,
    [
      [-2.632, 0.936, 2.222, 2.363],
      [-2.49, 1.015, 2.235, 2.483],
      [-2.201, 1.032, 2.238, 2.658],
      [-1.664, 1.048, 2.23, 2.998],
      [-1.377, 1.049, 2.21, 3.054],
      [-1.146, 1.02, 2.22, 3.076]
    ],
    0.28
  );
  part(black, 0, 2.248, -2.633, 2.004, 0.046, 0.12);
  part(black, 0, 1.418, -2.703, 1.911, 0.117, 0.066);
  part(grille, 0, 1.037, -2.728, 1.545, 0.617, 0.037);
  for (let i = 0; i < 5; i++) part(gunmetal, 0, 0.821 + i * 0.113, -2.757, 1.494, 0.04, 0.032);
  for (let i = -2; i <= 2; i++) part(amber, i * 0.301, 2.316, -2.639, 0.118, 0.044, 0.029);
  for (const k of [-1, 1]) {
    tube(body, paint, [k * 0.949, 1.349, -2.646], [k * 0.952, 2.273, -2.518], 0.052);
    tube(body, paint, [k * 0.986, 1.3, -1.337], [k * 0.983, 2.34, -1.342], 0.084);
    tube(body, black, [k * 0.64, 1.478, -2.709], [k * 0.43, 1.588, -2.686], 0.018);
    tube(body, black, [k * 0.754, 1.568, -2.7], [k * 0.115, 1.635, -2.68], 0.013);
    piping(
      body,
      black,
      [
        [k * 0.94, 2.199, -2.457],
        [k * 1.243, 2.127, -2.422],
        [k * 1.251, 1.634, -2.416],
        [k * 0.944, 1.498, -2.391]
      ],
      0.028
    );
    oval(body, black, k * 1.235, 1.886, -2.414, 0.119, 0.278, 0.09);
    oval(body, glass, k * 1.237, 1.89, -2.348, 0.11, 0.253, 0.059);
    part(gunmetal, k * 1.036, 1.19, -1.554, 0.036, 0.083, 0.239);
    part(amber, k * 1.041, 0.982, -2.16, 0.042, 0.061, 0.161);
    tube(body, chrome, [k * 0.762, 1.203, -2.767], [k * 0.118, 1.203, -2.767], 0.027);
    tube(body, chrome, [k * 0.148, 1.246, -2.776], [0, 1.124, -2.776], 0.019);
    part(black, k * 0.778, 0.586, -2.733, 0.463, 0.219, 0.075);
    part(light, k * 0.749, 0.652, -2.778, 0.356, 0.027, 0.035);
    part(amber, k * 0.965, 0.572, -2.777, 0.031, 0.155, 0.029);
    for (let j = 0; j < 3; j++)
      oval(body, light, k * (0.623 + j * 0.111), 0.554, -2.775, 0.038, 0.036, 0.019, 0, geo.low);
  }
  part(gunmetal, 0, 0.356, -2.668, 2.09, 0.145, 0.177);
}

export function freightBody(body, part, paint, index) {
  const { steel, black, tail, amber, white } = mat;
  part(black, 0, 0.598, 0, 1.753, 0.41, 5.242);
  cab(body, part, paint);
  box(body, part, index);
  for (const k of [-1, 1]) {
    part(steel, k * 0.958, 0.553, 0.054, 0.216, 0.426, 1.874);
    for (const z of [-0.589, 0.672]) part(black, k * 1.076, 0.553, z, 0.042, 0.456, 0.093);
    part(black, k * 0.733, 0.559, 2.724, 0.589, 0.22, 0.089);
    for (let j = 0; j < 3; j++)
      part([tail, white, amber][j], k * (0.554 + 0.173 * j), 0.556, 2.777, 0.145, 0.115, 0.019);
    part(steel, k * 0.769, 0.363, 2.725, 0.146, 0.338, 0.094);
  }
  part(steel, 0, 0.24, 2.734, 2.159, 0.137, 0.133);
}
