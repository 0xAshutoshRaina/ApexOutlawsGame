import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { game, keys, inGame, contacts, clearInput } from '../src/state.js';
import { GAS, BRAKE, LEFT, LEAN_LEFT, NITRO, readControls } from '../src/race/controls.js';
import {
  chooseTrack,
  tracks,
  difficulty,
  shiftDifficulty,
  bendAhead,
  driftSpeed,
  roadFrame,
  SECTION,
  sectionLayout
} from '../src/tracks.js';
import { resetRace, simulation } from '../src/race/simulation.js';
import { attack, strikeCue, swing, updateCombat } from '../src/race/combat.js';
import { pursuit, trafficStep } from '../src/race/traffic.js';
import { ai } from '../src/race/rivals.js';
import { crash, drive, timers, updateCrash } from '../src/race/player.js';
import { recoveryPose, RECOVERY_TIME, SLIDE_TIME } from '../src/race/recovery.js';
import { stepMotion } from '../src/race/motion.js';
import { riderPose } from '../src/race/rider-pose.js';
import { wallet } from '../src/storage.js';
import { roster, FINISH, ROAD, RAIL } from '../src/config.js';
import { phoneSize, renderSize } from '../src/render/device.js';
import { TILE_LENGTH, waterSampler } from '../src/render/water.js';

beforeEach(() => {
  clearInput();
  game.endless = false;
  wallet.Armor = 0;
  chooseTrack(0);
  while (difficulty.name !== 'Pro') shiftDifficulty(1);
  game.player = {};
  game.rivals = roster.map(([name], id) => ({ name, id, skill: ((id * 7) % 13) / 12 }));
  game.cop = {};
  game.traffic = Array.from({ length: 8 }, (_, i) => ({ truck: i % 3 === 0 }));
  game.actors = [game.player, ...game.rivals, game.cop];
  resetRace(251);
});

test('native resolution follows a desktop viewport and respects DPR and GPU limits', () => {
  assert.deepEqual(renderSize(2560, 1, false, 8192), { width: 1920, height: 1080 });
  assert.deepEqual(renderSize(2560, 1, true, 8192), { width: 2560, height: 1440 });
  assert.deepEqual(renderSize(1920, 3, true, 8192), { width: 3840, height: 2160 });
  assert.deepEqual(renderSize(1440, 1.5, true, 2048), { width: 2048, height: 1152 });
  assert.deepEqual(renderSize(1280, 1, false, 8192), { width: 1280, height: 720 });
});

test('phone rendering preserves the road viewport aspect within pixel, height and GPU budgets', () => {
  assert.deepEqual(phoneSize({ width: 844, height: 390 }, 3, 4096), { width: 960, height: 444 });
  assert.deepEqual(phoneSize({ width: 320, height: 268 }, 3, 4096), { width: 480, height: 402 });
  assert.deepEqual(phoneSize({ width: 1024, height: 768 }, 2, 4096), { width: 720, height: 540 });
  assert.deepEqual(phoneSize({ width: 840, height: 420 }, 2, 768), { width: 768, height: 384 });
});

test('independent fingers steer, slide to lean and release without lifting another throttle source', () => {
  contacts.set(1, 'ArrowUp');
  contacts.set(2, 'ArrowLeft');
  contacts.set(3, 'KeyN');
  assert.equal(readControls(), GAS | LEFT | NITRO);
  for (let i = 0; i < 24; i++) drive(1 / 90);
  assert.ok(game.player.x < 0 && game.player.speed > 0 && game.player.nitro);
  contacts.set(2, 'Home');
  contacts.delete(3);
  keys.add('KeyW');
  contacts.delete(1);
  assert.equal(readControls(), GAS | LEAN_LEFT);
  contacts.set(4, 'ArrowDown');
  assert.equal(readControls(), GAS | LEAN_LEFT | BRAKE);
  const before = game.player.speed;
  drive(1 / 90);
  assert.ok(game.player.speed < before);
  clearInput();
  assert.equal(readControls(), 0);
});

test('tire spray samples the visible side of the wet mask and never the shoulder', () => {
  // A wet band in the top half of a synthetic CanvasTexture, dry everywhere else.
  const data = new Uint8ClampedArray(8 * 8 * 4);
  data.fill(255, data.length / 2);
  const water = waterSampler({ width: 8, getContext: () => ({ getImageData: () => ({ data }) }) });
  assert.ok(water(0.8 * TILE_LENGTH, 1, 0) > 0.9);
  assert.equal(water(0.25 * TILE_LENGTH, 1, 0), 0);
  assert.equal(water(-0.2 * TILE_LENGTH, ROAD + 0.01, 0.31), 0);
  assert.ok(water(1.8 * TILE_LENGTH, 1, 0) > 0.9);
});

test('a punch resolves once at contact, not when the key goes down', () => {
  const rival = game.rivals[1];
  Object.assign(rival, { x: 1.4, s: 0 });
  attack('punch');
  assert.equal(game.player.swing.side, 1);
  updateCombat(0.1);
  assert.equal(rival.hp, 40);
  updateCombat(0.06);
  assert.equal(rival.hp, 30);
  updateCombat(0.16);
  assert.equal(rival.hp, 30);
  assert.ok(rival.recoil > 0);
});

test('moving out of range during wind-up dodges a strike', () => {
  const rival = game.rivals[0];
  attack('punch');
  assert.equal(game.player.swing.side, -1);
  rival.s = 3.1;
  updateCombat(0.17);
  assert.equal(game.player.weapon, null);
  assert.equal(rival.weapon, 'Chain');
});

test('steal first, then knock down at weapon range for one bonus', () => {
  const rival = game.rivals[0];
  game.player.speed = 120;
  Object.assign(rival, { x: -1.26, s: 0, speed: 120 });
  assert.equal(strikeCue(game.player, game.actors).action, 'Steal');
  attack('punch');
  updateCombat(0.42);
  assert.equal(game.player.weapon, 'Chain');
  assert.equal(rival.hp, 40);
  rival.x = -2.48;
  game.rivals[1].x = 4;
  timers(game.player, 0.55);
  assert.equal(strikeCue(game.player, game.actors).action, 'Swing');
  attack('punch');
  updateCombat(0.19);
  assert.ok(rival.crash > 0);
  updateCombat(0.2);
  assert.equal(game.knockouts, 1);
  assert.equal(rival.hp, 0);
  assert.match(game.message, /Chain.*down.*\$100/);
});

test('a clean pass unseats a fresh rival at impact; an early strike only glances', () => {
  for (const type of ['punch', 'kick', 'backhand']) {
    resetRace(251);
    const p = game.player,
      rival = game.rivals[1];
    p.speed = 160;
    Object.assign(rival, { x: 1.18, s: 0.82, speed: 142 });
    assert.equal(strikeCue(p, game.actors).action, 'Strike');
    attack(type);
    updateCombat(0.08);
    assert.equal(rival.crash, 0);
    rival.s = 0.1;
    updateCombat(0.15);
    assert.ok(rival.crash > 0);
    assert.equal(game.knockouts, 1);
    assert.match(game.message, /Perfect hit/);
  }
  resetRace(251);
  game.player.speed = 140;
  const rival = game.rivals[1];
  Object.assign(rival, { x: 1.12, s: 0.5, speed: 140 });
  assert.equal(strikeCue(game.player, game.actors), null);
  attack('kick');
  updateCombat(0.22);
  assert.equal(rival.crash, 0);
  assert.equal(rival.hp, 25);
  assert.ok(rival.shove > 0);
});

test('bot weapon contact throws a rider, but not through the remount shield', () => {
  const p = game.player,
    rival = game.rivals[0];
  Object.assign(p, { speed: 141, weapon: 'Chain' });
  Object.assign(rival, { x: -1.82, s: 0.45, speed: 146, weapon: 'Club' });
  swing(rival, 'punch', 1, 0.6, p);
  updateCombat(0.25);
  assert.ok(p.crash > 0);
  assert.equal(p.weapon, null);
  assert.equal(p.fallSide, 1);
  assert.equal(game.knockouts, 0);
  updateCrash(p, RECOVERY_TIME);
  swing(rival, 'punch', 1, 0.6, p);
  updateCombat(0.25);
  assert.ok(p.immune > 0 && !p.crash);
});

test('a Street rival can time a pass after riding clear; swerving during wind-up avoids the knockdown', () => {
  shiftDifficulty(-1);
  for (const dodge of [false, true]) {
    resetRace(251);
    game.state = 'racing';
    const p = game.player;
    const rival = game.rivals[7];
    for (const other of game.rivals) other.active = other === rival;
    rival.s = 25;
    for (let i = 0; i < 360; i++) ai(rival, 1 / 90);
    assert.equal(rival.swing, null);
    Object.assign(p, { s: 390, speed: 128 });
    Object.assign(rival, { s: 390, x: 1.25, speed: 128 });
    for (const a of [p, rival]) Object.assign(a.motion, { x: a.x, s: a.s, speed: a.speed });
    keys.add('KeyW');
    for (let i = 0; i < 12; i++) simulation(1 / 90);
    assert.equal(rival.swing?.target, p);
    assert.equal(p.crash, 0);
    if (dodge) keys.add('KeyQ');
    for (let i = 0; i < 40; i++) simulation(1 / 90);
    assert.equal(!!p.crash, !dodge);
  }
});

test('rivals can knock each other out without paying the player or shaking their camera', () => {
  const [attacker, , victim] = game.rivals;
  for (const a of game.rivals) a.active = a === attacker || a === victim;
  Object.assign(attacker, { x: 1.21, s: 16, speed: 135, attackIn: 0 });
  Object.assign(victim, { x: 0, s: 17, speed: 130 });
  game.state = 'racing';
  game.clock = 12;
  for (let i = 0; i < 50; i++) simulation(1 / 90);
  assert.ok(victim.crash > 0);
  assert.equal(game.knockouts, 0);
  assert.equal(game.impact, null);
  assert.equal(game.shake, 0);
});

test('locking onto a distant rider cannot land an invisible blow, steal or weapon hit', () => {
  const rival = game.rivals[0];
  for (const [type, weapon, x, s] of [
    ['punch', null, -2.25, 0],
    ['kick', null, -1.1, 2.2],
    ['backhand', null, -1.7, 1.2],
    ['punch', 'Club', -2.6, 0],
    ['punch', 'Chain', -3.3, 0]
  ]) {
    resetRace(251);
    game.player.weapon = weapon;
    Object.assign(rival, { x, s });
    game.rivals[1].x = 4;
    attack(type);
    assert.equal(game.player.swing.target, rival);
    updateCombat(0.6);
    assert.equal(rival.hp, 40);
    assert.equal(rival.weapon, 'Chain');
    assert.equal(rival.recoil, 0);
    assert.equal(rival.shove, 0);
    assert.equal(game.impact, null);
  }
});

test('leaning away dodges inside lock range and closing into full extension hits only once', () => {
  const rival = game.rivals[1];
  Object.assign(rival, { x: 1.34, s: 0, lean: 0.54 });
  stepMotion(rival, 1 / 90);
  attack('punch');
  updateCombat(0.156);
  assert.equal(rival.hp, 40);
  rival.lean = 0;
  stepMotion(rival, 1 / 90);
  updateCombat(0.012);
  assert.equal(rival.hp, 30);
  updateCombat(0.012);
  assert.equal(rival.hp, 30);
});

test('a kick and a backhand still make close contact; a rival cannot punch across a lane', () => {
  const p = game.player,
    rival = game.rivals[1];
  Object.assign(rival, { x: 1.28, s: 0 });
  attack('backhand');
  updateCombat(0.3);
  assert.equal(rival.hp, 28);
  timers(p, 0.4);
  attack('kick');
  updateCombat(0.35);
  assert.equal(rival.hp, 13);
  assert.equal(rival.shove, 1.5);
  p.speed = 170;
  rival.x = 2.4;
  swing(rival, 'punch', -1, 0.4, p);
  updateCombat(0.24);
  assert.equal(p.speed, 170);
  assert.equal(p.recoil, 0);
});

test('a rider who loses their weapon during wind-up cannot land the stolen weapon', () => {
  const rival = game.rivals[0];
  Object.assign(rival, { x: -1.31, s: 0 });
  game.player.speed = 140;
  attack('punch');
  updateCombat(0.11);
  swing(rival, 'punch', 1, 0.47, game.player);
  updateCombat(0.055);
  assert.equal(game.player.weapon, 'Chain');
  assert.equal(rival.swing, null);
  updateCombat(0.2);
  assert.equal(game.player.speed, 140);
  assert.equal(game.player.recoil, 0);
});

test('suspension and seat respond to braking, acceleration, cornering, settling and a fall', () => {
  const p = game.player;
  p.speed = p.motion.speed = 130;
  const neutral = riderPose(p);
  function hold(key) {
    keys.clear();
    if (key) keys.add(key);
    for (let i = 0; i < 45; i++) {
      drive(1 / 90);
      stepMotion(p, 1 / 90);
    }
  }
  hold('KeyS');
  assert.ok(p.motion.front.travel > 0.045 && p.motion.rear.travel < 0 && p.motion.pitch < 0);
  assert.ok(riderPose(p).z < neutral.z - 0.035);
  hold('KeyN');
  assert.ok(p.motion.rear.travel > 0.035 && p.motion.front.travel < 0 && p.motion.pitch > 0);
  assert.ok(riderPose(p).z > neutral.z + 0.035);
  hold('KeyD');
  assert.ok(riderPose(p).x > 0.04);
  p.speed = 0;
  hold(null);
  hold(null);
  assert.ok(Math.abs(p.motion.front.travel) < 0.001 && Math.abs(p.motion.rear.travel) < 0.001);
  hold('KeyW');
  crash(p);
  assert.equal(p.motion.heave, 0);
  assert.equal(p.motion.pitch, 0);
});

test('throttle-only play cannot cruise to victory on any Pro route', () => {
  keys.add('KeyW');
  for (const [i, course] of tracks.entries()) {
    chooseTrack(i);
    resetRace(251);
    for (let t = 0; t < 300 * 90 && inGame(); t++) simulation(1 / 90);
    assert.ok(game.state === 'busted' || game.result?.rank > 1, course.name);
  }
});

test('steering against the bend, braking and fighting can complete each Pro course on the base bike', () => {
  for (const [i, course] of tracks.entries()) {
    chooseTrack(i);
    resetRace(251);
    for (let t = 0; t < 180 * 90 && inGame(); t++) {
      if (t % 8 === 0) {
        const p = game.player,
          { limit } = bendAhead(p.s);
        const car = game.traffic
          .filter((c) => c.s >= p.s - 4 && c.s <= p.s + 65)
          .sort((a, b) => a.s - b.s)[0];
        const correction = (car ? -Math.sign(car.x) * 1.39 : 0) - p.x - p.drift * 0.13;
        keys.clear();
        keys.add('KeyW');
        if (Math.abs(correction) > 0.19) keys.add(correction > 0 ? 'KeyD' : 'KeyA');
        if (Math.abs(correction) > 1.17) keys.add(correction > 0 ? 'KeyE' : 'KeyQ');
        if (p.speed > limit + 15) keys.add('KeyS');
        if (limit > 213 && p.fuel > 0 && p.speed > 84) keys.add('KeyN');
        if (
          !p.cooldown &&
          game.state === 'racing' &&
          game.actors.some((a) => a !== p && a.active && Math.hypot(a.s - p.s, a.x - p.x) < 2.68)
        )
          attack('punch');
      }
      simulation(1 / 90);
    }
    assert.equal(game.state, 'finished', course.name);
    assert.ok(game.player.s >= FINISH);
    assert.equal(game.checkpoint, 2);
    assert.ok(game.result.rank >= 1 && game.result.rank <= 13);
  }
});

test('braking reduces sideways drift and Outlaw penalizes the same corner more than Street', () => {
  chooseTrack(3);
  shiftDifficulty(-1);
  const fast = Math.abs(driftSpeed(50, 175));
  assert.ok(Math.abs(driftSpeed(50, 110)) < fast);
  shiftDifficulty(2);
  assert.ok(Math.abs(driftSpeed(50, 175)) > fast);
});

test('vehicles follow the 3D grade and the road banks smoothly toward the inside of both turns', () => {
  for (const [i, course] of tracks.entries()) {
    chooseTrack(i);
    let previous = roadFrame(0).roll;
    const turns = new Set();
    for (let s = 1; s <= FINISH; s++) {
      const { yaw, pitch, roll } = roadFrame(s);
      const dx = (course.center(s + 1) - course.center(s - 1)) / 2;
      const dy = (course.hill(s + 1) - course.hill(s - 1)) / 2;
      assert.ok(Math.abs(Math.tan(yaw) + dx) < 1e-6);
      assert.ok(Math.abs(Math.tan(pitch) * Math.hypot(1, dx) - dy) < 1e-6);
      assert.ok(Math.abs(roll - previous) < 0.01, `${course.name} bank discontinuity at ${s}m`);
      const bend = course.center(s + 1) + course.center(s - 1) - 2 * course.center(s);
      if (Math.abs(bend) > 0.004) {
        assert.ok(roll * bend < 0, `${course.name} banking away from turn at ${s}m`);
        turns.add(Math.sign(roll));
      }
      previous = roll;
    }
    assert.equal(turns.size, 2, course.name);
  }
});

test('streamed courses vary crossing spacing, keep landmarks clear and reproduce on reload', () => {
  const layouts = new Set();
  for (const course of tracks) {
    const spans = [],
      marks = new Set();
    for (let begin = 0; begin < FINISH; begin += SECTION) {
      const { span, landmark, board } = sectionLayout(begin, course);
      if (span) {
        assert.ok(span.start > 0 && span.end < SECTION && span.end > span.start);
        assert.ok(!landmark && (!board || board > span.end));
        spans.push(begin + span.start);
      }
      if (landmark) marks.add(landmark);
    }
    assert.ok(marks.size >= 2);
    const gaps = spans.slice(1).map((s, i) => s - spans[i]);
    assert.ok(new Set(gaps).size >= 4);
    layouts.add(spans.join(','));
    const remote = sectionLayout(SECTION * 56, course);
    assert.ok(remote.span);
    sectionLayout(0, course);
    assert.deepEqual(sectionLayout(SECTION * 56, course), remote);
  }
  assert.equal(layouts.size, tracks.length);
});

test('a brief shoulder excursion preserves momentum and allows an immediate return to the road', () => {
  for (const side of [-1, 1]) {
    resetRace(251);
    const p = game.player;
    p.x = side * (ROAD - 0.01);
    p.speed = 190;
    const outward = side < 0 ? 'KeyA' : 'KeyD';
    const inward = side < 0 ? 'KeyD' : 'KeyA';
    keys.clear();
    keys.add('KeyW');
    keys.add(outward);
    for (let i = 0; i < 18; i++) drive(1 / 90);
    assert.ok(Math.abs(p.x) > ROAD);
    assert.ok(p.speed > 170 && p.speed < 190);
    keys.delete(outward);
    keys.add(inward);
    for (let i = 0; i < 36; i++) drive(1 / 90);
    assert.ok(Math.abs(p.x) < ROAD);
    assert.ok(p.speed > 160 && p.s > 26);
    assert.equal(p.crash, 0);
  }
});

test('the extra pavement on either side supports boost, outside overtakes and full kicks', () => {
  for (const side of [-1, 1]) {
    resetRace(251);
    const p = game.player;
    Object.assign(p, { x: side * 5.8, speed: 184 });
    keys.add('KeyW');
    keys.add('KeyN');
    for (let i = 0; i < 18; i++) drive(1 / 90);
    assert.ok(p.nitro && p.speed > 190 && !p.scraping);

    const rival = game.rivals[0];
    Object.assign(rival, { x: side * 4.4, s: 150, speed: 150 });
    Object.assign(game.traffic[0], { x: side * 3.5, s: 180, speed: 60 });
    for (let i = 0; i < 36; i++) ai(rival, 1 / 90);
    assert.ok(side * rival.x > 5.4 && Math.abs(rival.x) < ROAD);
    const from = rival.x;
    rival.shove = side * 1.5;
    timers(rival, 0.5);
    assert.ok(side * (rival.x - from) > 1.49 && Math.abs(rival.x) < RAIL);
  }
});

test('an opening lane change leaves room for both bikes while the rider snatches the chain', () => {
  const p = game.player,
    rival = game.rivals[0];
  keys.add('ArrowUp');
  for (let i = 0; i < 340; i++) simulation(1 / 90);
  keys.add('ArrowLeft');
  attack('punch');
  for (let i = 0; i < 20; i++) {
    simulation(1 / 90);
    assert.ok(p.x - rival.x >= 1);
  }
  assert.equal(p.weapon, 'Chain');
  assert.ok(p.x < -0.5 && p.speed > 25);
});

test('the police hold the outside flank through a wide bend and move inside before the rail', () => {
  const p = game.player;
  game.state = 'racing';
  Object.assign(p, { s: 1500, speed: 106 });
  pursuit(1 / 90);
  Object.assign(game.cop, { caught: true, flank: 1, s: p.s, x: 5.9 });
  p.x = 5.6;
  for (let i = 0; i < 90; i++) {
    p.s += p.speed / 324;
    pursuit(1 / 90);
  }
  assert.ok(game.cop.x > p.x + 1.35 && game.cop.x < RAIL);
  for (let i = 0; i < 140; i++) {
    p.x = Math.min(RAIL - 0.6, p.x + 0.07);
    p.s += p.speed / 324;
    pursuit(1 / 90);
    assert.ok(Math.abs(game.cop.x) < RAIL);
    if (Math.abs(p.s - game.cop.s) < 1.5) assert.ok(Math.abs(game.cop.x - p.x) > 0.9);
  }
  assert.ok(game.cop.x < p.x - 1.4 && game.cop.x > p.x - 2.5);
});

test('traffic uses the wider lane without clipping the shoulder or leaving the centre safe', () => {
  const outside = new Set();
  let inside = false;
  for (let n = 0; n < 50; n++) {
    game.nextCar = game.player.s + 165;
    for (const car of game.traffic) car.s = -1000;
    trafficStep(1 / 90);
    for (const car of game.traffic) {
      if (car.s < 0) continue;
      const x = Math.abs(car.x);
      assert.ok(Math.sign(car.speed) === Math.sign(car.x) && x + 1.15 < ROAD);
      if (x > 4.5) outside.add(Math.sign(car.x));
      if (x < 1.65) inside = true;
    }
  }
  assert.ok(inside && outside.size === 2);
});

test('a guardrail scrape keeps rolling under throttle, then releases when steering away', () => {
  const p = game.player;
  p.x = ROAD + 0.2;
  p.speed = 190;
  keys.add('ArrowUp');
  keys.add('ArrowRight');
  for (let i = 0; i < 360; i++) drive(1 / 90);
  assert.ok(p.scraping && p.speed > 35 && p.speed < 60);
  assert.equal(p.crash, 0);
  const distance = p.s;
  keys.delete('ArrowRight');
  keys.add('ArrowLeft');
  for (let i = 0; i < 54; i++) drive(1 / 90);
  assert.ok(!p.scraping && p.x < ROAD && p.s > distance + 6);
  assert.ok(p.speed > 55);
});

test('the shoulder allows acceleration, coasting and deliberate braking without nitro', () => {
  const p = game.player;
  p.x = ROAD + 0.7;
  keys.add('KeyW');
  keys.add('KeyN');
  for (let i = 0; i < 300; i++) drive(1 / 90);
  assert.equal(p.speed, 60);
  assert.equal(p.fuel, p.capacity);
  keys.clear();
  for (let i = 0; i < 90; i++) drive(1 / 90);
  assert.ok(p.speed > 30 && p.speed < 60);
  keys.add('KeyS');
  for (let i = 0; i < 90; i++) drive(1 / 90);
  assert.equal(p.speed, 0);
});

test('a steep impact still throws the rider off', () => {
  const p = game.player;
  p.x = RAIL - 0.57;
  p.speed = 60;
  keys.add('KeyE');
  drive(1 / 90);
  assert.ok(p.crash > 0);
});

test('ordinary steering ramps up, releases immediately and leaves sharp leans responsive', () => {
  const p = game.player;
  p.speed = 140;
  keys.add('KeyD');
  drive(1 / 90);
  const tap = p.x;
  for (let i = 0; i < 16; i++) drive(1 / 90);
  assert.ok(tap > 0 && tap < (p.x / 17) * 0.5);
  keys.clear();
  const before = p.x;
  drive(1 / 90);
  assert.ok(Math.abs(p.x - before) < tap);
  keys.add('KeyQ');
  drive(1 / 90);
  assert.ok(p.x < before - tap * 4);
});

test('the rider sprints to the parked bike in under a second and remounts before throttle resumes', () => {
  const p = game.player;
  p.x = 5.3;
  p.speed = 145;
  p.weapon = 'Club';
  game.state = 'racing';
  keys.add('KeyW');
  crash(p);
  assert.equal(p.weapon, null);
  for (let i = 0; i < 108; i++) drive(1 / 90);
  const parked = p.s;
  assert.ok(parked > 0);
  const start = recoveryPose(p.crash);
  attack('punch');
  assert.equal(p.swing, null);
  for (let i = 0; i < 81; i++) drive(1 / 90);
  const arrival = recoveryPose(p.crash);
  assert.ok(start.z - arrival.z > 2.8 && arrival.z < 0.5 && arrival.x < start.x);
  assert.equal(p.speed, 0);
  assert.equal(p.s, parked);
  assert.equal(p.x, 5.3);
  for (let i = 0; i < 74; i++) drive(1 / 90);
  assert.ok(p.speed > 0 && p.immune > 0 && p.s > parked);
  assert.equal(p.crash, 0);
  assert.equal(game.state, 'racing');
});

test('after landing, the rider spots the stopped bike before turning and sprinting to it', () => {
  const pose = (time) => recoveryPose(RECOVERY_TIME - time);
  const landing = pose(SLIDE_TIME),
    spotting = pose(1.06),
    ready = pose(1.26);
  assert.ok(spotting.look > 0.9 && spotting.rise > 0.99);
  assert.equal(landing.z, ready.z);
  assert.equal(spotting.run, 0);
  assert.ok(ready.turn > spotting.turn);
  const run = pose(1.72);
  assert.ok(run.sprint > 0.9 && run.z < spotting.z - 2 && run.z > 1);
  assert.ok(run.x < spotting.x && run.fall === 1);
  const mounted = pose(RECOVERY_TIME);
  assert.equal(mounted.z, 0);
  assert.equal(mounted.x, 0);
  assert.equal(mounted.camera, 0);
});

test('a blow toward the rail sends the dismounted rider back onto the road', () => {
  for (const side of [-1, 1]) {
    resetRace(251);
    const p = game.player;
    p.x = side * (RAIL - 0.56);
    crash(p, game, side);
    assert.equal(p.fallSide, -side);
    const landing = recoveryPose(RECOVERY_TIME - SLIDE_TIME);
    assert.ok(Math.abs(p.x + p.fallSide * landing.x) < ROAD);
  }
});

test('repeated falls and rival punches cost time without ending the race', () => {
  const p = game.player;
  const a = game.rivals[0];
  a.weapon = null;
  game.state = 'racing';
  assert.ok(!('hp' in p));
  for (let i = 0; i < 25; i++) {
    p.speed = 150;
    a.s = p.s;
    a.x = p.x + 1;
    swing(a, 'punch', -1, 0.4, p);
    updateCombat(0.2);
    assert.ok(p.speed < 150);
    crash(p);
    updateCrash(p, RECOVERY_TIME);
    assert.equal(p.crash, 0);
    assert.ok(p.immune > 0);
    crash(p);
    assert.equal(p.crash, 0);
    timers(p, p.immune);
  }
  assert.equal(game.state, 'racing');
  assert.equal(game.result, null);
});

test('rivals and traffic pass outside the recovery path while the clock runs', () => {
  const p = game.player;
  game.state = 'racing';
  p.s = 500;
  p.x = -0.7;
  crash(p);
  const rival = game.rivals[0];
  Object.assign(rival, { s: p.s - 31, speed: 165, x: 0 });
  const car = game.traffic[0];
  Object.assign(car, { s: p.s + 25, speed: -78, x: -1.3, lane: -1.3 });
  for (let i = 0; i < 140; i++) {
    simulation(1 / 90);
    if (Math.abs(rival.s - p.s) < 3) assert.ok(Math.abs(rival.x) > 1.9);
    if (Math.abs(car.s - p.s) < 4) assert.ok(Math.abs(car.x) > 2.5);
  }
  assert.ok(rival.s > p.s && car.s < p.s && p.crash > 0 && game.clock > 1.5);
});

test('a stopped rider is arrested on contact, not from a distance, even while spamming attacks', () => {
  game.state = 'racing';
  const p = game.player;
  p.s = 1500;
  p.weapon = 'Chain';
  pursuit(1 / 90);
  assert.ok(game.cop.active && game.cop.s < p.s - 10);
  assert.equal(game.state, 'racing');
  for (let i = 0; i < 180 && inGame(); i++) {
    attack(['punch', 'backhand', 'kick'][i % 3]);
    timers(p, 1 / 90);
    pursuit(1 / 90);
    if (inGame()) updateCombat(1 / 90);
  }
  assert.ok(Math.abs(game.cop.s - p.s) <= 3);
  assert.equal(game.state, 'busted');
  assert.equal(game.cop.hp, 40);
});

test('braking during a swing cancels police contact; moving combat and the four-second pursuit still work', () => {
  game.state = 'racing';
  const p = game.player;
  p.s = 1500;
  p.speed = 100;
  pursuit(1 / 90);
  Object.assign(game.cop, { s: p.s, x: 1.55, caught: true });
  attack('kick');
  assert.equal(p.swing.target, game.cop);
  p.speed = 8;
  updateCombat(0.24);
  assert.equal(game.cop.hp, 40);
  assert.equal(p.swing, null);
  timers(p, 0.6);
  attack('punch');
  assert.equal(p.swing, null);
  assert.equal(game.message, 'Accelerate to escape');
  p.speed = 90;
  attack('punch');
  updateCombat(0.4);
  assert.equal(game.cop.hp, 30);
  p.speed = 55;
  for (let i = 0; i < 360; i++) {
    assert.equal(game.state, 'racing');
    p.s += p.speed / 324;
    pursuit(1 / 90);
  }
  assert.equal(game.state, 'busted');
});

test('the low-speed police lock leaves nearby rivals targetable', () => {
  game.state = 'racing';
  const p = game.player;
  p.s = 3500;
  p.speed = 12;
  game.checkpoint = 1;
  pursuit(1 / 90);
  Object.assign(game.cop, { s: p.s, x: 1.1 });
  const rival = game.rivals[1];
  Object.assign(rival, { s: p.s, x: -1.5 });
  attack('punch');
  assert.equal(p.swing.target, rival);
  updateCombat(0.18);
  assert.equal(rival.hp, 30);
  assert.equal(game.cop.hp, 40);
});

test('the officer waits out a fall and the remount shield rather than arresting during recovery', () => {
  game.state = 'racing';
  game.player.s = 1500;
  crash(game.player);
  for (let i = 0; i < 4.5 * 90; i++) {
    drive(1 / 90);
    pursuit(1 / 90);
  }
  assert.equal(game.state, 'racing');
  assert.ok(game.player.immune > 0);
  assert.equal(game.cop.heat, 0);
  for (let i = 0; i < 45 && inGame(); i++) {
    drive(1 / 90);
    pursuit(1 / 90);
  }
  assert.equal(game.state, 'busted');
});

test('armor extends protection without restoring a health pool', () => {
  const p = game.player;
  crash(p);
  updateCrash(p, RECOVERY_TIME);
  const base = p.immune;
  wallet.Armor = 3;
  resetRace(251);
  crash(p);
  updateCrash(p, RECOVERY_TIME);
  assert.ok(p.immune > base && !('hp' in p));
});

test('endless traffic and opponents continue past the finish and after knockdowns', () => {
  game.endless = true;
  game.state = 'racing';
  game.rivals[0].active = false;
  for (const distance of [FINISH - 1, FINISH * 3, FINISH * 9]) {
    game.player.s = distance;
    game.player.speed = 190;
    for (let i = 0; i < 10; i++) simulation(1 / 90);
    assert.equal(game.state, 'racing');
    assert.ok(game.player.s > distance);
    assert.ok(game.traffic.some((car) => car.s > distance));
    assert.ok(game.rivals.every((a) => a.active && !a.done && Math.abs(a.s - distance) < 230));
    assert.equal(game.cop.active, false);
  }
  assert.equal(game.result, null);
});
