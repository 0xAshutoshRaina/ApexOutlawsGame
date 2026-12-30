import { T } from './device.js';
import { touch } from '../state.js';
import { mix, abs, sin, PI, clamp, randomSource, ROAD } from '../config.js';

function canvasMap(size, draw, color = true) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new T.CanvasTexture(canvas);
  if (color) tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
// Wrap each octave so the material tiles without discontinuities in its normals.
function fractal(n, rand, persistence) {
  const height = new Float32Array(n * n);
  let amplitude = 1;
  for (let res = 4; res <= n; res *= 2) {
    const field = Float32Array.from({ length: res * res }, () => rand() - 0.5);
    const sample = (x, y) => field[(y % res) * res + (x % res)];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * res) / n,
          v = (y * res) / n,
          a = Math.floor(u),
          b = Math.floor(v);
        const fx = (u - a) ** 2 * (3 - 2 * (u - a)),
          fy = (v - b) ** 2 * (3 - 2 * (v - b));
        const h = mix(
          mix(sample(a, b), sample(a + 1, b), fx),
          mix(sample(a, b + 1), sample(a + 1, b + 1), fx),
          fy
        );
        height[y * n + x] += h * amplitude;
      }
    amplitude *= persistence;
  }
  return height;
}
function pixels(n, fn, color = false) {
  return canvasMap(
    n,
    (c) => {
      const p = c.createImageData(n, n);
      for (let i = 0; i < n * n; i++) {
        p.data.set(fn(i), i * 4);
        p.data[i * 4 + 3] = 255;
      }
      c.putImageData(p, 0, 0);
    },
    color
  );
}
function roadWear(n, rand, height) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const c = canvas.getContext('2d');
  c.fillStyle = '#870000';
  for (let i = 0; i < 11; i++)
    c.fillRect(15 + rand() * (n - 151), 15 + rand() * (n - 135), 35 + rand() * 96, 23 + rand() * 91);
  c.strokeStyle = '#00ff00';
  for (let i = 0; i < 31; i++) {
    let x = rand() * n,
      y = rand() * n;
    const dx = rand() * 6 - 3,
      dy = rand() * 4 - 2;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 44; j++) {
      c.lineTo((x += dx + rand() * 8 - 4), (y += dy + rand() * 6 - 3));
      if (j % 15 === 0) {
        c.lineTo(x - 7, y + 7);
        c.lineTo(x + rand() * 30 - 22, y + rand() * 16 + 7);
        c.moveTo(x, y);
      }
    }
    c.lineWidth = 0.54 + rand() * 1.17;
    c.stroke();
  }
  const marks = c.getImageData(0, 0, n, n).data;
  const wear = new Float32Array(n * n);
  for (let i = 0; i < wear.length; i++) {
    const patch = marks[4 * i] / 255,
      crack = marks[4 * i + 1] / 255;
    const offset = abs((i % n) / n - 0.5) + 0.006 * sin((2 * PI * Math.floor(i / n)) / n);
    const wheelPath = abs(abs(offset - 0.25) * ROAD * 2 - 0.87);
    const rubber = Math.exp(-9 * wheelPath ** 2) * clamp(0.78 + height[i] * 0.45, 0, 1);
    wear[i] = patch * 0.36 + crack * 0.33 + rubber * 0.21;
    height[i] += patch * 0.25 - crack * 0.91 - rubber * 0.12;
  }
  return wear;
}
function surface(kind, base) {
  const road = kind === 'asphalt',
    n = (road ? 1024 : 512) / (touch ? 2 : 1),
    rand = randomSource(base[0]);
  const height = fractal(n, rand, road ? 0.89 : 0.81);
  const wear = road && roadWear(n, rand, height);
  const wet = road && fractal(n, rand, 0.63).map((h, i) => clamp(0.21 + h * 1.61 - height[i] * 0.091, 0, 1));
  if (kind === 'rock') {
    for (let i = 0; i < height.length; i++) {
      const v = Math.floor(i / n) / n;
      const stratum = 2 * PI * (v * 15 + 0.39 * sin((2 * PI * (i % n)) / n) + 0.21 * height[i]);
      height[i] += 0.14 * sin(stratum) - 0.27 * Math.max(0, sin(stratum * 2)) ** 9;
    }
  }
  const at = (i, x, y) => height[((Math.floor(i / n) + y + n) % n) * n + (((i % n) + x + n) % n)];
  const relief = pixels(n, (i) => {
    // Cavity occlusion, roughness and the stone aggregate share one packed texture.
    const rim = (at(i, -3, 0) + at(i, 3, 0) + at(i, 0, -3) + at(i, 0, 3)) * 0.25;
    return [
      clamp(255 - 188 * Math.max(0, rim - height[i]), 78, 255),
      road ? 234 - 210 * wet[i] : 255,
      road ? 128 + 52 * height[i] + 105 * (rand() - 0.5) : 0
    ];
  });
  const map = pixels(
    n,
    (i) => {
      const variation = height[i] * (road ? 13 : 36) + (rand() - 0.5) * 21;
      const shade = road ? 1 - wear[i] : 1;
      return base.map((channel) => (channel + variation) * shade);
    },
    true
  );
  const opts = { map, aoMap: relief, roughness: 1 };
  if (road) opts.roughnessMap = relief;
  if (road || kind === 'rock') {
    opts.normalMap = pixels(n, (i) => [
      128 + (at(i, -1, 0) - at(i, 1, 0)) * 102,
      128 + (at(i, 0, 1) - at(i, 0, -1)) * 102,
      245
    ]);
    opts.normalScale = new T.Vector2().setScalar(road ? 0.38 : 1.32);
  }
  return new T.MeshStandardMaterial(opts);
}
function fadedPaint() {
  const n = 128,
    rand = randomSource(94),
    grain = fractal(n, rand, 0.75);
  const alphaMap = pixels(n, (i) => {
    const edge = Math.min(i % n, n - 1 - (i % n)) / n;
    const chip = grain[i] + rand() * 0.38;
    return [0, clamp(190 + chip * 175, 0, 245) * clamp(edge * 11 + chip * 0.35, 0, 1), 0];
  });
  return new T.MeshStandardMaterial({
    color: 0xffedc7,
    alphaMap,
    transparent: true,
    depthWrite: false,
    roughness: 0.84
  });
}

function radialMap() {
  return canvasMap(128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.46, '#ffffffa0');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

export { fractal, pixels, canvasMap, surface, fadedPaint, radialMap };
