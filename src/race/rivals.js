import { game } from '../state.js';
import { abs, clamp, sin, ease, FINISH, ROAD, RIDER_LINE } from '../config.js';
import { FIGHT_SPEED, gapAtImpact, swing } from './combat.js';
import { timers, updateCrash, resetActor, makeRoom } from './player.js';
import { heading, bendAhead, difficulty } from '../tracks.js';
import { passingLane } from './recovery.js';

// AI
function fight(a, race, level) {
  if (a.attackIn || a.swing || a.wobble || a.speed < FIGHT_SPEED) return;
  const { player, actors } = race;
  const gap = abs(player.s - a.s);
  let target = player;
  if (gap > 3.5) {
    // Contest a close pass in the visible pack, not a distant off-screen elimination.
    if (gap > 24 || race.clock < 6 || (a.skill < 0.5 && !a.weapon)) return;
    target = actors.find(
      (b) =>
        !b.human &&
        b !== race.cop &&
        b.active &&
        !b.crash &&
        b.s > a.s &&
        b.s < a.s + 2 &&
        a.speed > b.speed + 3 &&
        abs(a.x - b.x) < 1.65
    );
  }
  if (!target?.active || target.crash || target.immune || target.speed < FIGHT_SPEED) return;
  const lateral = target.x - a.x;
  // Leave room to beat a rider with a fast pass. Less skilled riders need more time to line up.
  const reaction = a.skill + level.aggression;
  if (abs(target.speed - a.speed) > 9 + 10 * reaction) return;
  if (abs(lateral) > (a.weapon ? 2.25 : 1.65) || abs(target.s - a.s) > 1.85) return;
  const type =
    a.weapon || target.weapon ? 'punch' : target.s < a.s ? 'backhand' : a.skill > 0.5 ? 'kick' : 'punch';
  // Show the wind-up before contact. A rider can swerve or beat the swing with a faster counter.
  const duration = (type === 'backhand' ? 0.78 : a.weapon ? 1.03 : 0.95) - 0.17 * level.aggression;
  const lead = gapAtImpact(a, target, duration);
  if (abs(lead) > (a.weapon ? 1.02 : 0.56)) return;
  if (actors.some((b) => b.active && !b.human && b.swing?.target === target)) return;
  swing(a, type, Math.sign(lateral) || 1, duration, target, race);
  a.attackIn = 2.6 + 1.6 * race.random() - level.aggression;
}

function ai(a, dt, race = game) {
  const { player, course, level = difficulty } = race;
  if (race.endless && (!a.active || player.s - a.s > 115 || a.s - player.s > 220)) {
    const ahead = !a.active || a.s < player.s;
    const offset = ahead ? 100 + a.id * 8 : -30 - a.id * 4;
    resetActor(a, ((a.id % 3) - 1) * ROAD * 0.58, player.s + offset, race);
    a.speed = ahead ? 145 : 185;
    if (a.id % 4 === 0) a.weapon = a.id % 8 === 0 ? 'Chain' : 'Club';
  }
  if (!a.active || a.done) return;
  timers(a, dt);
  if (a.crash) {
    updateCrash(a, dt, race);
    return;
  }
  a.attackIn = Math.max(0, a.attackIn - dt);
  const gap = player.s - a.s;
  const engine = race.wallet.Engine;
  const assist = race.endless ? 1 : clamp((FINISH - a.s) / 450, 0, 1);
  const band = clamp(gap * 0.5, -26, 42) * assist;
  const pace = 167 + 32 * a.skill + 13 * engine + level.pace * 0.55 + sin(race.clock * 0.59 + a.id) * 6;
  const limit = bendAhead(a.s, course).limit * (0.91 + 0.155 * a.skill) + 4 + level.pace * 0.2 + 2 * engine;
  // Riders behind a fast line can carry more speed through the bend, never beyond their own pace.
  const follow = clamp(gap / 42, 0, 1) * assist;
  const corner = limit + Math.max(0, player.speed - limit) * follow;
  const target = Math.min(corner, pace) + band;
  a.speed = clamp(a.speed + clamp(target - a.speed, -58, 25 + 10 * a.skill) * dt, 0, 275);
  const line = clamp((heading(a.s + 26, course) - heading(a.s, course)) * 2, -0.35, 0.35);
  let lane = ROAD * (line + sin(a.s / 61 + a.id * 2.41) * 0.5);
  if (a.swing && !a.swing.resolved) {
    // Commit to the attack instead of following a late dodge across the road.
    lane = a.x;
  } else if (abs(gap) < 13 && !player.crash && (player.weapon || a.skill + level.aggression > 0.95)) {
    const ready = a.attackIn < 0.6;
    const challenge = ready && a.skill + level.aggression > 1.42 && player.cooldown > 0.16;
    let spacing = ready ? (a.weapon ? 1.86 : 1.26) : 1.68;
    if (player.weapon && !challenge) spacing = player.weapon === 'Chain' ? 3 : 2.55;
    const flank = abs(player.x) > RIDER_LINE - spacing ? -Math.sign(player.x) : a.x >= player.x ? 1 : -1;
    lane = player.x + flank * spacing;
  }
  let avoiding = false;
  for (const car of race.traffic) {
    const ahead = car.s - a.s;
    if (ahead > -4 && ahead < 45 && (abs(car.x - a.x) < 2.15 || abs(car.x - lane) < 2.15)) {
      // Overtake on the near side if the bike fits between the car and the fog line.
      const side = a.x < car.x ? -1 : 1;
      const pass = car.x + side * 2.35;
      lane = abs(pass) <= RIDER_LINE ? pass : car.x - side * 2.35;
      avoiding = true;
      if (ahead > 0 && ahead < 17 && abs(car.x - a.x) < 1.4) a.speed = Math.max(0, a.speed - 75 * dt);
      break;
    }
  }
  if (player.crash && gap > -4 && gap < 36) {
    lane = passingLane(player, a.x, 1.45, RIDER_LINE);
    avoiding = true;
  }
  if (
    !avoiding &&
    player.swing?.target === a &&
    !a.swing &&
    a.skill + level.aggression > 1.04 &&
    player.swing.elapsed > 0.16 - level.aggression * 0.07 &&
    !player.swing.resolved
  ) {
    lane = a.x + player.swing.side * 1.4;
    avoiding = true;
  }
  if (!avoiding) {
    for (const other of race.actors) {
      if (other === a || other === race.cop || !other.active || other.crash) continue;
      const ahead = other.s - a.s,
        side = a.x - other.x;
      if (ahead > -2 && ahead < 9 && abs(side) < 1.18) {
        lane = other.x + (side >= 0 ? 1 : -1) * 1.85;
        if (abs(lane) > RIDER_LINE) lane = other.x - Math.sign(lane) * 1.85;
        if (ahead > 0) a.speed += dt * 4;
        break;
      }
    }
  }
  const move = clamp(lane - a.x, -1, 1) * (avoiding ? 6.8 : 2.55);
  if (abs(a.shove) < 0.025)
    a.x += clamp(clamp(a.x + move * dt, -RIDER_LINE, RIDER_LINE) - a.x, -6 * dt, 6 * dt);
  a.lean = ease(a.lean, move * 0.085 + sin(race.clock * 31) * a.wobble, 9, dt);
  a.s += (a.speed * dt) / 3.6;
  makeRoom(a, dt, player);
  if (!race.endless && a.s >= FINISH) {
    a.done = true;
    a.active = false;
    return;
  }
  if (!avoiding) fight(a, race, level);
}

export { ai };
