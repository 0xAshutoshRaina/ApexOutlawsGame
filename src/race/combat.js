import { game, callout } from '../state.js';
import { abs, CONTACT_PHASE, POLICE_COMBAT_SPEED } from '../config.js';
import { crash, takeHit } from './player.js';
import { RELEASE_PHASE, strikeAim } from './rider-pose.js';
import { LEFT, LEAN_LEFT, readControls } from './controls.js';

// COMBAT
function swing(a, type, side, duration, target, race = game) {
  const weapon = type === 'punch' ? a.weapon : null;
  if (weapon) a.weaponSide = side;
  a.swing = { type, side, target, weapon, elapsed: 0, duration, resolved: false, aim: null };
  a.cooldown = duration;
  race.sound?.(weapon || 'swish');
}
function withinReach(a, b, type, weapon) {
  if (!b?.active || b.crash || b.immune || b.done) return false;
  if (b.fit.police && a.speed < POLICE_COMBAT_SPEED) return false;
  const dx = abs(b.x - a.x),
    dz = abs(b.s - a.s);
  if (weapon) return Math.hypot(dx, dz) <= 3.5;
  return type === 'backhand' ? dx <= 1.9 && dz <= 2.1 : dx <= 2.5 && dz <= 3;
}
function attack(type, race = game) {
  const p = race.player;
  if (!p.active || p.crash) return;
  if (p.cooldown) {
    if (p.cooldown < 0.095) p.queued = type;
    return;
  }
  const armed = type === 'punch' && p.weapon,
    quick = type === 'backhand',
    kick = type === 'kick';
  let nearest = null,
    best = Infinity;
  for (const a of race.actors) {
    if (a === p || !withinReach(p, a, type, armed)) continue;
    const distance = Math.hypot(a.x - p.x, a.s - p.s);
    if (distance < best) {
      nearest = a;
      best = distance;
    }
  }
  if (
    !nearest &&
    race.cop.active &&
    !race.cop.crash &&
    p.speed < POLICE_COMBAT_SPEED &&
    Math.hypot(race.cop.s - p.s, race.cop.x - p.x) < 4
  ) {
    callout(race, 'Accelerate to escape', 0.6);
    return;
  }
  const left = (race.input ?? readControls()) & (LEFT | LEAN_LEFT);
  const side = nearest ? Math.sign(nearest.x - p.x) || 1 : left ? -1 : 1;
  swing(p, type, side, quick ? 0.265 : kick ? 0.52 : armed ? 0.47 : 0.39, nearest, race);
}
function contact(a, { type, target, side, weapon, aim }, seats) {
  const defender = seats.find((seat) => seat.player === target);
  const source = seats.find((seat) => seat.player === a);
  const race = source ?? defender;
  const kick = type === 'kick';
  target.recoil = side;
  target.wobble = 0.54;
  race.impact = { target, side, time: race.clock, kick, offset: aim.offset };
  race.sound?.('snap');
  if (source) source.shake = Math.max(source.shake, kick || weapon ? 0.16 : 0.105);
  if (defender) defender.impact = race.impact;
  if (source && !weapon && type === 'punch' && target.weapon) {
    a.weapon = target.weapon;
    target.weapon = null;
    a.weaponSide = side;
    callout(source, a.weapon + ' stolen');
    if (defender) callout(defender, `${a.name} took your ${a.weapon}`);
    return;
  }
  source?.sound?.(type);
  if (defender) {
    takeHit(side, defender, kick, !!source && !!weapon);
    if (source) callout(source, `${type}  /  ${target.name}`, 0.53);
    return;
  }
  const amount = weapon ? 25 : kick ? 15 : type === 'backhand' ? 12 : 10;
  target.hp = Math.max(0, target.hp - amount);
  if (kick) target.shove = side * 1.5;
  if (!target.hp) crash(target, race);
  else callout(race, `${target.name}  -${amount}`, 0.53);
}

// Both poses must use the same tick, including during simultaneous attacks.
function updateCombat(dt, seats = [game]) {
  const { actors, course, clock } = seats[0];
  for (const a of actors) if (a.swing && a.active && !a.crash) a.swing.elapsed += dt;
  for (const a of actors) {
    const s = a.swing;
    if (!s || a.crash || !a.active) continue;
    if ((s.target?.fit.police && a.speed < POLICE_COMBAT_SPEED) || (s.weapon && s.weapon !== a.weapon)) {
      a.swing = a.queued = null;
      continue;
    }
    const phase = s.elapsed / s.duration;
    const extended = phase >= CONTACT_PHASE && (s.elapsed - dt) / s.duration <= RELEASE_PHASE;
    if (s.target?.active && !s.target.crash) {
      // A long frame can span the whole impact window; sample full extension, never the return stroke.
      s.aim = strikeAim(a, extended ? Math.min(phase, RELEASE_PHASE) : phase, course, clock);
      if (
        !s.resolved &&
        extended &&
        s.aim.connects &&
        withinReach(a, s.target, s.type, s.weapon) &&
        (s.target.x - a.x) * s.side >= 0
      ) {
        s.resolved = true;
        contact(a, s, seats);
      }
    } else s.aim = null;
    if (s.elapsed >= s.duration) a.swing = null;
  }
  for (const seat of seats) {
    const p = seat.player;
    if (!p.cooldown && p.queued) {
      const type = p.queued;
      p.queued = null;
      attack(type, seat);
    }
  }
}

export { attack, swing, updateCombat };
