import { V, T, geo, mat, mergeGeometries } from './device.js';
import { touch } from '../state.js';
import { center, hill, roadFrame } from '../tracks.js';
import { clamp, cos, PI, mix, sin, VERGE } from '../config.js';

function roadRotation(s) {
  const { pitch, yaw, roll } = roadFrame(s);
  return new T.Euler(pitch, yaw, roll, 'YXZ');
}

function roadPoint(s, x = 0, y = 0) {
  // Keep road width perpendicular to travel. Extend remote scenery horizontally
  // beyond the verge, so the terrain doesn't fold over at the inside of a bend.
  const lateral = clamp(x, -VERGE, VERGE);
  const point = new V(lateral, 0, 0).applyEuler(roadRotation(s));
  point.x += center(s) + x - lateral;
  point.y += hill(s) + y;
  point.z -= s;
  return point;
}
function place(obj, s, x, y = 0) {
  obj.position.copy(roadPoint(s, x, y));
  obj.rotation.copy(roadRotation(s));
}
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
const standard = (color, roughness = 0.6, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const basic = (color) => new T.MeshBasicMaterial({ color });
const hot = (color, power) => basic(new T.Color(color).multiplyScalar(power));

function ambient(parent, w, length) {
  const m = mesh(parent, geo.plane, mat.shadow, 0, 0.026, 0);
  m.rotation.x = -PI / 2;
  m.scale.set(w, length, 1);
}

const upAxis = () => new V(0, 1, 0);
function oval(parent, material, x, y, z, w, h, d, tilt = 0, geometry = geo.ball) {
  const m = mesh(parent, geometry, material, x, y, z);
  m.scale.set(w, h, d);
  m.rotation.x = tilt;
  return m;
}
function join(m, a, b, r) {
  const v = b.clone().sub(a);
  m.position.lerpVectors(a, b, 0.5);
  m.scale.set(r, v.length(), r);
  m.quaternion.setFromUnitVectors(upAxis(), v.normalize());
  return m;
}
function tube(parent, material, a, b, r) {
  return join(mesh(parent, geo.pipe, material), new V(...a), new V(...b), r);
}
// Bake rigid parts per finish, leaving the wheels and skeleton free to move.
function bake(parent) {
  const batches = new Map();
  for (const m of parent.children) {
    m.updateMatrix();
    if (!batches.has(m.material)) batches.set(m.material, []);
    batches.get(m.material).push(m.geometry.clone().applyMatrix4(m.matrix));
  }
  parent.clear();
  for (const [material, parts] of batches) {
    const m = mesh(parent, mergeGeometries(parts), material);
    m.castShadow = !material.isMeshBasicMaterial && !material.transparent;
    m.receiveShadow = true;
    parts.forEach((g) => g.dispose());
  }
}

// Stations: depth, half-width, sill, crown, optional lateral centre and outward cant.
function shellGeometry(stations, roundness = 0.62, sides = 36) {
  // Keep a vertex at each quarter turn so the reduced rings preserve the panel silhouette.
  if (touch && sides > 12) sides = Math.max(12, Math.round(sides / 8) * 4);
  const positions = [],
    uv = [],
    indices = [];
  const curve = (v) => (Math.abs(v) < 1e-8 ? 0 : Math.sign(v) * Math.abs(v) ** roundness);
  stations.forEach(([z, w, low, high, x = 0, cant = 0], i) => {
    for (let j = 0; j <= sides; j++) {
      const angle = (2 * PI * j) / sides;
      const t = curve(sin(angle));
      positions.push(x + w * curve(cos(angle)) + cant * t, mix(low, high, 0.5 + 0.5 * t), z);
      uv.push(j / sides, i / (stations.length - 1));
      if (i && j < sides) {
        const b = i * (sides + 1) + j,
          a = b - sides - 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  });
  for (const end of [false, true]) {
    const row = end ? stations.length - 1 : 0,
      [z, w, low, high, x = 0, cant = 0] = stations[row];
    const mid = positions.length / 3;
    positions.push(x, (low + high) / 2, z);
    uv.push(0.5, 0.5);
    // Independent cap vertices keep the end face flat and the shoulder reflections smooth.
    for (let j = 0; j <= sides; j++) {
      const index = (row * (sides + 1) + j) * 3;
      positions.push(positions[index], positions[index + 1], z);
      const v = (positions[index + 1] - low) / (high - low);
      uv.push(0.5 + (positions[index] - x - cant * (2 * v - 1)) / (2 * w), v);
      if (j === sides) break;
      const a = mid + j + 1;
      indices.push(mid, end ? a : a + 1, end ? a + 1 : a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const normals = g.attributes.normal;
  for (let row = 0; row < stations.length; row++) {
    const a = row * (sides + 1);
    const avg = new V()
      .fromBufferAttribute(normals, a)
      .add(new V().fromBufferAttribute(normals, a + sides))
      .normalize();
    normals.setXYZ(a, avg.x, avg.y, avg.z);
    normals.setXYZ(a + sides, avg.x, avg.y, avg.z);
  }
  return g;
}
function shell(parent, material, stations, roundness, sides) {
  return mesh(parent, shellGeometry(stations, roundness, sides), material);
}

// Cut each interior corner on both sides. Convex interpolation keeps thin panels from inverting.
export function sculpt(parent, material, stations, roundness, sides) {
  const rows = [stations[0]];
  for (let i = 1; i < stations.length - 1; i++) {
    for (const neighbor of [stations[i - 1], stations[i + 1]])
      rows.push(stations[i].map((v, j) => mix(v, neighbor[j], 0.18)));
  }
  rows.push(stations.at(-1));
  return shell(parent, material, rows, roundness, sides);
}

// Mirror the control points, not the mesh: baked normals and triangle winding stay consistent.
export function sidePanel(parent, material, side, stations, roundness = 0.42) {
  return sculpt(
    parent,
    material,
    stations.map(([z, w, bottom, top, offset, cant = 0]) => [z, w, bottom, top, side * offset, side * cant]),
    roundness,
    20
  );
}
function piping(parent, material, points, radius) {
  const path = new T.CatmullRomCurve3(points.map((v) => new V(...v)));
  const segments = points.length * (touch ? 2 : 3);
  return mesh(parent, new T.TubeGeometry(path, segments, radius, touch ? 5 : 7, false), material);
}

export {
  group,
  mesh,
  roadPoint,
  roadRotation,
  hot,
  standard,
  place,
  shell,
  piping,
  tube,
  oval,
  bake,
  ambient,
  join
};
