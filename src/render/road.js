import { randomSource, PI, sin, cos, ROAD, RAIL, VERGE, FINISH, gridSlot, roster } from '../config.js';
import { T, scene, mat, geo, V } from './device.js';
import { canvasMap } from './textures.js';
import { hot, standard, group, roadPoint, mesh, place } from './geometry.js';
import { heading, route, sectionLayout, underSpan, SECTION } from '../tracks.js';
import { createScenery } from './scenery.js';
import { createCrossings } from './crossings.js';
import { SCENERY_LAYER } from './reflections.js';
import { createLandmarks } from './landmarks.js';
import { game } from '../state.js';
import { TILE_LENGTH } from './water.js';
import { createRoadKit } from './road-kit.js';

let finish, buildChunk;
const worldChunks = new Map();
const poleX = -RAIL - 0.54;

function startBoxes(chunk) {
  const marks = new T.InstancedMesh(geo.plane, mat.stripe, (roster.length + 1) * 3);
  const stamp = new T.Object3D();
  let index = 0;
  function stripe(s, x, w, h) {
    place(stamp, s, x, 0.014);
    stamp.rotateX(-PI / 2);
    stamp.scale.set(w, h, 1);
    stamp.updateMatrix();
    marks.setMatrixAt(index++, stamp.matrix);
  }
  for (let i = -1; i < roster.length; i++) {
    const { s, x } = gridSlot(i);
    stripe(s + 1.36, x, 1.65, 0.12);
    for (const k of [-1, 1]) stripe(s + 1.05, x + k * 0.78, 0.09, 0.52);
  }
  marks.receiveShadow = true;
  chunk.add(marks);
}

function roadSign(type) {
  const billboard = type === 'coast' || type === 'octane';
  const map = canvasMap(512, (c) => {
    if (billboard) {
      c.scale(1, 2.56);
      const orange = type === 'octane';
      c.fillStyle = orange ? '#f04a20' : '#142434';
      c.fillRect(0, 0, 512, 200);
      c.fillStyle = orange ? '#191420' : '#ff632e';
      for (let i = 0; i < 3; i++) {
        const x = 45 + i * 26;
        c.fill(new Path2D(`M${x} 37h18l-32 126h-18Z`));
      }
      c.fillStyle = '#fff2d8';
      c.font = 'italic 900 74px sans-serif';
      c.fillText(orange ? 'OCTANE' : 'PACIFIC', 116, 110, 370);
      c.font = 'bold 26px sans-serif';
      c.fillText(orange ? 'MOTOR   WORKS' : 'COAST   RACING', 121, 153);
    } else {
      c.fillStyle = '#191722';
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = '#ffb728';
      c.fillRect(18, 18, 476, 476);
      c.fillStyle = '#161522';
      if (type === 'left') {
        c.translate(512, 0);
        c.scale(-1, 1);
      }
      c.fill(new Path2D('M55 68H219L430 256 219 444H55L256 256Z'));
    }
  });
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
  return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.24 });
}
// Cloned props retain their shared glTF buffers when a section leaves the rolling window.
function roadWindow(s, reset = false) {
  const first = Math.floor((s - 30) / SECTION) * SECTION;
  const end = first + 4 * SECTION;
  for (const [begin, chunk] of worldChunks) {
    if (!reset && begin >= first && begin < end) continue;
    scene.remove(chunk);
    chunk.traverse((m) => {
      if (m.isInstancedMesh) m.dispose();
      if (m.userData.chunkGeometry) m.geometry.dispose();
    });
    worldChunks.delete(begin);
  }
  for (let begin = first; begin < end; begin += SECTION) {
    if (!worldChunks.has(begin)) worldChunks.set(begin, buildChunk(begin));
    const chunk = worldChunks.get(begin);
    chunk.visible = begin < s + 365;
    if (chunk.visible) chunk.userData.animate?.(game.clock);
  }
}
function track() {
  const dummy = new T.Object3D();
  const signs = ['left', 'right', 'coast', 'octane'].map(roadSign);
  const wire = new T.LineBasicMaterial({ color: 0x302338 }),
    marker = hot(0xff7432, 1.56);
  const centerPaint = mat.stripe.clone();
  centerPaint.color.setHex(0xffbb42);
  const stud = standard(0xffca6b, 0.25, 0.32);
  stud.emissive.setHex(0xb16c23);
  const railAO = new T.MeshBasicMaterial({
    color: 0x170e21,
    transparent: true,
    alphaMap: canvasMap(
      64,
      (c) => {
        const g = c.createLinearGradient(0, 0, 64, 0);
        g.addColorStop(0, 'black');
        g.addColorStop(0.5, 'white');
        g.addColorStop(1, 'black');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      },
      false
    ),
    opacity: 0.67,
    depthWrite: false
  });
  const bark = standard(0x513b35),
    metal = standard(0x939599, 0.42, 0.48);
  const scenery = createScenery(),
    crossing = createCrossings(),
    landmark = createLandmarks(),
    post = new T.CylinderGeometry(0.08, 0.1, 1, 7);
  const banner = finishBanner();
  const roadKit = createRoadKit(signs, banner, centerPaint, railAO);

  function originalRoad(chunk, begin, layout, instances, shoulder, ground, biome) {
    const { span } = layout;
    const poleGap = (i) => underSpan(span, i) || (layout.landmark && i === 90);
    const city = biome === 'city';
    const sections = new Map();
    function section(s) {
      if (!sections.has(s)) {
        const origin = roadPoint(s);
        const right = roadPoint(s, 1).sub(origin);
        sections.set(s, { origin, right });
      }
      return sections.get(s);
    }

    function ribbon(a, b, y1, y2, material, step = 2, stride = step) {
      const positions = [],
        streetLight = [],
        uv = [],
        indices = [];
      const divisions = material === mat.asphalt ? 8 : 1;
      const width = divisions + 1;
      for (let s = begin; s < begin + SECTION; s += stride) {
        for (const d of [s, s + step]) {
          if (stride === step && d === s && s !== begin) continue;
          const { origin, right } = section(d);
          for (let j = 0; j <= divisions; j++) {
            const x = a + ((b - a) * j) / divisions;
            const y = y1 + ((y2 - y1) * j) / divisions;
            const v = Math.abs(x) <= VERGE ? origin.clone().addScaledVector(right, x) : roadPoint(d, x);
            positions.push(v.x, v.y + y, v.z);
            if (material === mat.stripe || material === centerPaint || material === railAO)
              uv.push(j / divisions, d / 5);
            else if (material === mat.asphalt) {
              uv.push(x / (ROAD * 2) + 0.5, d / TILE_LENGTH);
              const lamp = Math.round(d / 15) * 15;
              streetLight.push(
                city && !underSpan(span, lamp - begin) ? Math.exp(-0.057 * (d - lamp) ** 2) : 0
              );
            } else uv.push((x + y) / 8, d / 10);
          }
        }
        const start = positions.length / 3 - width * 2;
        for (let i = start; i < start + divisions; i++) {
          indices.push(i, i + 1, i + width, i + width, i + 1, i + width + 1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      if (streetLight.length) g.setAttribute('streetLight', new T.Float32BufferAttribute(streetLight, 1));
      g.setIndex(indices);
      g.computeVertexNormals();
      const strip = mesh(chunk, g, material);
      strip.userData.chunkGeometry = true;
      strip.receiveShadow = true;
      return strip;
    }
    const road = ribbon(-ROAD, ROAD, 0, 0, mat.asphalt);
    road.userData.road = true;
    ribbon(-0.092, 0.092, 0.014, 0.014, centerPaint, 4, 10);
    if (begin === 0) startBoxes(chunk);
    if (city || biome === 'coast') ribbon(-VERGE - 11, -VERGE, -28, -0.008, mat.rock);
    else ribbon(-65, -VERGE, 2, -0.008, ground);
    ribbon(VERGE, 65, -0.008, 2, ground);
    if (biome === 'coast') ribbon(VERGE + 4, VERGE + 13, 0.14, 6, mat.rock);
    ribbon(VERGE, VERGE + 4, 0.011, 0.16, railAO);
    for (const side of [-1, 1]) {
      const edge = side * ROAD,
        r = side * RAIL;
      const outer = side * VERGE;
      ribbon(edge - 0.11, edge + 0.11, 0.013, 0.013, mat.stripe);
      ribbon(Math.min(edge, outer), Math.max(edge, outer), -0.008, -0.008, shoulder);
      ribbon(r - 0.5, r + 0.5, 0.02, 0.02, railAO);
      ribbon(r, r - side * 0.076, 0.48, 0.566, mat.rail);
      ribbon(r - side * 0.076, r, 0.566, 0.627, mat.rail);
      ribbon(r, r - side * 0.076, 0.627, 0.701, mat.rail);
      ribbon(r - side * 0.076, r, 0.701, 0.77, mat.rail);
      ribbon(r - 0.075, r + 0.075, 0.77, 0.77, metal);
      if (city) ribbon(r - 0.071, r + 0.071, 0.784, 0.784, side === 1 ? scenery.pink : scenery.aqua);
    }
    const posts = [],
      poles = [],
      arms = [],
      studs = [],
      reflectors = [],
      markers = [];
    const signS = begin + layout.sign;
    const right = heading(signS + 55) < heading(signS);
    for (const offset of [0, 11]) {
      const s = signS + offset,
        x = (right ? -1 : 1) * (RAIL + 0.48);
      const sign = mesh(chunk, geo.plane, signs[right ? 1 : 0]);
      place(sign, s, x, 1.93);
      sign.scale.setScalar(1.35);
      posts.push([s, x, 0.67, 1, 1.34]);
    }
    if (layout.board) {
      const board = group(chunk);
      place(board, begin + layout.board, -VERGE - 3.65, 4.3);
      board.rotation.x = 0;
      board.rotation.y += 0.23;
      mesh(board, geo.plane, signs[2 + (Math.abs(begin / SECTION) % 2)]).scale.set(6.4, 2.5, 1);
      for (const x of [-2.1, 2.1]) mesh(board, post, bark, x, -10.2, -0.11).scale.set(2.2, 18, 2.2);
    }
    for (let i = 0; i < SECTION; i += 5) {
      const s = begin + i;
      if (i % 10 === 0) studs.push([s + 7, 0, 0.022, 0.155, 0.04, 0.11, heading(s + 7)]);
      for (const side of [-1, 1]) {
        posts.push([s, side * RAIL, 0.38, 1, 0.85]);
        if (i % 15 === 0) {
          const yaw = heading(s);
          reflectors.push([s, side * (RAIL - 0.115), 0.766, 0.149, 0.194, 0.048, yaw]);
          markers.push([s, side * (RAIL - 0.115), 0.806, 0.116, 0.067, 0.057, yaw]);
        }
      }
      if (!city && i % 45 === 0 && !poleGap(i)) {
        poles.push([s, poleX, 4.2, 1.85, 8.6]);
        arms.push([s, poleX, 7.9, 2.6, 0.14, 0.14, heading(s)]);
      }
    }
    instances(post, metal, posts);
    instances(geo.box, metal, reflectors);
    instances(geo.box, marker, markers, false);
    instances(geo.box, stud, studs, false);
    instances(post, bark, poles);
    instances(geo.box, bark, arms);
    const lines = [];
    function anchor(s, offset) {
      const yaw = heading(s);
      return roadPoint(s, poleX, 7.97).add(new V(offset * cos(yaw), 0, -offset * sin(yaw)));
    }
    for (const offset of city ? [] : [-1.11, 1.11])
      for (let i = 0; i < SECTION; i += 45) {
        if (poleGap(i) || poleGap(i + 45)) continue;
        const start = anchor(begin + i, offset),
          end = anchor(begin + i + 45, offset);
        for (let j = 0; j < 9; j++)
          for (const k of [j, j + 1]) {
            lines.push(
              start
                .clone()
                .lerp(end, k / 9)
                .add(new V(0, -1.1 * sin((PI * k) / 9), 0))
            );
          }
      }
    if (lines.length) {
      const wires = new T.LineSegments(new T.BufferGeometry().setFromPoints(lines), wire);
      wires.userData.chunkGeometry = true;
      chunk.add(wires);
    }
  }

  buildChunk = (begin) => {
    const chunk = group(scene);
    const { biome } = route;
    const layout = sectionLayout(begin);
    const { span } = layout;
    const shoulder =
      { city: scenery.concrete, alpine: scenery.snow, desert: scenery.sand }[biome] ?? mat.dirt;
    const ground = shoulder === mat.dirt ? mat.grass : shoulder;
    const rand = randomSource(913 + begin * 271);
    function instances(geometry, material, items, shadow = true) {
      if (!items.length) return;
      const m = new T.InstancedMesh(geometry, material, items.length);
      m.receiveShadow = true;
      items.forEach(([s, x, y, w, h, d = w, rot = 0], i) => {
        dummy.position.copy(roadPoint(s, x, y));
        dummy.scale.set(w, h, d);
        dummy.rotation.y = rot;
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.castShadow = shadow;
      chunk.add(m);
    }
    if (roadKit) roadKit.populate(chunk, begin, layout, scenery, shoulder, ground, biome);
    else originalRoad(chunk, begin, layout, instances, shoulder, ground, biome);
    scenery.populate(biome, begin, instances, rand, layout);
    if (span)
      crossing(chunk, begin, biome, span, (rocks) => instances(scenery.stone, scenery.sandstone, rocks));
    if (layout.landmark) landmark(chunk, begin, layout.landmark);
    chunk.traverse((obj) => {
      if (obj.userData.road) return;
      obj.layers.enable(1);
      if (obj.isMesh && !obj.material.transparent) obj.layers.enable(SCENERY_LAYER);
    });
    return chunk;
  };
  if (roadKit) {
    finish = roadKit.finish;
    scene.add(finish);
  } else {
    finish = group(scene);
    const flag = mesh(finish, geo.plane, banner, 0, 6, 0);
    const mast = RAIL + 0.33;
    flag.scale.set(mast * 2, 2.25, 1);
    for (const x of [-mast, mast])
      mesh(finish, new T.CylinderGeometry(0.11, 0.11, 7.2, 12), metal, x, 3.5, 0);
  }
  place(finish, FINISH, 0);
  finish.traverse((obj) => obj.layers.enable(SCENERY_LAYER));
}

function finishBanner() {
  const banner = canvasMap(512, (c) => {
    c.fillStyle = '#fff5e2';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#12121d';
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect((i * 512) / 24, j * 128, 22, 128);
    c.fillStyle = '#f84219';
    c.fillRect(143, 0, 226, 512);
    c.scale(1, 4);
    c.font = 'italic 900 48px sans-serif';
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.fillText('FINISH', 256, 82);
  });
  return new T.MeshBasicMaterial({ map: banner, side: T.DoubleSide });
}

export { roadWindow, finish, track };
