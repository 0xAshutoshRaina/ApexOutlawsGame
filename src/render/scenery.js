import { T, V, geo, mat, mergeGeometries } from './device.js';
import { canvasMap, surface } from './textures.js';
import { hot, standard, roadPoint } from './geometry.js';
import { PI, randomSource, sin, cos, VERGE, RAIL } from '../config.js';
import { hill, heading, SECTION, underSpan } from '../tracks.js';
import { reserveView } from './landmarks.js';

// The texture covers one bough, not a whole tree. Each bough bends away from the trunk.
function needles(snow) {
  const rand = randomSource(438);
  const texture = canvasMap(768, (c, n) => {
    c.lineCap = 'round';
    function twig(x, y, u, v, r, color) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.strokeStyle = color;
      c.lineWidth = r;
      c.stroke();
    }
    twig(n / 2, 12, n / 2, n, 16, '#393134');
    for (let j = 0; j < 155; j++) {
      const t = 1 - j / 155,
        y = 24 + 714 * t,
        k = j % 2 ? 1 : -1;
      const length = (30 + 307 * sin(t * 2.65) ** 0.75) * (0.6 + rand() * 0.4);
      const drop = -length * (0.18 + rand() * 0.51);
      const highlight = snow ? '#ddedff' : rand() < 0.45 ? '#96b366' : '#57825a';
      twig(384, y, 384 + k * length, y + drop, 4, '#2d3930');
      for (let i = 0; i < 44; i++) {
        const p = i / 44,
          x = 384 + k * length * p,
          v = y + drop * p + sin(PI * p) * drop * 0.29;
        const tuft = (0.1 + rand() * 0.25) * (length * (1 - p) + 52);
        const u = x + k * tuft,
          w = v + tuft * (rand() - 0.38);
        twig(x, v, u, w, 5 + rand() * 7, '#243d33');
        for (let a = 0; a < 7; a++) {
          const side = rand() - 0.45;
          twig(
            u,
            w,
            u + k * (4 + rand() * 21),
            w + side * (8 + rand() * 36),
            rand() * 3.3 + 1,
            side < 0 ? highlight : '#213f34'
          );
        }
        if (snow && rand() < 0.73) twig(x, v - 3, u, w - 6, 6 + rand() * 6, highlight);
      }
    }
  });
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping;
  return new T.MeshLambertMaterial({ map: texture, alphaTest: 0.32, side: T.DoubleSide, vertexColors: true });
}

function crown() {
  const rand = randomSource(72);
  const positions = [],
    colors = [],
    uvs = [],
    indices = [];
  for (let tier = 0; tier < 10; tier++) {
    const t = (tier + 1) / 10;
    for (let j = 0; j < 6; j++) {
      const angle = (j * PI) / 3 + tier * 2.4 + rand() * 0.25;
      const radius = (0.07 + 0.43 * t ** 0.78) * (0.78 + rand() * 0.3);
      const height = 0.52 - t * 0.67 + rand() * 0.045;
      const shade = (1.2 - 0.57 * t) * (0.84 + rand() * 0.32);
      const start = positions.length / 3;
      for (let row = 0; row < 3; row++) {
        const v = row * 0.5;
        const distance = radius * v;
        for (let column = 0; column < 3; column++) {
          const width = (column - 1) * radius * (0.36 + v * 0.31);
          const y = height - t * v * 0.17 - 0.075 * Math.abs(width) - (row === 1 ? 0.032 : 0);
          positions.push(
            distance * cos(angle) - width * sin(angle),
            y,
            distance * sin(angle) + width * cos(angle)
          );
          const light = shade * (0.46 + 0.7 * v);
          colors.push(light, light, light);
          uvs.push(column * 0.5, v);
          if (row && column) {
            const i = start + row * 3 + column;
            indices.push(i - 4, i - 3, i, i - 4, i, i - 1);
          }
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function cactus() {
  const path = (points) =>
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new V(...p))), 14, 0.049, 8, false);
  return mergeGeometries([
    new T.CylinderGeometry(0.054, 0.073, 1, 9).translate(0, 0.5, 0),
    path([
      [0, 0.49, 0],
      [-0.163, 0.53, 0],
      [-0.19, 0.6, 0],
      [-0.19, 0.81, 0]
    ]),
    path([
      [0, 0.29, 0],
      [0.153, 0.33, 0],
      [0.183, 0.41, 0],
      [0.183, 0.65, 0]
    ])
  ]);
}

function vergeGrass() {
  const rand = randomSource(439);
  const points = [],
    colors = [];
  for (let i = 0; i < 31; i++) {
    const angle = rand() * PI * 2;
    const x = rand() * 0.34 - 0.17,
      z = rand() * 0.34 - 0.17;
    const h = 0.25 + 0.75 * rand(),
      s = sin(angle),
      c = cos(angle);
    points.push(
      x - s * 0.035,
      0,
      z + c * 0.035,
      x + s * 0.035,
      0,
      z - c * 0.035,
      x + c * (0.21 + h * 0.25),
      h,
      z + s * 0.53
    );
    colors.push(0.09, 0.073, 0.035, 0.11, 0.081, 0.026, 0.6 + rand() * 0.4, 0.74, 0.32);
  }
  const grass = new T.BufferGeometry();
  grass.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  grass.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  grass.computeVertexNormals();
  return grass;
}

function glassTower(style) {
  const rand = randomSource(712 + 721 * style);
  const map = canvasMap(512, (c, size) => {
    const floor = size / [22, 15, 19][style];
    const pane = size / [12, 9, 16][style];
    const accent = ['#63ceff', '#ff537d', '#ffd397'][style];
    const windows = ['#88aec1', '#b6becc', '#ffdfac', '#ffb974'];
    c.fillStyle = ['#1c2636', '#262031', '#21202a'][style];
    c.fillRect(0, 0, size, size);
    for (let y = floor; y < size; y += floor) {
      const floorTint = Math.floor(rand() * 4);
      const occupancy = rand() ** 2 * 0.76 + 0.07;
      c.fillStyle = '#0c121e';
      c.fillRect(0, y, size, floor * 0.77);
      for (let x = 0; x < size; x += pane) {
        const lit = rand() < occupancy;
        const w = pane - (style === 1 ? 12 : 4);
        const left = x + (pane - w) / 2;
        c.fillStyle = lit ? windows[floorTint] : rand() < 0.6 ? '#1e293d' : '#181f34';
        c.globalAlpha = lit ? 0.42 + 0.58 * rand() : 1;
        c.fillRect(left, y + 2, w, floor * 0.65);
        c.globalAlpha = 1;
        c.fillStyle = '#0d10214a';
        c.fillRect(left, y + 1, w, floor * rand() * 0.42);
        c.fillStyle = '#121321';
        c.fillRect(x + pane * 0.53, y, 1.5, floor * 0.78);
        if (lit) {
          c.fillRect(left + 2, y + floor * 0.47, rand() * w * 0.63, floor * 0.22);
          c.fillStyle = '#f3ece357';
          c.fillRect(left, y + 2, w, 1);
        }
      }
      if (style === 2 && rand() < 0.19) {
        c.fillStyle = '#c38854';
        c.fillRect(0, y - 3, size, 1);
      }
    }
    for (let x = 0; x < size; x += pane * (style + 2)) {
      c.fillStyle = '#141825';
      c.fillRect(x - 2, 0, 5, size);
      c.fillStyle = '#44506a';
      c.fillRect(x - 1, 0, 1, size);
    }
    c.fillStyle = accent;
    c.fillRect(0, 6, size, style === 1 ? 5 : 2);
    c.fillRect(0, 12, size, 1);
    if (style === 0) c.fillRect(4, 0, 2, size);
  });
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 1.17,
    metalness: 0.26,
    roughness: 0.42
  });
}

function crag() {
  const g = new T.CylinderGeometry(0.71, 1, 1, 24, 23);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const cut = sin(y * 41 + x * 3 + sin(8 * z));
    const ledge = 0.048 * Math.sign(cut) * Math.sqrt(Math.abs(cut));
    const joint = 0.043 * sin(x * 37 + z * 22 + 13 * y);
    const strata = 1 + ledge + joint + 0.079 * cos(x * 15 - z * 7) + 0.06 * cos(z * 8 + y * 3);
    const cap = Math.max(0, y - 0.36) * (0.86 - 0.56 * sin(x * 7 + 11 * z));
    p.setXYZ(i, x * (strata - cap), y + 0.016 * sin(x * 9 + z * 12) + y * 0.055 * x, z * (strata - cap));
    g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * 5, g.attributes.uv.getY(i) * 2);
  }
  g.computeVertexNormals();
  return g;
}

export function createScenery() {
  const branches = crown();
  const trunk = new T.CylinderGeometry(0.009, 0.044, 1, 8);
  const bark = standard(0x4b362c);
  const pine = needles(false),
    frost = needles(true),
    stone = crag(),
    succulent = cactus(),
    towers = [0, 1, 2].map(glassTower);
  const snow = surface('snow', [206, 215, 225]),
    sand = surface('sand', [205, 143, 93]);
  const sandstone = mat.rock.clone();
  sandstone.color.setHex(0xffbd94);
  const succulentGreen = standard(0x657644),
    concrete = standard(0x525367);
  const pink = hot(0xff2584, 4),
    aqua = hot(0x43ceff, 4),
    lamp = hot(0xffc383, 4.5);
  const rubble = new T.DodecahedronGeometry(1, 0);
  const basalt = mat.rock.clone();
  basalt.color.setHex(0x888698);
  const beacon = hot(0xff3227, 3);
  const grass = vergeGrass();
  const blades = new T.MeshLambertMaterial({ color: 0xbcbe79, vertexColors: true, side: T.DoubleSide });
  const straw = blades.clone();
  straw.color.setHex(0xd7a76b);

  function populate(biome, begin, instances, rand, layout) {
    const rows = [],
      cliffs = [],
      stones = [],
      lit = [],
      crossbars = [],
      stems = [];
    const skyline = towers.map(() => []),
      roofs = [],
      aerials = [],
      beacons = [],
      clumps = [];
    const desert = biome === 'desert',
      forest = biome === 'forest',
      alpine = biome === 'alpine',
      city = biome === 'city';
    for (let i = 0; i < SECTION; i += 5) {
      const s = begin + i;
      const onBridge = underSpan(layout.span, i) && !desert;
      if (city) {
        if (i % 15 === 0) {
          for (const side of [-1, 1]) {
            const h = 12 + rand() * 56;
            const x = side * ((side === 1 ? VERGE + 14 : 72) + rand() * 14);
            const w = 11 + rand() * 13,
              d = 10 + rand() * 5;
            const angle = heading(s);
            const style = Math.floor(rand() * towers.length);
            skyline[style].push([s, x, h * 0.5 - 6, w, h + 14, d, angle]);
            roofs.push([s, x, h + 2.25, w * 0.76, 2.5, d * 0.71, angle]);
            if (style === 0) {
              aerials.push([s, x, h + 7, 0.21, 7, 0.21]);
              beacons.push([s, x, h + 10.58, 0.29, 0.29, 0.29]);
            }
            if (onBridge) continue;
            const base = side * (RAIL + 0.53);
            const top = roadPoint(s, base, 7).y;
            const height = (x) => top - roadPoint(s, side * x).y;
            stems.push([s, base, 3.5, 0.114, 7, 0.114]);
            crossbars.push([s, side * (RAIL - 0.36), height(RAIL - 0.36), 1.91, 0.16, 0.135, angle]);
            lit.push([s, side * (RAIL - 1.08), height(RAIL - 1.08) - 0.08, 0.77, 0.115, 0.27, angle]);
          }
        }
        continue;
      }
      for (const side of [-1, 1]) {
        const ocean = biome === 'coast' && side < 0;
        const sightLine = side < 0 && layout.board && i > layout.board - 38 && i < layout.board + 10;
        const open = reserveView(layout.landmark, side, i);
        if (!onBridge && !alpine) {
          for (let k = 0; k < (forest ? 9 : 5); k++) {
            const h = 0.21 + rand() * (forest ? 0.77 : 0.45);
            const x = RAIL - 0.27 + rand() * (ocean ? 1.04 : 3.15);
            clumps.push([s + rand() * 5, side * x, -0.044, h, h, h, rand() * PI]);
          }
        }
        if (!ocean && !forest && !open && i % 10 === 0) {
          const h = alpine ? 14 + rand() * 29 : desert ? 10 + rand() * 24 : 5 + rand() * 13;
          const radius = 6 + rand() * 7;
          cliffs.push([
            s,
            side * (radius + VERGE + 4 + rand() * 5),
            h * 0.42,
            radius,
            h * 1.2,
            8 + rand() * 3,
            rand() * PI
          ]);
        }
        if (!ocean) {
          for (let j = 0; j < 5; j++) {
            const r = 0.09 + rand() ** 3 * 1.04;
            stones.push([
              s + rand() * 5,
              side * (VERGE + 0.46 + r + rand() * 2.4),
              0.16,
              r,
              r * 0.8,
              r * 1.36,
              rand() * PI
            ]);
          }
        }
        if (open && (forest || alpine)) {
          // Keep a lower, distant tree line behind the lookout and the lift station.
          const height = 5 + rand() * 7;
          rows.push([
            s,
            side * (33 + rand() * 13),
            height * 0.45,
            height * 0.35,
            height,
            height * 0.35,
            rand() * PI
          ]);
        }
        if (open || sightLine || (i >= layout.sign - 10 && i <= layout.sign + 15) || (onBridge && !forest))
          continue;
        const count = forest ? 4 : 1;
        for (let j = 0; j < count; j++) {
          if (rand() < (ocean ? 0.84 : desert ? 0.55 : 0.21)) continue;
          const x = ocean ? VERGE - 0.08 : VERGE + (onBridge ? 6 : 1.1) + rand() * (forest ? 16 : 3.2);
          const h = desert ? 1.3 + rand() * 3.2 : forest ? 9 + rand() * 17 : 3.5 + rand() * 9;
          const w = desert ? h : h * (0.34 + rand() * 0.15);
          rows.push([s + rand() * 5, side * x, desert ? 0 : h * 0.47, w, h, w, rand() * PI]);
        }
      }
    }
    if (city) {
      skyline.forEach((row, i) => instances(geo.box, towers[i], row, false));
      instances(geo.box, concrete, roofs, false);
      instances(geo.box, mat.rail, aerials, false);
      instances(geo.low, beacon, beacons, false);
      instances(geo.box, concrete, stems);
      instances(geo.box, concrete, crossbars);
      instances(geo.box, lamp, lit, false);
    } else {
      instances(desert ? succulent : branches, desert ? succulentGreen : alpine ? frost : pine, rows);
      if (!desert) instances(trunk, bark, rows);
      if (biome === 'coast') {
        const stacks = [];
        const offshore = 65 + rand() * 64;
        for (let i = 0; i < 7; i++) {
          const r = 6 + rand() * 16;
          const s = begin + 43 + rand() * 78;
          stacks.push([
            s,
            -offshore + rand() * 27,
            -17 - hill(s),
            r,
            r * (0.56 + rand()),
            r * 0.72,
            rand() * PI
          ]);
        }
        instances(stone, basalt, stacks, false);
      }
      instances(stone, desert ? sandstone : mat.rock, cliffs, false);
      instances(rubble, alpine ? snow : desert ? sandstone : mat.rock, stones, false);
      instances(grass, desert ? straw : blades, clumps, false);
    }
  }
  return { populate, sand, snow, concrete, sandstone, stone, pink, aqua };
}
