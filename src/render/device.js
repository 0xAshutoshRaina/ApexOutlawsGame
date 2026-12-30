import { $ } from '../ui/dom.js';

let T, V, renderer, scene, camera, mergeGeometries;
const geo = {},
  mat = {};

export function renderSize(viewWidth, pixelRatio, native, limit) {
  const requested = Math.round(viewWidth * Math.min(pixelRatio, 2));
  const width = Math.max(1, Math.min(requested, native ? limit : Math.min(1920, limit)));
  return { width, height: Math.max(1, Math.round((width * 9) / 16)) };
}

function initDevice(three, utils, gl) {
  T = three;
  V = T.Vector3;
  mergeGeometries = utils.mergeGeometries;
  renderer = new T.WebGLRenderer({ canvas: $('view'), context: gl, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = T.SRGBColorSpace;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(62, 16 / 9, 0.07, 900);
}
export { T, V, geo, mat, mergeGeometries, scene, renderer, camera, initDevice };
