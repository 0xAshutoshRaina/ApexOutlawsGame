import { game, inGame } from '../state.js';
import { particles, resetParticles } from '../render/particles.js';
import { sound } from '../audio.js';
import { drive, end, resetActor } from './player.js';
import { FINISH, gridSlot, randomSource } from '../config.js';
import { wallet } from '../storage.js';
import { trafficStep, pursuit } from './traffic.js';
import { ai } from './rivals.js';
import { stepMotion } from './motion.js';
import { updateCombat } from './combat.js';

export function resetRace(seed = Math.floor(Math.random() * 4294967296)) {
  game.random = randomSource(seed);
  resetParticles();
  resetActor(game.player, 0, 0);
  game.player.capacity = game.player.fuel = 4 + wallet.Nitro;
  game.rivals.forEach((a, i) => {
    const { x, s } = gridSlot(i);
    resetActor(a, x, s);
    if (i % 4 === 0) a.weapon = i % 8 === 0 ? 'Chain' : 'Club';
  });
  resetActor(game.cop, 0, 0);
  game.cop.active = false;
  game.cop.caught = false;
  game.cop.heat = game.checkpoint = 0;
  game.impact = game.result = null;
  for (const car of game.traffic) Object.assign(car, { s: -1000, x: 0, speed: 0 });
  game.nextCar = 164;
  game.clock = game.knockouts = game.flash = game.shake = game.messageTime = 0;
  game.countdown = 3;
  game.state = 'countdown';
  game.paused = false;
}

// GAME LOOP
function simulation(dt) {
  if (game.state === 'countdown') {
    particles(dt);
    const before = Math.ceil(game.countdown);
    game.countdown -= dt;
    if (game.countdown <= 0) {
      game.state = 'racing';
      sound('go');
    } else if (before !== Math.ceil(game.countdown)) sound('tick');
    return;
  }
  game.clock += dt;
  game.messageTime -= dt;
  game.flash = Math.max(0, game.flash - 2.3 * dt);
  game.shake = Math.max(0, game.shake - dt);
  drive(dt);
  if (!inGame()) return;
  if (!game.endless && game.player.s >= FINISH && !game.player.crash) {
    end('finished');
    return;
  }
  trafficStep(dt);
  for (const a of game.rivals) ai(a, dt);
  if (!game.endless) pursuit(dt);
  for (const a of game.actors) {
    if (a.active && Math.abs(a.s - game.player.s) < 190) stepMotion(a, dt);
  }
  if (inGame()) updateCombat(dt);
  particles(dt);
}

export { simulation };
