import { game } from '../state.js';
import { abs, clamp, sin, ease, FINISH, ROAD, RIDER_LINE, CONTACT_PHASE } from '../config.js';
import { swing } from './combat.js';
import { timers, updateCrash, resetActor, makeRoom } from './player.js';
import { heading, bendAhead, difficulty } from '../tracks.js';
import { passingLane } from './recovery.js';

// AI
function fightPlayer(a, dt, race) {
  const { player } = race;
  const lateral = player.x - a.x;
  if (abs(lateral) > 2.5 || abs(player.s - a.s) > 3 || player.crash || player.immune) return;
  a.attackIn = Math.max(0, a.attackIn - dt);
  if (a.attackIn || a.swing) return;
  const duration = 0.47;
  const closing = ((player.speed - a.speed) * duration * CONTACT_PHASE) / 3.6;
  const reach = a.weapon ? 2.1 : 0.74;
  if (abs(player.s - a.s + closing) > reach || (!a.weapon && abs(lateral) > 1.73)) return;
  swing(a, 'punch', Math.sign(lateral) || 1, duration, player, race);
  a.attackIn = 2 + race.random() * 2;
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
  const gap = player.s - a.s;
  const band = clamp(gap * 0.28, -25, 26) * (race.endless ? 1 : clamp((FINISH - a.s) / 650, 0, 1));
  const pace =
    162 + 34 * a.skill + race.wallet.Engine * 11 + level.pace + band + sin(race.clock * 0.59 + a.id) * 6;
  const limit = bendAhead(a.s, course).limit * (0.85 + 0.22 * a.skill) + level.pace;
  const target = Math.min(limit, pace);
  a.speed = clamp(a.speed + clamp(target - a.speed, -58, 25 + 10 * a.skill) * dt, 0, 275);
  const line = clamp((heading(a.s + 26, course) - heading(a.s, course)) * 2, -0.35, 0.35);
  let lane = ROAD * (line + sin(a.s / 61 + a.id * 2.41) * 0.5);
  if (abs(gap) < 13 && a.skill + level.aggression > 1.06 && !player.crash) {
    const flank = abs(player.x) > RIDER_LINE - 1.55 ? -Math.sign(player.x) : a.x >= player.x ? 1 : -1;
    lane = player.x + flank * (gap < -5 ? 0.56 : a.attackIn < 0.6 || a.swing ? 1.29 : 1.54);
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
  fightPlayer(a, dt, race);
}

export { ai };
