import { T, scene, V, renderer, mat, geo, camera, hdr } from './device.js';
import { PI, ROAD, randomSource } from '../config.js';
import { group, mesh, roadPoint, roadRotation } from './geometry.js';
import { fractal, pixels, canvasMap } from './textures.js';
import { route } from '../tracks.js';
import { game, touch } from '../state.js';
import { reflectionStudio } from './finishes.js';
import { createHorizon } from './horizon.js';
import { SCENERY_LAYER } from './reflections.js';
import { waterShader } from './water.js';
import { kit } from './assets.js';

let sky, range, sea, sunlight, sunDirection, mirror, reflection, projection;
let dome, ambientLight, environmentMap, setWeather;
const roadDampness = { value: 0 };
const valleys = [];
export function setAtmosphere() {
  const night = route.biome === 'city',
    snow = route.biome === 'alpine';
  scene.fog.color.setHex(route.fog);
  scene.fog.density = route.haze;
  sunlight.color.setHex(route.sun);
  sunlight.intensity = route.power;
  ambientLight.color.setHex(night ? 0xb7cdff : snow ? 0xe4f3ff : 0xd1e5ff);
  ambientLight.groundColor.setHex(night ? 0x6b5477 : snow ? 0xb2b8bd : 0xbb9881);
  ambientLight.intensity = night ? 1.01 : 1.51;
  setWeather(route);
  sea.visible = night || route.biome === 'coast';
  sea.material.color.setHex(night ? 0x7569a4 : 0xffffff);
  mat.asphalt.color.setHex(night ? 0xadb5cf : 0xffffff);
  roadDampness.value = route.dampness;
  for (const mist of valleys) mist.material.color.setHex(route.fog);
  if (!hdr) return;
  const studio = new T.Scene();
  studio.add(dome.clone(), range.clone());
  const disposeLights = reflectionStudio(studio, night);
  const pmrem = new T.PMREMGenerator(renderer);
  environmentMap?.dispose();
  environmentMap = pmrem.fromScene(studio, 0, 0.1, 900);
  scene.environment = environmentMap.texture;
  pmrem.dispose();
  disposeLights();
}
function environment() {
  scene.background = new T.Color(0xffaa75);
  scene.fog = new T.FogExp2(0xf5a181, 0.0054);
  ambientLight = new T.HemisphereLight();
  ambientLight.layers.enable(SCENERY_LAYER);
  scene.add(ambientLight);
  sunDirection = new V(-0.32, 0.215, -1).normalize();
  sunlight = new T.DirectionalLight(0xffc58b, 3.85);
  sunlight.layers.enable(SCENERY_LAYER);
  sunlight.castShadow = true;
  Object.assign(sunlight.shadow.camera, { left: -24, right: 24, bottom: -23, top: 23, near: 1, far: 115 });
  sunlight.shadow.camera.updateProjectionMatrix();
  sunlight.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  sunlight.shadow.bias = -0.00013;
  sunlight.shadow.normalBias = 0.014;
  scene.add(sunlight, sunlight.target);
  sky = group(scene);
  const backdrop = kit('horizon', ['SkyDome', 'Summits', 'Foothills', 'Mesas', 'Ocean', 'ValleyMist']);
  ({ dome, range, setWeather } = createHorizon(sky, sunDirection, backdrop));
  scene.environmentIntensity = 0.72;
  const rand = randomSource(547);
  const waves = fractal(256, rand, 0.6);
  const ripples = pixels(256, (i) => [128, 128 + 130 * waves[i], 236]);
  ripples.repeat.set(19, 56);
  const water = canvasMap(256, (c) => {
    c.fillStyle = '#375775';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 820; i++) {
      c.fillStyle = rand() < 0.3 ? '#ffdeb04d' : '#b5cfea48';
      c.fillRect(rand() * 256, rand() * 256, rand() * 38, rand() * 1.7);
    }
  });
  water.repeat.set(11, 13);
  sea = mesh(
    scene,
    backdrop?.Ocean.geometry ?? new T.PlaneGeometry(950, 1300),
    new T.MeshStandardMaterial({
      map: water,
      normalMap: ripples,
      normalScale: new T.Vector2(0.244, 0.26),
      roughness: 0.27,
      metalness: 0.32
    }),
    -440,
    -16,
    0
  );
  if (!backdrop) sea.rotation.x = -PI / 2;
  for (let i = 0; i < 7; i++) {
    const mist = new T.MeshBasicMaterial({
      map: mat.soft,
      color: 0xffdbb6,
      transparent: true,
      depthWrite: false
    });
    const m = mesh(scene, backdrop?.ValleyMist.geometry ?? geo.plane, mist);
    m.scale.set(225, 24, 1);
    valleys.push(m);
  }
}
export function resizeReflection(detail) {
  reflection?.setSize(Math.round(640 * detail), Math.round(360 * detail));
}

// A second camera mirrors the chase camera across the local road tangent.
// Only scenery and vehicles use layer 1, avoiding feedback from the asphalt.
function wetRoad() {
  if (!touch && hdr) {
    reflection = new T.WebGLRenderTarget(640, 360, { type: T.HalfFloatType });
    projection = new T.Matrix4();
    mirror = new T.PerspectiveCamera();
    mirror.layers.set(1);
  }
  mat.asphalt.onBeforeCompile = (shader) => {
    if (reflection) {
      shader.defines.PLANAR_REFLECTION = 1;
      shader.uniforms.reflected = { value: reflection.texture };
      shader.uniforms.reflectedVP = { value: projection };
    }
    shader.uniforms.dampness = roadDampness;
    shader.uniforms.halfWidth = { value: ROAD };
    shader.vertexShader =
      'varying vec4 reflectionUV;uniform mat4 reflectedVP;attribute float streetLight;varying float vStreetLight;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vStreetLight=streetLight;
        #ifdef PLANAR_REFLECTION
          reflectionUV=reflectedVP*modelMatrix*vec4(transformed,1.);
        #endif`
      );
    shader.fragmentShader =
      'varying vec4 reflectionUV;uniform sampler2D reflected;uniform float dampness,halfWidth;varying float vStreetLight;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
  #include <roughnessmap_fragment>
  // The drainage field has a different period than the asphalt, so pools do not repeat every tile.
  ${waterShader}
  float grit=texture2D(roughnessMap,vRoughnessMapUv*vec2(5.4,8.4)).b-.5;
  float edge=halfWidth*(1.-abs(2.*vMapUv.x-1.));
  float verge=1.-smoothstep(.17,.5,edge+.14*grit);
  float rumble=verge*smoothstep(.13,.19,edge)*smoothstep(-.25,.14,sin(vMapUv.y*329.867))*(1.-smoothstep(8.,26.,vViewPosition.z));
  diffuseColor.rgb*=(1.-.37*water)*(1.+.55*grit-.17*verge-.27*rumble);
  roughnessFactor=mix(.895-.1*grit,.112+.045*grit,water);
  `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
  vec3 pavementNormal=normal;
  #include <normal_fragment_maps>
  normal=normalize(mix(normal,pavementNormal,.82*water));
  `
        )
        .replace(
          '#include <opaque_fragment>',
          `
  #ifdef PLANAR_REFLECTION
  vec2 coord=reflectionUV.xy/reflectionUV.w*.5+.5;
  float wet=water*water*(1.-smoothstep(14.,52.,vViewPosition.z));
  float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
  if(wet>.001 && reflectionUV.w>0. && all(lessThan(abs(coord-.5),vec2(.5)))){
    vec3 image=texture2D(reflected,coord+(normal-pavementNormal).xy*.034).rgb;
    outgoingLight=mix(outgoingLight,image,wet*(.265+.36*fresnel));
  }
  #endif
  outgoingLight+=vStreetLight*exp(-.079*edge*edge)*diffuseColor.rgb*vec3(1.46,.867,.421);
  #include <opaque_fragment>`
        );
  };
}
function reflect() {
  const s = game.player.s + 3,
    n = new V(0, 1, 0).applyEuler(roadRotation(s));
  mirror.position
    .copy(camera.position)
    .addScaledVector(n, -2 * n.dot(camera.position.clone().sub(roadPoint(s))));
  mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(n);
  mirror.lookAt(camera.getWorldDirection(new V()).reflect(n).add(mirror.position));
  mirror.projectionMatrix.copy(camera.projectionMatrix);
  mirror.updateMatrixWorld();
  projection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(reflection);
  renderer.render(scene, mirror);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = true;
}

export { sky, range, sea, valleys, sunlight, sunDirection, reflect, environment, wetRoad };
