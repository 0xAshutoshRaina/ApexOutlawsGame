import { $, note } from '../ui/dom.js';
import { T } from './device.js';

// The build and the browser share this list. Each pack has an independent procedural fallback.
export const packs = [
  'player-bike',
  'player-rider',
  'bikes',
  'traffic',
  'scenery',
  'structures',
  'road',
  'horizon',
  'garage'
];
const scenes = new Map();

function unavailable(id, error) {
  console.warn(`Blender ${id} unavailable; using original geometry.`, error);
  note('Some models could not load. Using original geometry.');
}

async function decode(loader, id) {
  const data = $(id)?.textContent;
  if (!data) throw Error(`Missing embedded ${id} data`);
  let bytes;
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(data);
  else {
    const binary = atob(data);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const { scene } = await loader.parseAsync(await new Response(stream).arrayBuffer(), '');
  return scene;
}

export async function loadAssets() {
  if (new URLSearchParams(location.search).get('models') === 'classic') return;
  if (typeof DecompressionStream !== 'function') {
    unavailable('assets', Error('This browser cannot decompress embedded models'));
    return;
  }
  let timer;
  try {
    const assets = import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
      const loader = new GLTFLoader();
      return Promise.allSettled(packs.map((id) => decode(loader, id)));
    });
    const results = await Promise.race([
      assets,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Model loading timed out')), 10000);
      })
    ]);
    // Never replace the visible world mid-race if a timed-out loader eventually resolves.
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') scenes.set(packs[i], result.value);
      else unavailable(packs[i], result.reason);
    });
  } catch (error) {
    unavailable('assets', error);
  } finally {
    clearTimeout(timer);
  }
}

// Return templates, not live scene nodes. Clones and instances can share GPU buffers across chunks.
export function kit(id, names) {
  const scene = scenes.get(id);
  if (!scene) return null;
  const nodes = {};
  for (const name of names) {
    const node = scene.getObjectByName(name);
    if (!node?.getObjectByProperty('isMesh', true)) {
      unavailable(id, Error(`Missing mesh: ${name}`));
      scenes.delete(id);
      return null;
    }
    nodes[name] = node;
  }
  return nodes;
}

// Each glTF primitive is one draw for all copies in a section, including nested pieces.
export function batch(source, matrices, chunk) {
  if (!matrices.length) return;
  source.updateWorldMatrix(true, true);
  const parentInverse = new T.Matrix4();
  if (source.parent) parentInverse.copy(source.parent.matrixWorld).invert();
  const transform = new T.Matrix4();
  source.traverse((part) => {
    if (!part.isMesh) return;
    const local = new T.Matrix4().multiplyMatrices(parentInverse, part.matrixWorld);
    const instances = new T.InstancedMesh(part.geometry, part.material, matrices.length);
    matrices.forEach((matrix, i) => instances.setMatrixAt(i, transform.multiplyMatrices(matrix, local)));
    instances.name = source.name;
    instances.castShadow = part.castShadow;
    instances.receiveShadow = part.receiveShadow;
    chunk.add(instances);
  });
}
