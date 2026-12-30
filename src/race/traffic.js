import { game, callout } from '../state.js';
import {
  FINISH,
  ROAD,
  RAIL_CONTACT,
  abs,
  ease,
  clamp,
  sin,
  ARREST_SPEED,
  POLICE_COMBAT_SPEED
} from '../config.js';
import { crash, updateCrash, resetActor, timers, end, makeRoom } from './player.js';
import { route, difficulty } from '../tracks.js';
import { passingLane } from './recovery.js';

export function trafficLane(side, random) {
  return side * (random() < 0.34 ? 1.53 : 2.5 + random() * (ROAD - 4.15));
}

export function steerCar(car, dt, fallen) {
  const lane = car.lane + 0.37 * sin(car.s / 32);
  const aim = fallen ? passingLane(fallen, car.x, 2, ROAD - 1.25) : lane;
  car.x += clamp(aim - car.x, -5 * dt, 5 * dt);
}

export function trafficContact(car, race) {
  const p = race.player;
  if (abs(car.s - p.s) < (car.truck ? 3.43 : 2.83) && abs(car.x - p.x) < 1.43) crash(p, race);
}

function trafficStep(dt) {
  for (const car of game.traffic) {
    car.s += (car.speed * dt) / 3.6;
    if (car.s < game.player.s - 32 || car.s > game.player.s + 620) {
      car.s = -1000;
      if (game.nextCar > game.player.s + 480 || (!game.endless && game.nextCar > FINISH - 32)) continue;
      car.s = Math.max(game.player.s + 145, game.nextCar);
      game.nextCar = car.s + (78 + game.random() * 86) / (route.traffic * difficulty.traffic);
      const side = game.random() < 0.5 ? -1 : 1;
      car.lane = trafficLane(side, game.random);
      car.x = car.lane;
      car.speed = car.x > 0 ? 60 : -78;
    }
    const avoiding = game.player.crash && abs(car.s - game.player.s) < 28;
    steerCar(car, dt, avoiding && game.player);
    trafficContact(car, game);
  }
}

// POLICE

export const checkpoints = [1500, 3500];

function pursuit(dt, race = game) {
  const { player, cop, level = difficulty } = race;
  if (cop.crash) {
    updateCrash(cop, dt, race);
    return;
  }
  if (race.checkpoint < checkpoints.length && player.s >= checkpoints[race.checkpoint]) {
    race.checkpoint++;
    resetActor(cop, player.x > 0 ? -2 : 2, player.s - 21, race);
    cop.caught = false;
    cop.flank = player.x > 0 ? -1 : 1;
    cop.speed = 190;
    cop.heat = 0;
    callout(race, 'Police pursuit  /  Keep moving');
  }
  if (!cop.active) return;
  timers(cop, dt);
  const gap = player.s - cop.s;
  if (gap >= 150) {
    cop.active = false;
    cop.heat = 0;
    callout(race, 'Police evaded');
    return;
  }
  const slow = player.speed < POLICE_COMBAT_SPEED;
  const spacing = slow ? 1.25 : 1.55;
  // When boxed in, drop back past the rear tyre before changing sides.
  const trailingGap = 2.4;
  const boxed = player.x * cop.flank > RAIL_CONTACT - spacing - 1.04;
  const alongsideFlank = (cop.x - player.x) * cop.flank > 0;
  const yielding = boxed && alongsideFlank && gap - (player.speed * dt) / 3.6 < trailingGap && !player.crash;
  if (!cop.flank || abs(gap) > 4 || (boxed && !yielding)) {
    cop.flank = player.x > 0 ? -1 : 1;
  }
  const target = player.crash
    ? passingLane(player, cop.x, 1.45, ROAD)
    : clamp(player.x + cop.flank * spacing, -RAIL_CONTACT, RAIL_CONTACT);
  cop.x = ease(cop.x, target, 3.5, dt);
  cop.lean = clamp((target - cop.x) * 0.22, -0.5, 0.5) + cop.wobble * sin(race.clock * 23);
  cop.speed = clamp(player.speed + (gap + (slow ? 1.35 : 0)) * 5, 0, 177 + level.pace);
  if (yielding) cop.speed = Math.max(0, player.speed - 54);
  else if (!cop.caught && gap > 2) cop.speed = clamp(player.speed + 58, 110, 285);
  else cop.caught = true;
  const crossing = gap >= trailingGap && (cop.x - player.x) * cop.flank < 1.05;
  const advance = (cop.speed * dt) / 3.6;
  cop.s += crossing ? Math.min(advance, gap - trailingGap) : advance;
  makeRoom(cop, dt, player);
  const alongside = abs(cop.s - player.s) <= 3 && abs(cop.x - player.x) <= 2.5;
  const caught = alongside && player.speed < 80 && !player.crash && !player.immune;
  if (caught && player.speed <= ARREST_SPEED) cop.heat = 1;
  else cop.heat = clamp(cop.heat + (caught ? 0.25 : -0.35) * dt, 0, 1);
  if (cop.heat >= 1 - 1e-8) end('busted', race);
}

export { trafficStep, pursuit };
