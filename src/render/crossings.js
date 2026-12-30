import { T, geo } from './device.js';
import { hot, roadPoint, standard } from './geometry.js';
import { hill, heading } from '../tracks.js';
import { VERGE, ROAD } from '../config.js';

export function createCrossings() {
  const iron = standard(0x423e49, 0.47, 0.57);
  const steel = standard(0xc64225, 0.37, 0.46);
  const teal = standard(0x327373, 0.39, 0.45);
  const timber = standard(0x76412e, 0.88);
  const concrete = standard(0x959093);
  const lamp = hot(0xffcd77, 3.5);
  const neon = hot(0x44e6ff, 4);
  const dummy = new T.Object3D();

  return function crossing(chunk, begin, biome, span, addArches) {
    const { start, end, variant } = span;
    const city = biome === 'city',
      forest = biome === 'forest';
    const covered = city || biome === 'alpine' ? variant !== 1 : forest && variant === 2;
    const main = city ? iron : forest ? timber : covered ? concrete : variant === 1 ? teal : steel;
    const batches = new Map();
    // Anchor both ends to the road, even when the span runs over a banked crest.
    function beam(material, a, b, width, height = width, overlap = 0.04) {
      dummy.position.lerpVectors(a, b, 0.5);
      dummy.lookAt(b);
      dummy.scale.set(width, height, a.distanceTo(b) + overlap);
      dummy.updateMatrix();
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push(dummy.matrix.clone());
    }
    function at(s, x, y) {
      const p = roadPoint(s, x);
      p.y = hill(s) + y;
      return p;
    }

    if (biome === 'desert') {
      const rocks = [];
      const arches = variant === 1 ? [(start + end) / 2] : [start + 8, end - 8];
      for (const d of arches) {
        const foot = VERGE + 5.2;
        for (let i = -6; i <= 6; i++) {
          const x = (i * foot) / 6;
          const top = 11.2 + 1.8 * variant - 3.6 * (x / foot) ** 2;
          rocks.push([begin + d + Math.sin(i), x, top, 3.4, 4.6 + Math.sin(i * 7), 5, heading(begin + d)]);
        }
        for (const k of [-1, 1])
          rocks.push([begin + d, k * foot, 4, 4, 15 + variant * 3, 6.5, heading(begin + d)]);
      }
      addArches(rocks);
      return;
    }

    const bays = Math.round((end - start) / (covered ? 6.5 : 9.7));
    const length = (end - start) / bays;
    const roof = (covered ? 6.65 : 8) + 0.55 * variant;
    const arch = (i) => 1 + (roof + 3.5) * Math.sin((Math.PI * i) / bays);
    for (let i = 0; i <= bays; i++) {
      const s = begin + start + i * length;
      const next = s + length;
      beam(main, at(s, -VERGE, roof), at(s, VERGE, roof), 0.46, 0.48);
      if (covered) {
        beam(city ? neon : lamp, at(s, -ROAD, roof - 0.26), at(s, ROAD, roof - 0.26), 0.14, 0.06);
        if (i < bays)
          beam(concrete, at(s, 0, roof + 0.38), at(next, 0, roof + 0.38), VERGE * 2 + 1, 0.38, 1.25);
      } else if (variant !== 1) {
        beam(main, at(s, -VERGE, roof + 0.9), at(s, VERGE, roof + 0.9), 0.28);
        for (let j = 0; j < 10; j++) {
          const x = VERGE * (j / 5 - 1);
          beam(
            main,
            at(s, x, roof + (j % 2 ? 0 : 0.9)),
            at(s, x + VERGE / 5, roof + (j % 2 ? 0.9 : 0)),
            0.14
          );
        }
      }
      for (const k of [-1, 1]) {
        const x = k * VERGE;
        beam(concrete, at(s, x, -1.3), at(s, x, 1.3), 0.95, 1.1);
        beam(main, at(s, x, 1.3), at(s, x, roof + (covered ? 0.36 : 1)), 0.53, 0.62);
        beam(main, at(s, x, roof - 2.75), at(s, k * ROAD, roof), 0.32);
        beam(city ? neon : lamp, at(s, x - k * 0.31, 1.58), at(s, x - k * 0.31, 2.37), 0.09, 0.15);
        for (const h of [1.38, roof - 2.72, roof - 0.32]) {
          beam(iron, at(s, x, h - 0.08), at(s, x, h + 0.08), 0.64, 0.74);
        }
        if (i === bays) continue;
        beam(main, at(s, x, roof), at(next, x, roof), 0.5, 0.58);
        beam(iron, at(s, x, 1), at(next, x, 1), 0.24, 0.32);
        if (variant === 1) {
          beam(main, at(s, x, arch(i)), at(next, x, arch(i + 1)), 0.63, 0.72);
          beam(iron, at(s, x, 1), at(s, x, arch(i) + 0.4), 0.105);
        } else if (!covered) {
          beam(main, at(s, x, 1), at(next, x, roof), 0.25);
          beam(main, at(s, x, roof), at(next, x, 1), 0.25);
          beam(iron, at(s, x, roof + 0.6), at(next, -x, roof + 0.6), 0.15);
        }
      }
    }
    for (const [material, transforms] of batches) {
      const m = new T.InstancedMesh(geo.box, material, transforms.length);
      transforms.forEach((matrix, i) => m.setMatrixAt(i, matrix));
      m.castShadow = material !== lamp && material !== neon;
      m.receiveShadow = m.castShadow;
      chunk.add(m);
    }
  };
}
