import { T, mat, geo } from './device.js';
import { touch } from '../state.js';
import { canvasMap, fractal, pixels } from './textures.js';
import { mesh, standard } from './geometry.js';
import { randomSource, PI } from '../config.js';

export function lacquer(color, map = null) {
  return new T.MeshPhysicalMaterial({
    color,
    map,
    metalness: 0.49,
    roughness: 0.225,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  });
}

export function hideFinish(color, map = null, grain = mat.leather.bumpMap) {
  return new T.MeshPhysicalMaterial({
    color,
    map,
    bumpMap: grain,
    bumpScale: 0.0027,
    roughnessMap: grain,
    roughness: 0.85,
    sheen: 0.27,
    sheenRoughness: 0.69,
    sheenColor: 0x9995a0
  });
}

// Small-scale surface detail is shared across the entire field.
export function vehicleFinishes() {
  const rand = randomSource(91);
  const machining = canvasMap(
    256,
    (c, n) => {
      for (let y = 0; y < n; y++) {
        const level = Math.floor(124 + rand() * 109);
        c.fillStyle = `rgb(${level},${level},${level})`;
        c.fillRect(0, y, n, 1);
      }
      for (let i = 0; i < 340; i++) {
        c.fillStyle = rand() > 0.5 ? '#ffffff43' : '#271d164f';
        c.fillRect(rand() * n, rand() * n, 4 + rand() * 101, 1);
      }
    },
    false
  );
  machining.repeat.set(1, 1.8);
  const machined = {
    metalness: 0.86,
    roughness: 0.37,
    roughnessMap: machining,
    bumpMap: machining,
    bumpScale: 0.00035,
    anisotropy: 0.44,
    anisotropyRotation: PI / 2
  };
  const brushed = canvasMap(256, (c) => {
    const grain = randomSource(711);
    const heat = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of [
      [0, '#657fa9'],
      [0.055, '#82678a'],
      [0.16, '#c5956c'],
      [0.34, '#cebc9e'],
      [0.82, '#d2d5d6'],
      [1, '#a28a7a']
    ])
      heat.addColorStop(at, color);
    c.fillStyle = heat;
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      c.fillStyle = `rgba(47,38,34,${grain() * 0.18})`;
      c.fillRect(0, y, 256, 1);
    }
  });
  brushed.wrapT = T.ClampToEdgeWrapping;
  const weave = canvasMap(256, (c) => {
    c.fillStyle = '#282c35';
    c.fillRect(0, 0, 256, 256);
    const thread = c.createLinearGradient(0, 0, 0, 8);
    thread.addColorStop(0, '#151821');
    thread.addColorStop(0.48, '#545967');
    thread.addColorStop(1, '#252831');
    for (let y = 0; y < 32; y++)
      for (let x = -1; x < 17; x++) {
        c.save();
        c.translate(x * 16 + (y % 2) * 8, y * 8);
        c.fillStyle = thread;
        c.fillRect(0, 0, 15, 7);
        c.restore();
      }
  });
  weave.repeat.set(4, 3);
  weave.rotation = PI * 0.25;
  const pores = fractal(256, rand, 0.94);
  const hide = pixels(256, (i) => {
    const level = 164 + pores[i] * 52 + (rand() - 0.5) * 53;
    return [level, level, level];
  });
  hide.repeat.set(2, 1.5);
  const panels = canvasMap(256, (c) => {
    const leather = c.createLinearGradient(0, 0, 0, 256);
    for (const [y, tone] of [
      [0, '#828282'],
      [0.22, '#dedede'],
      [0.61, '#f6f6f6'],
      [1, '#8c8c8c']
    ])
      leather.addColorStop(y, tone);
    c.fillStyle = leather;
    c.fillRect(0, 0, 256, 256);
    for (const x of [0, 128]) {
      c.fillStyle = '#505050';
      c.fill(new Path2D(`M${x} 0h64l-13 71 -6 141 18 44h-63Z`));
      c.setLineDash([3, 3]);
      c.strokeStyle = '#b2b2b2';
      c.stroke(new Path2D(`M${x + 57} 0l-12 71 -6 141 17 44`));
      for (let i = 0; i < 9; i++) {
        const y = 72 + i * 11;
        c.fillStyle = '#272727';
        c.fillRect(x + 4, y, 31, 6);
        c.fillStyle = '#858585';
        c.fillRect(x + 4, y, 31, 2);
      }
    }
  });
  const grille = canvasMap(256, (c) => {
    c.fillStyle = '#06080b';
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#52555a';
    c.lineWidth = 2;
    for (let row = -1; row <= 16; row++)
      for (let col = -1; col <= 16; col++) {
        const x = col * 16 + (row % 2) * 8,
          y = row * 16;
        c.beginPath();
        for (let i = 0; i < 6; i++) c.lineTo(x + 9 * Math.sin((PI * i) / 3), y + 10 * Math.cos((PI * i) / 3));
        c.closePath();
        c.stroke();
      }
  });
  grille.repeat.set(3, 1);
  return {
    carbon: new T.MeshPhysicalMaterial({
      map: weave,
      metalness: 0.32,
      roughness: 0.34,
      clearcoat: 1,
      clearcoatRoughness: 0.16
    }),
    leather: hideFinish(0x23242b, null, hide),
    garment: hideFinish(0x32343e, panels, hide),
    bronze: standard(0xaf8053, 0.275, 0.8),
    steel: new T.MeshPhysicalMaterial({ ...machined, color: 0xd2d4d9 }),
    titanium: new T.MeshPhysicalMaterial({ ...machined, map: brushed, anisotropy: 0.62 }),
    bore: standard(0x020205, 0.98),
    mirror: standard(0x191b22, 0.33, 0.42),
    shield: new T.MeshPhysicalMaterial({
      color: 0x2b445d,
      metalness: 0.67,
      roughness: 0.105,
      clearcoat: 1,
      clearcoatRoughness: 0.046,
      iridescence: 0.32,
      iridescenceIOR: 1.36
    }),
    gunmetal: standard(0x424854, 0.29, 0.75),
    chrome: standard(0xeaf2fc, 0.17, 0.93),
    alloy: new T.MeshStandardMaterial({
      color: 0xb8bac0,
      roughnessMap: machining,
      roughness: 0.48,
      metalness: 0.79
    }),
    rubber: standard(0x14151a, 0.93),
    glass: new T.MeshPhysicalMaterial({
      color: 0x101c30,
      roughness: 0.11,
      metalness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.055
    }),
    tintedScreen: new T.MeshPhysicalMaterial({
      color: 0x101e31,
      transparent: true,
      opacity: 0.68,
      side: T.DoubleSide,
      depthWrite: false,
      roughness: 0.13,
      metalness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.1
    }),
    grille: new T.MeshStandardMaterial({ map: grille, bumpMap: grille, bumpScale: 0.002, roughness: 0.52 }),
    lens: standard(0x471021, 0.18, 0.41)
  };
}

export function graphic(draw, size = 512) {
  const resolution = touch ? Math.min(size, 256) : size;
  const map = canvasMap(resolution, (c) => {
    c.scale(resolution / size, resolution / size);
    draw(c, size);
  });
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
  return map;
}

export function plateMaterial(text, dark = false) {
  const map = graphic((c) => {
    c.fillStyle = dark ? '#111620' : '#f1eddd';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = dark ? '#ff5326' : '#15253c';
    c.fillRect(0, 0, 256, 47);
    c.fillStyle = '#fff8e3';
    c.textAlign = 'center';
    c.font = '900 39px sans-serif';
    c.fillText('PACIFIC', 128, 38);
    c.fillStyle = dark ? '#fff8dc' : '#111927';
    c.font = '900 166px sans-serif';
    c.fillText(text, 128, 213, 225);
    for (const x of [10, 246]) {
      c.fillStyle = '#767980';
      c.beginPath();
      c.arc(x, 66, 5, 0, 2 * PI);
      c.fill();
    }
  }, 256);
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.31,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.22
  });
}

export function roadGlow(parent, color, z, width, length, opacity) {
  const glow = mesh(
    parent,
    geo.plane,
    new T.MeshBasicMaterial({
      map: mat.soft,
      color,
      opacity,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending
    }),
    0,
    0.033,
    z
  );
  glow.rotation.x = -PI / 2;
  glow.scale.set(width, length, 1);
  return glow;
}

// A tinted horizon and light strips put readable, moving highlights on curved metal and glass.
export function reflectionStudio(studio, night) {
  const floor = mesh(
    studio,
    geo.plane,
    new T.MeshBasicMaterial({ color: night ? 0x0b0d1e : 0x262331 }),
    0,
    -1.2
  );
  floor.rotation.x = -PI / 2;
  floor.scale.setScalar(48);
  const white = new T.MeshBasicMaterial({ color: new T.Color(0xecf6ff).multiplyScalar(night ? 2.8 : 4) });
  const warm = new T.MeshBasicMaterial({ color: new T.Color(night ? 0xff238b : 0xffbb75).multiplyScalar(3) });
  const dark = new T.MeshBasicMaterial({ color: night ? 0x141127 : 0x303041 });
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    const x = Math.cos(a),
      z = Math.sin(a);
    const wall = mesh(studio, geo.plane, dark, x * 8, -0.7, z * 8);
    wall.scale.set(4.45, 2.6 + Math.sin(i * 7) * 0.86, 1);
    wall.lookAt(0, -0.7, 0);
    if (i % 3 !== 1) {
      const strip = mesh(studio, geo.plane, i % 3 ? white : warm, x * 7, 1.5 + (i % 3) * 0.68, z * 7);
      strip.scale.set(3.34, 0.48, 1);
      strip.lookAt(0, 0, 0);
    }
  }
  for (const k of [-1, 1]) {
    const softbox = mesh(studio, geo.plane, white, k * 3, 5, 0);
    softbox.scale.set(1.26, 6.5, 1);
    softbox.lookAt(0, 0, 0);
  }
  return () => {
    for (const material of [floor.material, white, warm, dark]) material.dispose();
  };
}
