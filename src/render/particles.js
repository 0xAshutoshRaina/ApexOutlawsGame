import { mat, geo, V, camera, scene } from './device.js';
import { roadPoint, roadRotation, mesh } from './geometry.js';
import { abs } from '../config.js';
import { game, held } from '../state.js';
import { createSpray } from './spray.js';

const pool = [];
let spray;
export function initParticles() {
  for (let i = 0; i < 84; i++) {
    const m = mesh(scene, geo.low, mat.dust);
    m.visible = false;
    pool.push(m);
  }
  spray = createSpray();
}
export function resetParticles() {
  pool.forEach((m) => (m.visible = false));
  spray?.reset();
}

// PARTICLES
function emit(a, kind, offset = 0) {
  const m = pool.find((m) => !m.visible);
  if (!m) return;
  const smoke = kind === 'smoke',
    spark = kind === 'spark',
    debris = kind === 'debris';
  const airborne = smoke || kind === 'dust';
  const life = smoke ? 0.54 : debris ? 0.94 : spark ? 0.39 : 0.67;
  const gravity = debris ? 15 : spark ? 11 : 0;
  const y = debris ? 0.51 : offset ? 0.42 : 0.16;
  const size = smoke ? 0.087 : debris ? 0.083 : spark ? 0.024 : 0.31;
  m.visible = true;
  m.material = mat[kind];
  m.geometry = airborne ? geo.plane : debris ? geo.shard : geo.low;
  const s = a.s - 0.75;
  if (smoke) {
    const { sprung, exits } = a.model;
    const tip = exits[Math.floor(Math.random() * exits.length)];
    sprung.localToWorld(m.position.copy(tip));
  } else {
    m.position.copy(roadPoint(s, a.x + offset, y));
  }
  m.scale.set(size, size, spark ? 0.15 : debris ? 0.032 : size);
  m.rotation.set(0, 0, 0);
  const rand = Math.random;
  m.userData = {
    life,
    gravity,
    airborne,
    floor: airborne ? null : m.position.clone().sub(new V(0, y - 0.035, 0)),
    normal: airborne ? null : new V(0, 1, 0).applyEuler(roadRotation(s)),
    velocity: new V(
      (rand() - 0.5) * (smoke ? 0.36 : 5),
      rand() * (debris ? 5 : smoke ? 0.59 : 2.6),
      rand() * 4
    )
  };
}
function particles(dt) {
  if (game.state === 'racing') spray?.step(dt);
  if (!game.player.crash && !game.player.nitro && Math.random() < dt * (held('ArrowUp', 'KeyW') ? 19 : 6)) {
    emit(game.player, 'smoke');
  }
  for (const m of pool)
    if (m.visible) {
      const d = m.userData;
      d.life -= dt;
      m.visible = d.life > 0;
      m.position.addScaledVector(d.velocity, dt);
      if (d.airborne) {
        m.quaternion.copy(camera.quaternion);
        m.scale.multiplyScalar(1 + dt * (d.life < 0.14 ? -12 : 2.45));
      } else {
        d.velocity.y -= d.gravity * dt;
        m.rotation.x += dt * 11;
        m.rotation.z += dt * 7;
        const { normal, floor: origin } = d;
        const floor =
          origin.y - (normal.x * (m.position.x - origin.x) + normal.z * (m.position.z - origin.z)) / normal.y;
        if (m.position.y < floor) {
          m.position.y = floor;
          d.velocity.y = abs(d.velocity.y) * 0.36;
        }
      }
    }
}

export { emit, particles };
