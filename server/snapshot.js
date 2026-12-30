import { FINISH } from '../src/config.js';

const round = (v) => Math.round(v * 1000) / 1000;

// References on the server (e.g. two riders aiming at each other) are grid indices on the wire.
function actor(a) {
  if (!a.active) return null;
  const row = { s: round(a.s), x: round(a.x), speed: round(a.speed), lean: round(a.lean) };
  if (!a.human) row.hp = a.hp;
  if (a.nitro) row.nitro = true;
  if (a.scraping) row.scraping = true;
  if (a.immune) row.immune = round(a.immune);
  if (a.crash) {
    row.crash = round(a.crash);
    row.fallSide = a.fallSide;
  }
  if (Math.abs(a.recoil) > 0.001) row.recoil = round(a.recoil);
  if (a.weapon) {
    row.weapon = a.weapon;
    row.weaponSide = a.weaponSide;
  }
  if (a.swing) {
    const { type, side, target, weapon, elapsed, duration } = a.swing;
    row.swing = { type, side, target: target?.slot, weapon, elapsed: round(elapsed), duration };
  }
  return row;
}

export function snapshot(match) {
  const place = match.standings();
  const common = {
    type: 'frame',
    tick: match.tick,
    actors: match.actors.map(actor),
    humans: match.seats.map(({ player }) => player.status ?? place.indexOf(player) + 1),
    heat: round(match.cop.heat),
    pursuit: match.target?.player.slot,
    remaining: Math.ceil(match.deadline - match.clock)
  };
  return match.seats.map((seat) => {
    const p = seat.player;
    const sounds = seat.sounds.splice(0);
    if (!p.active) return null;
    const cars = [];
    for (const car of match.traffic) {
      const gap = car.s - p.s;
      if (gap >= -40 && gap < 380)
        cars.push({ slot: car.slot, x: round(car.x), s: round(car.s), speed: car.speed });
    }
    const hit = seat.impact;
    return {
      ...common,
      cars,
      rank: place.indexOf(p) + 1,
      fuel: round(p.fuel),
      ack: seat.seq,
      flash: round(seat.flash),
      shake: round(seat.shake),
      sounds,
      message: seat.messageTime > 0 ? seat.message : undefined,
      impact: hit && match.clock - hit.time < 0.155 ? { ...hit, target: hit.target.slot } : undefined
    };
  });
}

export function scores(match) {
  return {
    type: 'scores',
    final: match.over,
    remaining: Math.ceil(match.deadline - match.clock),
    rows: match.standings().map((a) => ({
      slot: a.slot,
      name: a.name,
      status: a.status ?? (a.crash && !a.human ? 'out' : match.over ? 'dnf' : 'racing'),
      time: a.time,
      left: Math.max(0, Math.ceil(FINISH - a.s))
    }))
  };
}
