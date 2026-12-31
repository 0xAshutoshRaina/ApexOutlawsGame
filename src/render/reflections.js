import { T, V, renderer, scene, mat } from './device.js';
import { route } from '../tracks.js';
import { game } from '../state.js';

// Only roadside geometry and its lights use this layer. No bike, wet-road shader or
// other consumer of the capture can render back into it.
export const SCENERY_LAYER = 2;

export function createRoadProbe() {
  const target = new T.WebGLCubeRenderTarget(128, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter
  });
  const probe = new T.CubeCamera(0.25, 86, target);
  probe.layers.set(SCENERY_LAYER);
  const center = { value: probe.position };
  const active = { value: 0 };
  const cube = { value: target.texture };
  const eye = new V(),
    clear = new T.Color();
  let lastRoute,
    lastTime = -Infinity;

  // Blend the captured radiance before the physical material's BRDF. Empty texels retain
  // the prefiltered sky; rough paint and its clear coat sample different mip levels.
  function reflectSurroundings(shader) {
    shader.uniforms.roadProbe = cube;
    shader.uniforms.probeCenter = center;
    shader.uniforms.probeWeight = active;
    shader.fragmentShader =
      'uniform samplerCube roadProbe; uniform vec3 probeCenter; uniform float probeWeight;\n' +
      shader.fragmentShader.replace(
        '#include <lights_fragment_maps>',
        `
        #include <lights_fragment_maps>
        vec3 offset = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz - probeCenter;
        float weight = probeWeight * (1. - smoothstep(4., 23., length(offset)));
        if (weight > 0.) {
          vec3 r = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
          vec3 sampleDir = r + offset * mix(.038, .115, max(r.y, 0.));
          vec4 localLight = textureLod(roadProbe, sampleDir, material.roughness * 6.5);
          radiance = radiance * (1. - weight * localLight.a) + localLight.rgb * weight;
          #ifdef USE_CLEARCOAT
            vec4 coatLight = textureLod(roadProbe, sampleDir, material.clearcoatRoughness * 6.5);
            clearcoatRadiance = clearcoatRadiance * (1. - weight * coatLight.a) + coatLight.rgb * weight;
          #endif
        }`
      );
  }
  function include(root) {
    root.traverse(({ material }) => {
      if (material?.clearcoat > 0 || material === mat.visor) material.onBeforeCompile = reflectSurroundings;
    });
  }
  include(scene);

  function capture(player) {
    active.value = 0.94;
    player.model.root.localToWorld(eye.set(0, 1.32, -0.18));
    // Reproject between captures. Rebuilding all six faces per frame is unnecessary at road scale.
    if (
      lastRoute === route &&
      game.clock >= lastTime &&
      game.clock - lastTime < 0.18 &&
      probe.position.distanceToSquared(eye) < 2.4 ** 2
    )
      return;
    probe.position.copy(eye);
    const background = scene.background,
      alpha = renderer.getClearAlpha();
    const shadows = renderer.shadowMap.autoUpdate,
      matrices = scene.matrixWorldAutoUpdate;
    renderer.getClearColor(clear);
    scene.updateMatrixWorld();
    try {
      scene.matrixWorldAutoUpdate = renderer.shadowMap.autoUpdate = false;
      scene.background = null;
      renderer.setClearColor(0, 0);
      probe.update(renderer, scene);
      lastRoute = route;
      lastTime = game.clock;
    } finally {
      renderer.setClearColor(clear, alpha);
      scene.background = background;
      renderer.shadowMap.autoUpdate = shadows;
      scene.matrixWorldAutoUpdate = matrices;
    }
  }
  function release() {
    active.value = 0;
  }
  return { capture, release, include };
}
