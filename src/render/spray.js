import { T, mat, geo, scene, V } from './device.js';
import { canvasMap } from './textures.js';
import { roadPoint, roadRotation } from './geometry.js';
import { waterSampler } from './water.js';
import { abs, clamp, randomSource, sin, cos } from '../config.js';
import { REAR } from '../race/motion.js';
import { game } from '../state.js';
import { route } from '../tracks.js';

const DURATION = 0.35;

function dropletMap() {
  const rand = randomSource(72);
  return canvasMap(
    128,
    (c) => {
      const mist = c.createRadialGradient(64, 64, 1, 64, 64, 63);
      mist.addColorStop(0, '#ffffff4e');
      mist.addColorStop(0.57, '#ddebff21');
      mist.addColorStop(1, '#ffffff00');
      c.fillStyle = mist;
      c.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 290; i++) {
        const x = 64 * (rand() + rand() - 1);
        const y = 64 * (rand() + rand() - 1);
        c.strokeStyle = `rgba(238,248,255,${rand() * 0.94})`;
        c.lineWidth = 0.36 + rand() * 0.82;
        c.beginPath();
        c.moveTo(x + 64, y + 64);
        c.lineTo(x * 1.046 + 64, y + 63.5 - rand() * 3.2);
        c.stroke();
      }
    },
    false
  );
}

// One rolling instance buffer for the whole field. Spray stays behind at the wet contact
// patch rather than following the bike when it changes lanes.
export function createSpray() {
  const capacity = 640;
  const geometry = new T.InstancedBufferGeometry().copy(geo.plane);
  const attribute = (name, size) => {
    const buffer = new T.InstancedBufferAttribute(new Float32Array(capacity * size), size);
    buffer.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name, buffer);
    return buffer;
  };
  const birth = attribute('birth', 4),
    velocity = attribute('velocity', 4),
    mist = attribute('mist', 3);
  const water = waterSampler(mat.asphalt.roughnessMap.image);
  const rand = randomSource(234);
  const material = new T.ShaderMaterial({
    uniforms: {
      drops: { value: dropletMap() },
      clock: { value: 0 },
      tint: { value: new T.Color() }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 birth,velocity;
      attribute vec3 mist;
      uniform float clock;
      varying vec2 st;
      varying float alpha;
      void main(){
        float age=clock-birth.w;
        float t=age/velocity.w;
        st=uv;
        if(t>=1. || t<0.){gl_Position=vec4(2.,2.,2.,1.);alpha=0.;return;}
        vec3 p=birth.xyz+velocity.xyz*age;
        p.y-=4.6*age*age;
        vec4 eye=viewMatrix*vec4(p,1.);
        float r=mist.z*(1.+t);
        vec2 d=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy;
        eye.xy+=d*vec2(1.18,.78)*mist.x*(.33+1.52*t);
        alpha=mist.y*(1.-t)*(1.-t)*smoothstep(.6,1.72,-eye.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float alpha;
      uniform sampler2D drops;
      uniform vec3 tint;
      void main(){
        float mask=texture2D(drops,st).a;
        gl_FragColor=vec4(tint*(.63+mask),mask*alpha);
      }`
  });
  const trail = new T.Mesh(geometry, material);
  trail.frustumCulled = false;
  trail.visible = false;
  trail.renderOrder = 2;
  scene.add(trail);
  const v = new V();
  let cursor = 0,
    expires = 0;

  function emit(s, x, speed, side, dt) {
    const wet = water(s, x, route.dampness);
    if (wet < 0.13) return;
    const strength = clamp((abs(speed) - 10) / 130, 0, 1);
    const count = Math.floor(dt * (35 + 65 * strength) * wet + rand());
    if (!count) return;
    const rotation = roadRotation(s);
    const base = roadPoint(s, x, 0.081);
    for (let i = 0; i < count; i++) {
      const lifetime = 0.197 + rand() * (DURATION - 0.197);
      const sign = side || (rand() < 0.5 ? 1 : -1);
      const lateral = sign * (0.85 + 4.5 * rand()) * (0.42 + 0.58 * strength);
      v.set(lateral, 0.81 + strength * (0.84 + 2.45 * rand()), (-speed / 3.6) * (0.22 + rand() * 0.42));
      v.applyEuler(rotation);
      birth.setXYZW(cursor, base.x, base.y, base.z, game.clock - dt * rand());
      velocity.setXYZW(cursor, v.x, v.y, v.z, lifetime);
      mist.setXYZ(cursor, 0.53 + 0.61 * strength, (0.51 + 0.43 * strength) * wet, rand() * 3 - 1.5);
      cursor = (cursor + 1) % capacity;
      geometry.instanceCount = Math.min(capacity, geometry.instanceCount + 1);
    }
    birth.needsUpdate = velocity.needsUpdate = mist.needsUpdate = true;
    expires = game.clock + DURATION;
  }

  function reset() {
    geometry.instanceCount = cursor = expires = 0;
    trail.visible = false;
  }
  reset();
  function step(dt) {
    for (const a of game.actors) {
      if (!a.active || a.crash || a.speed <= 10 || abs(a.s - game.player.s) > 44) continue;
      const { yaw, rear } = a.motion;
      emit(a.s - REAR * cos(yaw), a.x + REAR * sin(yaw) + rear.contact, a.speed, 0, dt);
    }
    for (const car of game.traffic) {
      if (abs(car.s - game.player.s) > 46 || abs(car.speed) <= 10) continue;
      for (const side of [-1, 1]) {
        emit(car.s - Math.sign(car.speed) * car.wheelbase, car.x + side * car.track, car.speed, side, dt);
      }
    }
    trail.visible = game.clock < expires;
    material.uniforms.clock.value = game.clock;
    material.uniforms.tint.value.setHex(route.biome === 'city' ? 0xa5b4e4 : 0xe5eff6);
  }
  return { step, reset };
}
