import { game, callout, inGame } from '../state.js';
import { clamp, abs, sin, ROAD, ease, RAIL_CONTACT } from '../config.js';
import { driftSpeed, route } from '../tracks.js';
import { RECOVERY_TIME, RIVAL_FALL_TIME, SLIDE_TIME } from './recovery.js';
import { restMotion, playerFit, patrolFit, rivalFits } from './motion.js';
import { GAS, BRAKE, LEFT, RIGHT, LEAN_LEFT, LEAN_RIGHT, NITRO, readControls } from './controls.js';

// PLAYER
const SHOULDER_PACE = 60;

function resetActor(a, x, s, race = game) {
  a.fit ??= a === race.player ? playerFit : a === race.cop ? patrolFit : rivalFits[a.id];
  Object.assign(a, {
    x,
    s,
    human: a === race.player,
    motion: restMotion(x, s),
    speed: 0,
    lean: 0,
    steering: 0,
    fallSide: 1,
    drift: 0,
    scraping: false,
    active: true,
    crash: 0,
    immune: 0,
    wobble: 0,
    recoil: 0,
    shove: 0,
    swing: null,
    queued: null,
    cooldown: 0,
    weapon: null,
    weaponSide: 1,
    nitro: false,
    done: false,
    attackIn: 2 + race.random() * 2
  });
  if (!a.human) a.hp = 40;
}
function timers(a, dt) {
  for (const k of ['cooldown', 'immune', 'wobble']) a[k] = Math.max(0, a[k] - dt);
  a.recoil = ease(a.recoil, 0, 10, dt);
  if (abs(a.shove) > 0.001) {
    const delta = a.shove * (1 - Math.exp(-19 * dt));
    a.x = clamp(a.x + delta, -RAIL_CONTACT, RAIL_CONTACT);
    a.shove -= delta;
  }
}

// Allow shoulder contact in a fight without steering one frame through the other.
export function makeRoom(a, dt, p = game.player) {
  const gap = abs(p.s - a.s);
  if (p.crash || gap >= 2.3) return;
  const side = Math.sign(a.x - p.x) || (p.x > 0 ? -1 : 1);
  const closing = Math.max(0, side * (sin(p.lean) - sin(a.lean)));
  const clearance = (1.05 + 0.96 * closing) * clamp((2.3 - gap) / 0.69, 0, 1);
  const push = clamp(clearance - abs(a.x - p.x), 0, 12 * dt);
  a.x = clamp(a.x + side * push, -RAIL_CONTACT, RAIL_CONTACT);
}

function crash(a, race = game) {
  if (a.crash || a.immune) return;
  a.weapon = null;
  a.nitro = false;
  a.swing = null;
  a.queued = null;
  a.crash = a.human ? RECOVERY_TIME : RIVAL_FALL_TIME;
  a.motion = restMotion(a.x, a.s);
  a.lean = 0;
  a.steering = 0;
  a.shove = 0;
  a.drift = 0;
  a.scraping = false;
  if (race.emit) for (let i = 0; i < 11; i++) race.emit(a, 'debris');
  race.sound?.('crash');
  if (a.human) {
    a.fallSide = a.x > 0 ? -1 : 1;
    a.slideSpeed = a.speed;
    race.shake = 0.4;
    race.flash = 0.85;
    callout(race, 'Rider down', SLIDE_TIME);
  } else if (a === race.cop) {
    race.cop.heat = 0;
    callout(race, 'Police evaded');
  } else {
    race.knockouts++;
    callout(race, a.name + (race.endless || race.online ? ' down' : ' down  +$100'));
  }
}
function updateCrash(a, dt, race = game) {
  a.crash = a.crash - dt < 1e-8 ? 0 : a.crash - dt;
  const previous = a.speed;
  if (a.human) {
    const slide = clamp(1 - (RECOVERY_TIME - a.crash) / SLIDE_TIME, 0, 1);
    a.speed = a.slideSpeed * slide ** 2;
  } else {
    a.speed = Math.max(0, a.speed - dt * 115);
  }
  a.s += ((previous + a.speed) * dt) / 7.2;
  if (race.emit && a.speed > 2 && Math.random() < dt * 40) race.emit(a, 'spark');
  if (a.crash > 0) return;
  if (!a.human) {
    a.active = false;
    return;
  }
  a.speed = 0;
  a.motion = restMotion(a.x, a.s);
  a.immune = 2 + race.wallet.Armor * 0.5;
  callout(race, `Back on track  /  Shield ${a.immune}s`, 1.4);
}
function takeHit(side, race = game, kick = false, armed = false) {
  const p = race.player;
  const force = 1 - 0.1 * race.wallet.Armor;
  p.speed *= 1 - (armed ? 0.19 : 0.09) * force;
  p.shove = side * (kick ? 1.5 : 0.39) * force;
  race.flash = 0.72;
  race.shake = 0.24;
  race.sound?.('hit');
}

function shoulderSpeed(speed, throttle, brake, depth, scraping, dt) {
  if (brake) return Math.max(0, speed - 68 * dt);

  // Keep entry momentum. The deeper the bike runs, the faster the surface scrubs speed.
  const pace = scraping ? 46 : SHOULDER_PACE;
  const drag = 32 + 24 * depth + (scraping ? 19 : 0);
  if (speed > pace) return Math.max(pace, speed - drag * dt);
  if (throttle) return Math.min(pace, speed + (25 - 8 * depth) * dt);
  return speed * Math.exp(-0.36 * dt);
}

function guardrail(race, p, sideways, dt) {
  const side = Math.sign(p.x);
  const outward = sideways * side;
  if (abs(p.x) < RAIL_CONTACT || outward <= 0) {
    p.scraping = false;
    return;
  }

  // A glancing hit removes outward motion, not forward momentum.
  p.x = side * RAIL_CONTACT;
  const hardHit = outward > 8 && outward > (p.speed / 3.6) * 0.45;
  if (!p.scraping && hardHit && p.speed > 45 && !p.immune) {
    crash(p, race);
    return;
  }
  if (p.drift * side > 0) p.drift = 0;
  if (race.emit && p.speed > 3 && (!p.scraping || Math.random() < dt * 22))
    race.emit(p, 'spark', side * 0.46);
  p.scraping = true;
}

function drive(dt, race = game) {
  const p = race.player;
  timers(p, dt);
  if (p.crash) {
    updateCrash(p, dt, race);
    return;
  }
  const course = race.course ?? route;
  const input = race.input ?? readControls();
  const accel = input & GAS,
    brake = input & BRAKE;
  const lean = Number(!!(input & LEAN_RIGHT)) - Number(!!(input & LEAN_LEFT));
  const steer = lean || Number(!!(input & RIGHT)) - Number(!!(input & LEFT));
  // Feather normal taps, but don't carry a turn after release or delay an evasive lean.
  if (!steer || lean) p.steering = steer;
  else {
    if (p.steering * steer < 0) p.steering = 0;
    p.steering = ease(p.steering, steer, 19, dt);
  }
  const depth = clamp((abs(p.x) - ROAD) / (RAIL_CONTACT - ROAD), 0, 1);
  const boostKey = input & NITRO;
  p.nitro = !!boostKey && !brake && depth === 0 && p.fuel > 0;
  if (p.nitro) p.fuel = Math.max(0, p.fuel - dt);
  else if (!boostKey) p.fuel = Math.min(p.capacity, p.fuel + 0.115 * dt);
  if (depth > 0) {
    p.speed = shoulderSpeed(p.speed, accel, brake, depth, p.scraping, dt);
  } else {
    const top = 190 + 15 * race.wallet.Engine + (p.nitro ? 57 : 0);
    const acceleration = brake ? -78 : p.nitro ? 69 : accel ? 36 - (15 * p.speed) / top : -14;
    p.speed = clamp(p.speed + acceleration * dt, 0, Math.max(top, p.speed - 42 * dt));
  }
  const lateral =
    p.steering * (lean ? 12 : 7.6) * (1 - 0.43 * Math.min(p.speed / 240, 1)) * Math.min(1, p.speed / 23);
  const grip = course.grip * (1 - 0.17 * depth);
  p.drift = ease(
    p.drift,
    driftSpeed(p.s, p.speed, course, race.level) * (1 - 0.75 * depth),
    7 * course.grip,
    dt
  );
  const sideways = lateral * grip + p.drift;
  p.x += sideways * dt;
  guardrail(race, p, sideways, dt);
  const targetLean =
    p.scraping || p.crash ? 0 : p.steering * (lean ? 0.87 : 0.61) * Math.min(p.speed / 42, 1);
  p.lean = ease(p.lean, targetLean, 10, dt);
  if (abs(p.x) > ROAD) {
    p.nitro = false;
    const rumble = Math.min(1, p.speed / 100) * (0.5 + depth * 0.5);
    race.shake = Math.max(race.shake, rumble * 0.085);
    if (race.emit && Math.random() < dt * 34 * rumble) race.emit(p, 'dust');
  }
  p.s += (p.speed * dt) / 3.6;
}
function position() {
  if (game.online) return game.rank;
  return 1 + game.rivals.filter((a) => a.done || (a.active && !a.crash && a.s > game.player.s)).length;
}
function end(next, race = game) {
  if (!inGame(race)) return;
  race.state = next;
  if (race.online) return;
  const { wallet } = race;
  if (next === 'finished') {
    const rank = position(),
      prize = 1000 - (rank - 1) * 75;
    race.result = { rank, prize };
    wallet.money += prize + race.knockouts * 100;
  } else wallet.money = Math.max(0, wallet.money - 200);
}

export { takeHit, timers, updateCrash, crash, resetActor, end, position, drive };
