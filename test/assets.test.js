import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { ROAD, VERGE } from '../src/config.js';
import { RADIUS } from '../src/race/motion.js';
import { packs } from '../src/render/assets.js';
import { TILE_LENGTH } from '../src/render/water.js';
import { SECTION } from '../src/tracks.js';

const project = new URL('../', import.meta.url);
const html = await readFile(new URL('index.html', project), 'utf8');

async function unpack(id) {
  const file = await readFile(new URL(`assets/${id}.glb`, project));
  const base64 = html.match(new RegExp(`<script[^>]+id="${id}">([^<]+)</script>`))?.[1];
  assert.ok(base64, `${id} is missing from the standalone game`);
  const bytes = gunzipSync(Buffer.from(base64, 'base64'));
  assert.ok(bytes.equals(file), `${id} changed: rebuild index.html`);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const end = 20 + bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.toString('utf8', 20, end));
  for (const entry of [...doc.buffers, ...(doc.images ?? [])])
    assert.ok(!entry.uri, `${id} must not fetch resources`);
  return { ...doc, binary: bytes.subarray(end + 8) };
}

function primitives(doc, name) {
  const node = doc.nodes.find((n) => n.name === name);
  assert.ok(node, `Missing Blender mesh: ${name}`);
  return doc.meshes[node.mesh].primitives;
}

function bounds(doc, name) {
  const positions = primitives(doc, name).map((p) => doc.accessors[p.attributes.POSITION]);
  const limit = (axis, key, op) => op(...positions.map((p) => p[key][axis]));
  return [0, 1, 2].map((axis) => [limit(axis, 'min', Math.min), limit(axis, 'max', Math.max)]);
}

test('the standalone game embeds every exported pack without separate resource requests', async () => {
  const files = await readdir(new URL('assets/', project));
  assert.deepEqual(
    files.filter((name) => name.endsWith('.glb')).sort(),
    packs.map((id) => `${id}.glb`).sort()
  );
  await Promise.all(packs.map(unpack));
  assert.ok(Buffer.byteLength(html) < 4 * 1024 * 1024, 'Keep the mobile download under 4 MiB');
});

test('the road section tiles at the game width and keeps the wet tyre sampler aligned with the shader', async () => {
  const road = await unpack('road');
  assert.deepEqual(bounds(road, 'Deck'), [
    [-ROAD, ROAD],
    [0, 0],
    [-SECTION, 0]
  ]);
  assert.deepEqual(bounds(road, 'Verge')[0], [-VERGE, VERGE]);
  const [{ attributes }] = primitives(road, 'Deck');
  const positions = road.accessors[attributes.POSITION];
  const uv = road.accessors[attributes.TEXCOORD_0];
  function floats(accessor, width, index) {
    const view = road.bufferViews[accessor.bufferView];
    const start =
      (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + index * (view.byteStride ?? width * 4);
    return Array.from({ length: width }, (_, i) => road.binary.readFloatLE(start + i * 4));
  }
  const entry = [],
    exit = [];
  for (let i = 0; i < positions.count; i++) {
    const [x, , z] = floats(positions, 3, i);
    const [u, v] = floats(uv, 2, i);
    assert.ok(Math.abs(u - (x / (2 * ROAD) + 0.5)) < 1e-6);
    assert.ok(Math.abs(v + z / TILE_LENGTH) < 1e-6);
    if (z === 0) entry.push(x);
    if (z === -SECTION) exit.push(x);
  }
  assert.ok(entry.includes(0) && entry.includes(-ROAD) && entry.includes(ROAD));
  assert.deepEqual(entry.sort(), exit.sort());
});

test('the wheels touch the road at their animation pivots and traffic keeps its silhouette at a distance', async () => {
  const bikes = await unpack('bikes');
  const cars = await unpack('traffic');
  for (const [doc, name, radius] of [
    [bikes, 'Wheel', RADIUS],
    [cars, 'CarAxle', 0.36],
    [cars, 'FreightAxle', 0.36]
  ]) {
    for (const [low, high] of bounds(doc, name).slice(1))
      assert.ok(Math.abs(low + radius) < 0.001 && Math.abs(high - radius) < 0.001, name);
  }
  for (const name of ['GT', 'Utility', 'Fastback', 'Freight']) {
    const [, [, roof], [nose, tail]] = bounds(cars, name);
    const [, [base, top], [front, back]] = bounds(cars, `${name}Far`);
    assert.ok(Math.abs(base) < 0.02 && Math.abs(roof - top) < 0.1, name);
    assert.ok(Math.abs(nose - front) < 0.1 && Math.abs(tail - back) < 0.1, name);
  }
});

test('the embedded motorcycle fits the running gear and both rear light blades are present', async () => {
  const bike = await unpack('player-bike');
  const [, , [nose, tail]] = bounds(bike, 'Chassis');
  assert.ok(nose < -1 && tail > 0.9);
  const [[left, right]] = bounds(bike, 'BrakeLight');
  assert.ok(left < -0.15 && right > 0.15);
  const [, [base], [, back]] = bounds(bike, 'Windscreen');
  assert.ok(base > 0.95 && back < 0);
});

test('the embedded rider fits the helmet pivot, shoulder anchors and shared limb solver', async () => {
  const rider = await unpack('player-rider');
  const [[left, right], [bottom, top]] = bounds(rider, 'Torso');
  assert.ok(left < -0.198 && right > 0.198 && bottom <= 0 && top > 0.406);
  const [, [chin, crown]] = bounds(rider, 'Helmet');
  assert.ok(chin < -0.1 && crown > 0.1 && crown - chin < 0.36);
  for (const name of ['UpperArm', 'Forearm', 'Thigh', 'Shin']) {
    const [, [start, end]] = bounds(rider, name);
    assert.ok(start <= -0.5 && end >= 0.5 && end - start < 1.2, `${name} must span both joints`);
  }
});
