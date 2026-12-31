import { game, callout } from '../state.js';
import { abs, CONTACT_PHASE, POLICE_COMBAT_SPEED } from '../config.js';
import { crash, takeHit } from './player.js';
import { RELEASE_PHASE, strikeAim } from './rider-pose.js';
import { LEFT, LEAN_LEFT, readControls } from './controls.js';

export const FIGHT_SPEED = 40;
const CLEAN_GAP = 0.36;

// COMBAT
function swing(a, type, side, duration, target, race = game) {
  const weapon = type === 'punch' ? a.weapon : null;
  if (weapon) a.weaponSide = side;
  a.swing = { type, side, target, weapon, elapsed: 0, duration, resolved: false, aim: null };
  a.cooldown = duration;
  if (a.human || target?.human) race.sound?.(weapon || 'swish');
}
function withinReach(a, b, type, weapon) {
  if (!b?.active || b.crash || b.immune || b.done) return false;
  if (b.fit.police && a.speed < POLICE_COMBAT_SPEED) return false;
  const dx = abs(b.x - a.x),
    dz = abs(b.s - a.s);
  if (weapon) return Math.hypot(dx, dz) <= 3.5;
  return type === 'backhand' ? dx <= 1.9 && dz <= 2.1 : dx <= 2.5 && dz <= 3;
}
export function gapAtImpact(a, b, duration) {
  return b.s - a.s + ((b.speed - a.speed) * duration * CONTACT_PHASE) / 3.6;
}

function lineUp(p, type, actors) {
  const weapon = type === 'punch' && p.weapon;
  const duration = type === 'backhand' ? 0.265 : type === 'kick' ? 0.52 : weapon ? 0.47 : 0.39;
  let target = null,
    best = Infinity;
  for (const a of actors) {
    if (a === p || !withinReach(p, a, type, weapon)) continue;
    const distance = Math.hypot(a.x - p.x, a.s - p.s);
    if (distance < best) {
      target = a;
      best = distance;
    }
  }
  return { target, duration };
}

// A square hit at riding speed can unseat either rider. Glancing hits and grid shoves cannot.
function cleanHit(a, b, gap = b.s - a.s) {
  return Math.min(a.speed, b.speed) >= FIGHT_SPEED && abs(gap) <= CLEAN_GAP && abs(b.x - a.x) <= 1.5;
}

export function strikeCue(p, actors) {
  if (p.crash || p.swing || p.cooldown) return null;
  const { target, duration } = lineUp(p, 'punch', actors);
  if (!target) return null;
  const gap = gapAtImpact(p, target, duration);
  if (!p.weapon && !target.weapon && !cleanHit(p, target, gap)) return null;
  const side = Math.sign(target.x - p.x) || 1;
  const predicted = { ...target, s: p.s + gap };
  const swing = { type: 'punch', side, weapon: p.weapon, target: predicted };
  if (!strikeAim({ ...p, swing }, CONTACT_PHASE).connects) return null;
  return { target, action: p.weapon ? 'Swing' : target.weapon ? 'Steal' : 'Strike' };
}

function attack(type, race = game) {
  const p = race.player;
  if (!p.active || p.crash) return;
  if (p.cooldown) {
    if (p.cooldown < 0.095) p.queued = type;
    return;
  }
  const { target, duration } = lineUp(p, type, race.actors);
  if (
    !target &&
    race.cop.active &&
    !race.cop.crash &&
    p.speed < POLICE_COMBAT_SPEED &&
    Math.hypot(race.cop.s - p.s, race.cop.x - p.x) < 4
  ) {
    callout(race, 'Accelerate to escape', 0.6);
    return;
  }
  const left = (race.input ?? readControls()) & (LEFT | LEAN_LEFT);
  const side = target ? Math.sign(target.x - p.x) || 1 : left ? -1 : 1;
  swing(p, type, side, duration, target, race);
}

function contact(a, { type, target, side, weapon, aim }, seats, perfect, clash) {
  const defender = seats.find((seat) => seat.player === target);
  const source = seats.find((seat) => seat.player === a);
  const race = source ?? defender;
  const kick = type === 'kick';
  const steal = !weapon && type === 'punch' && target.weapon;
  const decisive = !!weapon || (perfect && !clash && !steal);
  target.recoil = side;
  target.wobble = 0.54;
  if (race) {
    race.impact = { target, side, time: race.clock, kick, offset: aim.offset };
    race.sound?.('snap');
    if (source) source.shake = Math.max(source.shake, decisive ? 0.22 : kick ? 0.16 : 0.105);
    if (defender) defender.impact = race.impact;
  }
  if (steal) {
    a.weapon = steal;
    target.weapon = null;
    if (target.swing?.weapon) target.swing = target.queued = null;
    a.weaponSide = side;
    if (source) callout(source, a.weapon + ' stolen');
    if (defender) callout(defender, `${a.name} took your ${a.weapon}`);
    return;
  }
  source?.sound?.(type);
  const amount = kick ? 15 : type === 'backhand' ? 12 : 10;
  if (!defender) target.hp = decisive ? 0 : Math.max(0, target.hp - amount);
  if (decisive || (!defender && !target.hp)) {
    crash(target, defender ?? source ?? null, side);
    if (source) {
      const rival = !target.human && target !== source.cop;
      if (rival) source.knockouts++;
      const reason = weapon || (decisive ? 'Perfect hit' : 'Knockdown');
      const bonus = rival && !source.endless && !source.online;
      const result = target === source.cop ? 'Police evaded' : `${target.name} down`;
      if (!a.crash) callout(source, `${reason}  /  ${result}${bonus ? '  +$100' : ''}`);
    }
    if (defender) callout(defender, `${a.name} knocked you off`, 0.9);
  } else if (defender) {
    takeHit(side, defender, kick);
    if (source) callout(source, clash ? 'Clash' : `${type}  /  ${target.name}`, 0.53);
  } else {
    if (kick) target.shove = side * 1.5;
    if (source) callout(source, `${target.name}  -${amount}`, 0.53);
  }
}

// Both poses must use the same tick, including during simultaneous attacks.
function updateCombat(dt, seats = [game]) {
  const { actors, course, clock } = seats[0];
  const hits = [];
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
        hits.push({ a, s, perfect: cleanHit(a, s.target) });
      }
    } else s.aim = null;
    if (s.elapsed >= s.duration) a.swing = null;
  }
  // Bare strikes meeting on the same tick deflect. A disarm must beat the weapon to contact.
  for (const { a, s, perfect } of hits) {
    if (s.target.crash || (a.crash && !s.weapon)) continue;
    const counter = !s.weapon && hits.find((hit) => hit.a === s.target && hit.s.target === a);
    if (counter && counter.s.weapon) continue;
    contact(a, s, seats, perfect, !!counter);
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
