import test from 'node:test';
import assert from 'node:assert/strict';
import { on, once } from 'node:events';
import WebSocket from 'ws';
import { createHost } from '../server/host.js';
import { Rooms } from '../server/rooms.js';
import { Match } from '../server/match.js';
import { snapshot, scores } from '../server/snapshot.js';
import { FINISH } from '../src/config.js';
import { GAS, BRAKE, LEFT, RIGHT, LEAN_LEFT, LEAN_RIGHT, NITRO } from '../src/race/controls.js';
import { CODE_PATTERN, REJOIN_SECONDS, TICK_RATE, VERSION } from '../src/network/protocol.js';
import { Timeline } from '../src/network/timeline.js';
import { hostAddress, inviteCode } from '../src/network/link.js';
import { bendAhead } from '../src/tracks.js';

const settings = { track: 0, difficulty: 1, bots: 0 };
const names = ['Ember', 'Skye', 'Reed', 'Dune'];
function advance(race, ticks) {
  for (let i = 0; i < ticks; i++) race.step();
}

test('HTTP host and four real WebSockets: locked grid, shared race, personal input and reconnect', async (t) => {
  const server = createHost();
  const sockets = [];
  t.after(async () => {
    for (const s of sockets) s.terminate();
    await new Promise((resolve) => server.close(resolve));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  assert.match(await (await fetch(origin)).text(), /id="multiplayer"/);
  assert.equal((await fetch(`${origin}/server/index.js`)).status, 404);

  async function connect(data) {
    const ws = new WebSocket(origin.replace('http:', 'ws:') + '/race', { origin });
    sockets.push(ws);
    const replies = on(ws, 'message', { signal: AbortSignal.timeout(15000) });
    await once(ws, 'open');
    const send = (message) => ws.send(JSON.stringify(message));
    async function read(type, accept = () => true) {
      for (;;) {
        const next = await replies.next();
        const msg = JSON.parse(next.value[0]);
        if (msg.type === type && accept(msg)) return msg;
        assert.notEqual(msg.type, 'error', msg.message);
      }
    }
    send({ ...data, version: VERSION });
    return { ws, send, read };
  }

  const host = await connect({ type: 'create', name: names[0], ...settings, bots: 9 });
  const { code } = await host.read('welcome');
  assert.match(code, CODE_PATTERN);
  const racers = [host];
  const tickets = [];
  for (const name of names.slice(1)) {
    const guest = await connect({ type: 'join', code, name });
    const welcome = await guest.read('welcome');
    tickets.push(welcome);
    guest.send({ type: 'ready', ready: true });
    racers.push(guest);
  }
  const extra = await connect({ type: 'join', code, name: 'Extra' });
  assert.match((await extra.read('error')).message, /full/);
  const lobby = await host.read(
    'room',
    (m) => m.users.length === 4 && m.users.slice(1).every((u) => u.ready)
  );
  assert.ok(lobby.users.every((u) => !('key' in u)));
  host.send({ type: 'start' });
  const { round } = await host.read('room', (m) => m.phase === 'loading');
  for (const rider of racers.slice(0, 3)) rider.send({ type: 'loaded', round });
  const waiting = await host.read('room', (m) => m.users.filter((u) => u.loaded).length === 3);
  assert.equal(waiting.phase, 'loading');
  racers[3].send({ type: 'loaded', round });
  const grids = await Promise.all(racers.map((r) => r.read('frame')));
  for (const grid of grids) {
    assert.equal(grid.tick, -3 * TICK_RATE);
    assert.equal(grid.actors.filter(Boolean).length, 13);
    assert.deepEqual(grid.actors, grids[0].actors);
    assert.deepEqual(grid.cars, grids[0].cars);
  }
  const late = await connect({ type: 'join', name: 'Late', code });
  assert.match((await late.read('error')).message, /in progress/);
  await host.read('frame', (m) => m.tick >= 0);
  racers[1].send({
    type: 'input',
    round,
    seq: 1,
    buttons: GAS | LEFT | NITRO,
    slot: 0,
    s: FINISH,
    strike: 'punch'
  });
  const active = await host.read('frame', (m) => m.actors[1].speed > 15);
  const other = await racers[1].read('frame', (m) => m.tick === active.tick);
  assert.deepEqual(other.actors, active.actors);
  // The moving rider can already see an extra car beyond the stationary host's view.
  assert.ok(active.cars.length > 0);
  for (const car of active.cars) assert.deepEqual(other.cars.find((c) => c.slot === car.slot), car);
  assert.ok(active.actors[1].x < grids[0].actors[1].x && active.actors[1].nitro);
  assert.ok(active.actors[1].s < 5 && active.actors[1].swing);
  assert.equal(active.actors[0].speed, 0);
  assert.equal(other.ack, 1);
  racers[1].ws.terminate();
  await host.read('room', (m) => !m.users[1].connected);
  const resumed = await connect({ type: 'resume', code, key: tickets[0].key });
  assert.equal((await resumed.read('welcome')).id, tickets[0].id);
  const restored = await resumed.read('frame');
  assert.ok(restored.tick > active.tick && !restored.actors[1].nitro);
  assert.equal(restored.actors.length, 14);
});

function lobby() {
  const rooms = new Rooms();
  function add(data) {
    const peer = {
      send(msg) {
        this.last = msg;
      },
      close() {
        this.closed = true;
      },
      act(msg) {
        rooms.receive(this, { ...msg, version: VERSION });
      }
    };
    peer.act(data);
    return peer;
  }
  const host = add({ type: 'create', name: names[0], ...settings });
  const { room } = host.member;
  const join = (name) => add({ type: 'join', code: room.code, name });
  return { rooms, host, room, join };
}

test('bots cannot substitute for humans; only the host sets the race, changing it resets readiness', () => {
  const { room, host, join, rooms } = lobby();
  host.act({ type: 'setup', ...settings, bots: 9 });
  host.act({ type: 'start' });
  assert.match(host.last.message, /two human/);
  assert.equal(join('EMBER').last.type, 'error');
  assert.equal(join('<a>').last.type, 'error');
  const b = join(names[1]);
  b.act({ type: 'setup', ...settings });
  assert.equal(b.last.type, 'error');
  assert.equal(room.settings.bots, 9);
  host.act({ type: 'setup', ...settings, bots: 10 });
  assert.equal(host.last.type, 'error');
  b.act({ type: 'ready', ready: true });
  host.act({ type: 'setup', ...settings, bots: 0 });
  host.act({ type: 'start' });
  assert.equal(room.phase, 'lobby');
  b.act({ type: 'ready', ready: true });
  host.act({ type: 'start' });
  assert.equal(room.match.riders.length, 2);
  rooms.disconnect(b);
  assert.equal(room.phase, 'lobby');
  advance(rooms, TICK_RATE * REJOIN_SECONDS);
  assert.equal(room.members.length, 1);
  const c = join(names[2]);
  c.act({ type: 'ready', ready: true });
  host.act({ type: 'start' });
  for (const peer of [host, c]) peer.act({ type: 'loaded', round: room.round });
  assert.equal(room.phase, 'race');
  c.act({ type: 'leave' });
  assert.equal(room.phase, 'lobby');
  host.act({ type: 'leave' });
  assert.equal(rooms.rooms.size, 0);
});

test('fixed seats survive host departure, then rematch rebuilds the field and ignores stale input', () => {
  const { room, host, join, rooms } = lobby();
  const b = join(names[1]),
    c = join(names[2]);
  function launch(owner, ...guests) {
    for (const p of guests) p.act({ type: 'ready', ready: true });
    owner.act({ type: 'start' });
    for (const p of [owner, ...guests]) p.act({ type: 'loaded', round: room.round });
    advance(rooms, 3 * TICK_RATE);
  }
  launch(host, b, c);
  host.act({ type: 'leave' });
  assert.equal(room.host, b.member);
  assert.equal(room.match.riders[0].status, 'left');
  const [first, second] = room.match.riders.slice(1);
  Object.assign(first, { s: FINISH - 0.3, speed: 144 });
  Object.assign(second, { s: FINISH - 0.1, speed: 144 });
  rooms.step();
  assert.equal(room.phase, 'results');
  assert.deepEqual(b.last, c.last);
  assert.deepEqual(
    b.last.rows.map((r) => r.name),
    [names[2], names[1], names[0]]
  );
  assert.ok(second.time < first.time);
  b.act({ type: 'rematch' });
  assert.equal(room.members.length, 2);
  assert.equal(room.phase, 'lobby');
  launch(b, c);
  const input = { type: 'input', round: room.round, seq: 9, buttons: GAS };
  b.act({ ...input, round: 1 });
  c.act({ ...input, buttons: 128 });
  assert.equal(c.last.type, 'error');
  advance(rooms, 10);
  assert.ok(room.match.riders.every((rider) => rider.speed === 0));
  b.act(input);
  b.act({ ...input, seq: 8, buttons: 0 });
  advance(rooms, 10);
  assert.ok(room.match.riders[0].speed > 0);
  advance(rooms, TICK_RATE);
  assert.equal(room.match.seats[0].input, 0);
});

test('human strikes share contact, theft, recoil and a dodge with no health pool', () => {
  const m = new Match(names.slice(0, 2), settings, 22);
  const [a, b] = m.riders;
  advance(m, 3 * TICK_RATE);
  b.weapon = 'Chain';
  m.input(0, { seq: 1, strike: 'punch', buttons: 0 });
  advance(m, 5);
  assert.equal(b.weapon, 'Chain');
  advance(m, 11);
  assert.equal(a.weapon, 'Chain');
  assert.equal(b.weapon, null);
  const frames = snapshot(m);
  assert.equal(frames[0].impact.target, 1);
  assert.deepEqual(frames[0].impact, frames[1].impact);
  advance(m, 30);
  b.x = a.x + 1.25;
  m.input(1, { seq: 1, strike: 'backhand', buttons: 0 });
  advance(m, 12);
  assert.ok(a.shove < 0 && m.seats[0].flash > 0);
  m.input(0, { seq: 2, strike: 'kick', buttons: 0 });
  advance(m, 1);
  assert.equal(a.swing.target, b);
  b.x = 5;
  advance(m, 46);
  assert.equal(m.seats[1].flash, 0);
  assert.equal(a.hp, undefined);
  assert.equal(b.hp, undefined);
});

test('a timed multiplayer strike throws the defender on both clients and only that seat recovers', () => {
  const m = new Match(names.slice(0, 2), settings, 41);
  advance(m, 3 * TICK_RATE);
  const [a, b] = m.riders;
  Object.assign(a, { x: -0.59, speed: 135 });
  Object.assign(b, { x: 0.59, speed: 135 });
  m.input(1, { seq: 1, strike: 'kick', buttons: GAS });
  m.input(0, { seq: 1, buttons: GAS });
  advance(m, 21);
  const [left, right] = snapshot(m);
  assert.ok(a.crash && !b.crash);
  assert.deepEqual(left.actors, right.actors);
  assert.ok(right.actors[0].crash && right.actors[0].fallSide === -1);
  assert.match(left.message, /knocked you off/);
  assert.match(right.message, /Perfect hit/);
  assert.equal(m.seats[1].knockouts, 0);
  advance(m, 3 * TICK_RATE);
  assert.ok(!a.crash && a.immune && b.s > a.s);
});

test('simultaneous unarmed strikes deflect without a grid-order advantage', () => {
  const m = new Match(names.slice(0, 2), settings, 41);
  advance(m, 3 * TICK_RATE);
  for (const [slot, p] of m.riders.entries()) {
    Object.assign(p, { x: slot ? 0.59 : -0.59, speed: 125 });
    m.input(slot, { seq: 1, strike: 'punch', buttons: GAS });
  }
  advance(m, 16);
  assert.ok(m.riders.every((p) => !p.crash));
  assert.ok(m.riders[0].shove < 0 && m.riders[1].shove > 0);
  assert.ok(m.seats.every((seat) => seat.message === 'Clash'));
});

test('a downed rider recovers while the field keeps moving, and only the pursued rider can be busted', () => {
  const m = new Match(names.slice(0, 2), settings, 71);
  advance(m, 3 * TICK_RATE);
  const [a, b] = m.riders;
  const car = m.traffic.find((c) => c.speed > 0);
  Object.assign(a, { x: car.x, s: car.s, speed: 90, weapon: 'Club' });
  m.input(1, { seq: 1, buttons: GAS });
  m.step();
  assert.ok(a.crash && !b.crash && !a.weapon);
  assert.equal(snapshot(m)[1].actors[0].crash, a.crash);
  advance(m, 3 * TICK_RATE);
  assert.ok(a.immune && !a.crash && b.s > 0);
  b.s = 1500;
  b.speed = 0;
  m.step();
  assert.equal(m.target.player, b);
  assert.equal(snapshot(m)[0].pursuit, 1);
  advance(m, TICK_RATE * 4);
  assert.equal(b.status, 'busted');
  assert.ok(a.active && !m.over);
  Object.assign(a, { s: FINISH - 0.1, speed: 190 });
  m.step();
  assert.equal(scores(m).rows[0].name, a.name);
  assert.equal(m.over, true);
});

test('interleaved rooms use their own course, bots, deadline and traffic, including far behind the leader', () => {
  const m = new Match(names, { track: 4, difficulty: 2, bots: 9 }, 7);
  const other = new Match(names, settings, 12);
  advance(m, TICK_RATE * 3);
  advance(other, TICK_RATE * 3);
  Object.assign(m.riders[0], { s: 3100, x: 0, speed: 140, immune: 2 });
  for (const race of [m, other]) race.input(1, { seq: 1, buttons: GAS });
  for (let i = 0; i < 90; i++) {
    m.step();
    other.step();
  }
  assert.notEqual(m.riders[1].x, other.riders[1].x);
  assert.equal(other.checkpoint, 0);
  const [ahead, behind] = snapshot(m);
  assert.ok(ahead.cars.some((c) => c.s > 3100));
  assert.ok(behind.cars.some((c) => c.s < 380));
  assert.ok(m.bots.every((bot) => bot.speed > 0));
  Object.assign(m.riders[0], { s: FINISH - 0.2, speed: 190 });
  advance(m, 45 * TICK_RATE + 2);
  assert.equal(m.over, true);
  assert.equal(m.riders[1].status, 'dnf');
  assert.equal(other.over, false);
});

test('four riders complete 5 km on stock bikes against nine live bots', () => {
  const m = new Match(names, { ...settings, track: 2, bots: 9 }, 1342);
  for (let k = 0; k < TICK_RATE * 210 && !m.over; k++) {
    if (k % 7 === 0)
      for (const [slot, p] of m.riders.slice(0, 4).entries()) {
        const { limit } = bendAhead(p.s, m.course);
        const car = m.traffic.filter((c) => c.s >= p.s - 4 && c.s <= p.s + 65).sort((a, b) => a.s - b.s)[0];
        const dx = (car ? -Math.sign(car.x) * 1.39 : (slot - 1.5) * 1.77) - p.x - p.drift * 0.13;
        let buttons = GAS;
        if (Math.abs(dx) > 0.19) buttons |= dx > 0 ? RIGHT : LEFT;
        if (Math.abs(dx) > 1.17) buttons |= dx > 0 ? LEAN_RIGHT : LEAN_LEFT;
        if (p.speed > limit + 15) buttons |= BRAKE;
        if (limit > 213 && p.fuel > 0 && p.speed > 84) buttons |= NITRO;
        m.input(slot, { seq: k + 1, buttons, strike: k % 49 ? undefined : 'punch' });
      }
    m.step();
  }
  const board = scores(m);
  assert.equal(board.final, true);
  assert.equal(board.rows.length, 13);
  assert.equal(m.checkpoint, 2);
  assert.ok(m.seats.every((s) => s.player.done && s.player.s >= FINISH));
  const times = board.rows.filter((r) => r.status === 'finished').map((r) => r.time);
  assert.deepEqual(
    times,
    [...times].sort((a, b) => a - b)
  );
});

test('playback smooths uneven arrivals, discards old frames and recovers after a background tab', () => {
  const stream = new Timeline();
  stream.push({ tick: 0 }, 0);
  stream.push({ tick: 3 }, 36);
  const { a, b, t } = stream.sample(50);
  assert.equal(a.tick, 0);
  assert.equal(b.tick, 3);
  assert.ok(t > 0.4 && t < 0.6);
  assert.equal(stream.push({ tick: 1 }, 55), false);
  assert.equal(stream.sample(220).tick, 3);
  for (let i = 30; i <= 900; i += 3) stream.push({ tick: i }, (i * 1000) / TICK_RATE);
  assert.equal(stream.sample(10000).tick, 897);
});

test('invites prefill only a room code and file clients can use a LAN address or HTTPS host', () => {
  assert.equal(hostAddress('192.168.1.2:8787'), 'http://192.168.1.2:8787');
  assert.equal(hostAddress('https://example.org/index.html#join=ABCDEF'), 'https://example.org');
  assert.equal(hostAddress('file:///tmp/race'), null);
  assert.equal(hostAddress(''), null);
  assert.equal(inviteCode('#join=abcdef'), 'ABCDEF');
  assert.equal(inviteCode('#join=xyz'), '');
});
