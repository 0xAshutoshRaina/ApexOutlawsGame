import { FINISH, roster, rivalSkill, randomSource } from '../src/config.js';
import { tracks, difficulties } from '../src/tracks.js';
import { launchGrid, STOCK, TICK_RATE } from '../src/network/protocol.js';
import { drive, makeRoom, resetActor } from '../src/race/player.js';
import { playerFit, rivalFits, stepMotion } from '../src/race/motion.js';
import { attack, updateCombat } from '../src/race/combat.js';
import { pursuit, checkpoints } from '../src/race/traffic.js';
import { ai } from '../src/race/rivals.js';
import { createTraffic, moveTraffic } from './traffic.js';

const DT = 1 / TICK_RATE;
const TIME_LIMIT = 300;
const FINISH_WINDOW = 45;

function closestSeat(bot, seats) {
  const distance = ({ player }) => Math.hypot(player.s - bot.s, player.x - bot.x);
  return seats.reduce((best, seat) => (distance(seat) < distance(best) ? seat : best));
}

function order(a, b) {
  if (a.done || b.done) return (a.time ?? Infinity) - (b.time ?? Infinity) || a.slot - b.slot;
  const live = (p) => p.active && (p.human || !p.crash);
  return Number(live(b)) - Number(live(a)) || b.s - a.s || a.slot - b.slot;
}

export class Match {
  constructor(names, settings, seed) {
    const random = randomSource(seed);
    this.course = tracks[settings.track];
    this.level = difficulties[settings.difficulty];
    this.tick = -3 * TICK_RATE;
    this.deadline = TIME_LIMIT;
    this.checkpoint = 0;
    this.target = null;
    this.over = false;
    this.traffic = createTraffic(this.course, this.level, random, TIME_LIMIT);
    this.riders = Array.from({ length: names.length + settings.bots }, (_, slot) => ({
      slot,
      id: slot - 1,
      fit: slot ? rivalFits[slot - 1] : playerFit,
      name: names[slot] ?? roster[slot - 1][0],
      skill: rivalSkill(slot - 1)
    }));
    this.bots = this.riders.slice(names.length);
    this.cop = { name: 'Police', slot: this.riders.length };
    this.actors = [...this.riders, this.cop];
    // Player-specific input and feedback, but exactly one set of actors, cars and collisions.
    this.seats = names.map((_, slot) => {
      const sounds = [];
      const seat = {
        online: true,
        player: this.riders[slot],
        actors: this.actors,
        cop: this.cop,
        traffic: this.traffic,
        course: this.course,
        level: this.level,
        wallet: STOCK,
        random,
        sounds,
        sound: (kind) => sounds.push(kind),
        state: 'countdown',
        clock: 0,
        input: 0,
        seq: 0,
        lastInput: -Infinity,
        flash: 0,
        shake: 0,
        messageTime: 0,
        knockouts: 0
      };
      const { x, s } = launchGrid(slot, names.length);
      resetActor(seat.player, x, s, seat);
      seat.player.fuel = seat.player.capacity = 4;
      return seat;
    });
    for (const [i, bot] of this.bots.entries()) {
      const { x, s } = launchGrid(bot.slot, names.length);
      resetActor(bot, x, s, this.seats[0]);
      if (i % 4 === 0) bot.weapon = i % 8 ? 'Club' : 'Chain';
    }
    resetActor(this.cop, 0, 0, this.seats[0]);
    this.cop.active = false;
    this.cop.heat = 0;
  }

  get clock() {
    return Math.max(0, this.tick / TICK_RATE);
  }

  input(slot, { seq, buttons, strike }) {
    const seat = this.seats[slot];
    if (!seat.player.active || seq <= seat.seq) return;
    seat.seq = seq;
    seat.lastInput = this.tick;
    seat.input = buttons;
    if (strike && this.tick >= 0) seat.strike = strike;
  }

  release(slot) {
    const seat = this.seats[slot];
    seat.input = 0;
    seat.strike = seat.player.queued = null;
  }

  retire(slot, status) {
    const p = this.riders[slot];
    if (!p.active) return;
    p.active = false;
    p.status = status;
    this.release(slot);
    if (this.target?.player === p) {
      this.cop.active = false;
      this.cop.crash = 0;
      this.target = null;
    }
  }

  finish(p, previous) {
    // Resolve a photo finish by fractional crossing time, not by socket or iteration order.
    const fraction = (FINISH - previous) / Math.max(1e-8, p.s - previous);
    p.time = this.clock - DT * (1 - Math.max(0, Math.min(1, fraction)));
    p.done = true;
    if (p.human) {
      this.retire(p.slot, 'finished');
      this.deadline = Math.min(this.deadline, this.clock + FINISH_WINDOW);
    } else p.status = 'finished';
  }

  police(seats) {
    const leader = seats.reduce((first, seat) => (seat.player.s > first.player.s ? seat : first));
    if (leader.player.s >= checkpoints[this.checkpoint] && !this.cop.crash) this.target = leader;
    if (!this.target) return;
    const seat = this.target;
    seat.checkpoint = this.checkpoint;
    pursuit(DT, seat);
    this.checkpoint = seat.checkpoint;
    if (seat.state === 'busted') this.retire(seat.player.slot, 'busted');
    if (!this.cop.active) this.target = null;
  }

  step() {
    if (this.over || ++this.tick < 0) return;
    for (const seat of this.seats) {
      seat.clock = this.clock;
      if (this.tick === 0) seat.state = 'racing';
      if (!seat.player.active || !this.tick) continue;
      if (this.tick - seat.lastInput > TICK_RATE) this.release(seat.player.slot);
      seat.flash = Math.max(0, seat.flash - DT * 2.3);
      seat.shake = Math.max(0, seat.shake - DT);
      seat.messageTime -= DT;
      if (seat.strike) {
        attack(seat.strike, seat);
        seat.strike = null;
      }
      const p = seat.player;
      const previous = p.s;
      drive(DT, seat);
      if (!p.crash && p.s >= FINISH) this.finish(p, previous);
    }
    if (!this.tick) return;
    const active = this.seats.filter((seat) => seat.player.active);
    if (active.length) {
      for (let i = 0; i < active.length; i++) {
        const a = active[i].player;
        if (a.crash) continue;
        for (let j = i + 1; j < active.length; j++) {
          const b = active[j].player;
          if (b.crash) continue;
          makeRoom(a, DT / 2, b);
          makeRoom(b, DT / 2, a);
        }
      }
      moveTraffic(this.traffic, active, DT);
      this.police(active);
    }
    // Run the bots even on the last human's finish tick.
    for (const bot of this.bots) {
      if (!bot.active) continue;
      const previous = bot.s;
      ai(bot, DT, closestSeat(bot, active.length ? active : this.seats));
      if (bot.done) this.finish(bot, previous);
      else if (bot.crash) bot.status = 'out';
    }
    for (const a of this.actors) if (a.active) stepMotion(a, DT, this.course);
    updateCombat(DT, this.seats);
    if (this.clock >= this.deadline) {
      for (const seat of active) this.retire(seat.player.slot, 'dnf');
    }
    this.over = this.seats.every((seat) => !seat.player.active);
  }

  standings() {
    return [...this.riders].sort(order);
  }
}
