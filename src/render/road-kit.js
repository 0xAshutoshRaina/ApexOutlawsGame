import { RAIL, VERGE, gridSlot, roster, cos, sin } from '../config.js';
import { SECTION, heading, underSpan } from '../tracks.js';
import { batch, kit } from './assets.js';
import { T, V, mat } from './device.js';
import { mesh, place, roadPoint, roadRotation } from './geometry.js';
import { TILE_LENGTH } from './water.js';

const strips = [
  'Deck',
  'CentreDashes',
  'EdgePaint',
  'Verge',
  'CrashRails',
  'Channel',
  'EdgeShade',
  'LeftLight',
  'RightLight',
  'EastBank',
  'WestBank',
  'SeaCliff',
  'RockCut',
  'CliffShade'
];
const props = [
  'RailPost',
  'CatEye',
  'CentreStud',
  'GridBracket',
  'Chevron',
  'Billboard',
  'PowerPole',
  'WireSpan',
  'FinishGantry'
];
const poleX = -RAIL - 0.54;

// Blender authors one straight section. Deform its shared cross sections into the same
// banked coordinate frame used by physics, including the exact endpoints of adjacent sections.
export function bendStrip(geometry, begin, frames, period, streetLights) {
  const g = geometry.clone();
  const { position, normal, uv } = g.attributes;
  const light = streetLights && new Float32Array(position.count);
  const v = new V();
  for (let i = 0; i < position.count; i++) {
    const d = -position.getZ(i);
    let frame = frames.get(d);
    if (!frame) {
      const rotation = roadRotation(begin + d);
      frame = { origin: roadPoint(begin + d), right: new V(1, 0, 0).applyEuler(rotation), rotation };
      frames.set(d, frame);
    }
    const x = position.getX(i);
    const lateral = Math.max(-VERGE, Math.min(VERGE, x));
    v.copy(frame.origin).addScaledVector(frame.right, lateral);
    position.setXYZ(i, v.x + x - lateral, v.y + position.getY(i), v.z);
    v.fromBufferAttribute(normal, i).applyEuler(frame.rotation);
    normal.setXYZ(i, v.x, v.y, v.z);
    uv.setY(i, uv.getY(i) + begin / period);
    if (light) light[i] = streetLights(d);
  }
  if (light) g.setAttribute('streetLight', new T.BufferAttribute(light, 1));
  // GLTFLoader stores the bounds of the straight template. They no longer describe this chunk.
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function prop(source, faces) {
  const root = source.clone();
  root.traverse((part) => {
    if (!part.isMesh) return;
    const material = faces[part.material.name];
    if (material) part.material = material;
    part.castShadow = part.receiveShadow = !part.material.isMeshBasicMaterial;
  });
  return root;
}

export function createRoadKit(signs, banner, centerPaint, railAO) {
  const parts = kit('road', [...strips, ...props]);
  if (!parts) return null;
  // CanvasTexture uses bottom-origin UVs, whereas the authored sign faces use glTF UVs.
  for (const material of [...signs, banner]) material.map.flipY = false;
  const metal = parts.Channel.material;
  const finish = prop(parts.FinishGantry, { FinishFace: banner, Ice: mat.daylight });
  const turns = signs.slice(0, 2).map((TurnFace) => prop(parts.Chevron, { TurnFace }));
  const boards = signs.slice(2).map((SponsorFace) => prop(parts.Billboard, { SponsorFace }));
  const dummy = new T.Object3D();
  const along = new V(0, 0, -1);
  const mark = prop(parts.GridBracket, { Porcelain: mat.stripe });
  const posts = prop(parts.RailPost, {});
  const pole = prop(parts.PowerPole, {});
  const placeAt = (s, x, y = 0) => {
    place(dummy, s, x, y);
    dummy.updateMatrix();
    return dummy.matrix.clone();
  };

  function populate(chunk, begin, layout, scenery, shoulder, ground, biome) {
    const frames = new Map();
    const city = biome === 'city';
    const light = (d) => {
      const lamp = Math.round(d / 15) * 15;
      return city && !underSpan(layout.span, lamp) ? Math.exp(-0.057 * (d - lamp) ** 2) : 0;
    };
    function surface(name, material, period = 10) {
      const g = bendStrip(parts[name].geometry, begin, frames, period, name === 'Deck' && light);
      const strip = mesh(chunk, g, material);
      strip.name = name;
      strip.receiveShadow = true;
      strip.userData.chunkGeometry = true;
      return strip;
    }
    surface('Deck', mat.asphalt, TILE_LENGTH).userData.road = true;
    surface('CentreDashes', centerPaint, 5);
    surface('EdgePaint', mat.stripe, 5);
    surface('Verge', shoulder);
    surface('EdgeShade', railAO, 5);
    surface('CrashRails', mat.rail);
    surface('Channel', metal);
    surface('EastBank', ground);
    if (city || biome === 'coast') surface('SeaCliff', mat.rock);
    else surface('WestBank', ground);
    if (biome === 'coast') {
      surface('RockCut', mat.rock);
      surface('CliffShade', railAO, 5);
    }
    if (city) {
      surface('LeftLight', scenery.aqua);
      surface('RightLight', scenery.pink);
    }
    if (begin === 0) {
      const grid = [];
      for (let i = -1; i < roster.length; i++) {
        const { s, x } = gridSlot(i);
        grid.push(placeAt(s, x));
      }
      batch(mark, grid, chunk);
    }

    const signS = begin + layout.sign;
    const right = heading(signS + 55) < heading(signS);
    const x = (right ? -1 : 1) * (RAIL + 0.54);
    batch(turns[Number(right)], [placeAt(signS, x), placeAt(signS + 11, x)], chunk);
    if (layout.board) {
      const board = boards[Math.abs(begin / SECTION) % boards.length].clone();
      place(board, begin + layout.board, -VERGE - 3.75);
      board.rotation.set(0, board.rotation.y + 0.23, 0);
      chunk.add(board);
    }
    const supports = [],
      eyes = [],
      studs = [],
      poles = [],
      wires = [];
    const gap = (i) => underSpan(layout.span, i) || (layout.landmark && i === 90);
    const anchor = (s, offset) => {
      const yaw = heading(s);
      return roadPoint(s, poleX, 8.03).add(new V(offset * cos(yaw), 0, -offset * sin(yaw)));
    };
    for (let i = 0; i < SECTION; i += 5) {
      const s = begin + i;
      for (const side of [-1, 1]) {
        supports.push(placeAt(s, side * RAIL));
        if (i % 15 === 0) eyes.push(placeAt(s, side * (RAIL - 0.12)));
      }
      if (i % 10 === 0) studs.push(placeAt(s + 7, 0));
      if (city || i % 45 || gap(i)) continue;
      dummy.position.copy(roadPoint(s, poleX));
      dummy.rotation.set(0, heading(s), 0);
      dummy.updateMatrix();
      poles.push(dummy.matrix.clone());
      if (gap(i + 45)) continue;
      for (const offset of [-1.18, -0.63, 0.63, 1.18]) {
        const from = anchor(s, offset);
        const delta = anchor(s + 45, offset).sub(from);
        const stretch = new V(1, 1, delta.length() / 45);
        const rotation = new T.Quaternion().setFromUnitVectors(along, delta.normalize());
        wires.push(new T.Matrix4().compose(from, rotation, stretch));
      }
    }
    batch(posts, supports, chunk);
    batch(parts.CatEye, eyes, chunk);
    batch(parts.CentreStud, studs, chunk);
    batch(pole, poles, chunk);
    batch(parts.WireSpan, wires, chunk);
  }

  return { finish, populate };
}
