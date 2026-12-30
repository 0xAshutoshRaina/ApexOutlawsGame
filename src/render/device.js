import { $ } from '../ui/dom.js';

let T, V, renderer, scene, camera, mergeGeometries;
const geo = {},
  mat = {};
export let hdr;

export function renderSize(viewWidth, pixelRatio, native, limit) {
  const requested = Math.round(viewWidth * Math.min(pixelRatio, 2));
  const width = Math.max(1, Math.min(requested, native ? limit : Math.min(1920, limit)));
  return { width, height: Math.max(1, Math.round((width * 9) / 16)) };
}

export function phoneSize({ width, height }, pixelRatio, limit) {
  const scale = Math.min(pixelRatio, 1.5, 960 / width, 540 / height, limit / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function initDevice(three, utils, gl) {
  T = three;
  V = T.Vector3;
  mergeGeometries = utils.mergeGeometries;
  renderer = new T.WebGLRenderer({ canvas: $('view'), context: gl, powerPreference: 'high-performance' });
  hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = T.SRGBColorSpace;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(62, 16 / 9, 0.07, 900);
}
export { T, V, geo, mat, mergeGeometries, scene, renderer, camera, initDevice };
