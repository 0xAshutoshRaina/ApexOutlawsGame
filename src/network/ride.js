import { game } from '../state.js';
import { clamp, mix, ROAD } from '../config.js';
import { readControls } from '../race/controls.js';
import { resetActor } from '../race/player.js';
import { restMotion, stepMotion } from '../race/motion.js';
import { strikeAim } from '../race/rider-pose.js';
import { emit, particles, resetParticles } from '../render/particles.js';
import { followRider } from '../render/renderer.js';
import { sound } from '../audio.js';
import { launchGrid, TICK_RATE } from './protocol.js';
import { Timeline } from './timeline.js';

function poseFromFrame(a, prev, next, t, seconds, grid, dt) {
  a.active = !!prev;
  if (!prev) return;
  next ??= prev;
  const s = mix(prev.s, next.s, t),
    x = mix(prev.x, next.x, t);
  const speed = mix(prev.speed, next.speed, t);
  const lean = mix(prev.lean, next.lean, t);
  const fell = !a.crash && prev.crash;
  const snap = !dt || Math.abs(s - a.s) > 12 || !!a.crash !== !!prev.crash;
  if (snap) a.motion = restMotion(x, s, speed);
  a.crash = prev.crash ? Math.max(0, prev.crash - seconds) : 0;
  a.immune = prev.immune || 0;
  a.fallSide = prev.fallSide ?? 1;
  a.recoil = mix(prev.recoil ?? 0, next.recoil ?? 0, t);
  a.weapon = prev.weapon;
  a.weaponSide = prev.weaponSide;
  a.hp = prev.hp;
  a.nitro = !!prev.nitro;
  a.scraping = !!prev.scraping;
  const swing = prev.swing;
  a.swing = swing
    ? {
        ...swing,
        target: grid[swing.target],
        elapsed: Math.min(swing.duration, swing.elapsed + seconds)
      }
    : null;

  // Integrate only the visual suspension. Never run browser collisions, AI or hit resolution.
  const steps = Math.max(1, Math.ceil(dt * TICK_RATE));
  for (let i = steps; i > 0; i--) {
    const f = snap ? 1 : 1 / i;
    a.s = mix(a.s, s, f);
    a.x = mix(a.x, x, f);
    a.speed = mix(a.speed, speed, f);
    a.lean = mix(a.lean, lean, f);
    stepMotion(a, dt / steps);
  }
  if (Math.abs(game.player.s - s) > 30) return;
  if (fell) for (let i = 0; i < 11; i++) emit(a, 'debris');
  if ((a.crash || a.scraping) && speed > 2 && Math.random() < dt * 35)
    emit(a, 'spark', a.scraping ? Math.sign(x) * 0.46 : 0);
  if (Math.abs(x) > ROAD && Math.random() < dt * 31 * clamp(speed / 100, 0, 1)) emit(a, 'dust');
}

export class OnlineRide {
  timeline = new Timeline();
  seq = 0;
  lastSend = -Infinity;

  constructor(room, slot, link) {
    this.round = room.round;
    this.link = link;
    const total = room.users.length + room.settings.bots;
    followRider(slot, room.users.length);
    resetParticles();
    Object.assign(game, {
      online: true,
      endless: false,
      field: total,
      rank: 1,
      clock: 0,
      countdown: 3,
      paused: false,
      flash: 0,
      shake: 0,
      impact: null,
      messageTime: 0,
      places: null,
      remaining: Infinity,
      response: 0
    });
    this.grid = [...game.actors.slice(0, total), game.cop];
    for (const a of game.actors) a.active = false;
    for (let i = 0; i < total; i++) {
      const a = this.grid[i];
      const { x, s } = launchGrid(i, room.users.length);
      resetActor(a, x, s);
      if (room.users[i]) {
        a.human = true;
        a.name = room.users[i].name;
        a.connected = true;
      } else if ((i - room.users.length) % 4 === 0) a.weapon = (i - room.users.length) % 8 ? 'Club' : 'Chain';
    }
    game.player.fuel = game.player.capacity = 4;
    resetActor(game.cop, 0, 0);
    game.cop.active = false;
    game.cop.heat = 0;
    for (const car of game.traffic) Object.assign(car, { s: -1000, speed: 0, x: 0 });
  }

  controls(strike, now = performance.now()) {
    if (!this.link.joined) return;
    const buttons = game.paused ? 0 : readControls();
    if (buttons === this.buttons && !strike && now - this.lastSend < 250) return;
    if (this.link.send({ type: 'input', round: this.round, seq: ++this.seq, buttons, strike })) {
      this.buttons = buttons;
      this.lastSend = now;
      this.awaiting = true;
    }
  }

  receive(frame) {
    const now = performance.now();
    if (!this.timeline.push(frame, now)) return;
    if (this.awaiting && frame.ack === this.seq) {
      game.response = Math.max(1, Math.round(now - this.lastSend));
      this.awaiting = false;
    }
    // Keep held controls alive at network cadence even on a slow graphics card.
    if (!game.paused) this.controls(undefined, now);
    for (const kind of frame.sounds) sound(kind);
  }

  update(now, dt) {
    const sample = this.timeline.sample(now);
    if (!sample) return;
    const { a, b, t, tick } = sample;
    const seconds = (tick - a.tick) / TICK_RATE;
    const before = Math.ceil(game.countdown);
    game.clock = Math.max(0, tick / TICK_RATE);
    game.countdown = Math.max(0, -tick / TICK_RATE);
    game.state = tick < 0 ? 'countdown' : 'racing';
    if (before !== Math.ceil(game.countdown)) sound(tick < 0 ? 'tick' : 'go');
    game.rank = a.rank;
    game.places = a.humans;
    game.remaining = a.remaining;
    game.player.fuel = mix(a.fuel, b.fuel, t);
    game.shake = a.shake;
    game.flash = a.flash;
    game.message = a.message;
    game.messageTime = a.message ? 1 : 0;
    game.cop.heat = a.heat;
    game.pursuit = this.grid[a.pursuit];
    this.grid.forEach((actor, i) =>
      poseFromFrame(actor, a.actors[i], b.actors[i], t, seconds, this.grid, dt)
    );
    for (const actor of this.grid) {
      if (actor.active && actor.swing?.target?.active) {
        const s = actor.swing;
        s.aim = strikeAim(actor, s.elapsed / s.duration);
      }
    }
    game.impact = a.impact ? { ...a.impact, target: this.grid[a.impact.target] } : null;
    for (const car of game.traffic) car.s = -1000;
    for (const prev of a.cars) {
      const car = game.traffic[prev.slot];
      const next = b.cars.find((c) => c.slot === prev.slot && Math.abs(c.s - prev.s) < 30) ?? prev;
      car.s = mix(prev.s, next.s, t);
      car.x = mix(prev.x, next.x, t);
      car.speed = prev.speed;
    }
    for (let remaining = dt; remaining > 0; remaining -= 1 / TICK_RATE)
      particles(Math.min(1 / TICK_RATE, remaining));
  }
}
