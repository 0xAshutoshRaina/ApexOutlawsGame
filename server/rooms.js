import { randomInt, randomUUID } from 'node:crypto';
import { tracks, difficulties } from '../src/tracks.js';
import { ALL_CONTROLS } from '../src/race/controls.js';
import {
  CODE_ALPHABET,
  MAX_PLAYERS,
  MAX_BOTS,
  VERSION,
  FRAME_TICKS,
  REJOIN_SECONDS,
  TICK_RATE
} from '../src/network/protocol.js';
import { Match } from './match.js';
import { scores, snapshot } from './snapshot.js';

const integer = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const newCode = () =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
const reject = (peer, message) => peer.send({ type: 'error', message });

function settings({ track, difficulty, bots }) {
  if (
    integer(track, tracks.length - 1) &&
    integer(difficulty, difficulties.length - 1) &&
    integer(bots, MAX_BOTS)
  )
    return { track, difficulty, bots };
}

function broadcast(room, notice) {
  const data = {
    type: 'room',
    code: room.code,
    phase: room.phase,
    round: room.round,
    host: room.host.id,
    settings: room.settings,
    users: room.members.map(({ id, name, peer, ready, loaded, left }) => ({
      id,
      name,
      connected: !!peer,
      ready,
      loaded,
      left
    })),
    notice
  };
  for (const m of room.members) m.peer?.send(data);
}

function lobby(room) {
  room.members = room.members.filter((m) => !m.left);
  room.match = null;
  room.phase = 'lobby';
  for (const m of room.members) m.ready = m.loaded = m.viewing = false;
}

function publish(room) {
  const frames = snapshot(room.match);
  let board;
  for (const [slot, m] of room.members.entries()) {
    if (!m.peer) continue;
    if (frames[slot]) m.peer.send(frames[slot]);
    else if (room.match.over || !m.viewing || room.match.tick % 30 === 0) {
      m.viewing = true;
      m.peer.send((board ??= scores(room.match)));
    }
  }
}

export class Rooms {
  rooms = new Map();
  tick = 0;

  enter(peer, data) {
    if (data.version !== VERSION) return reject(peer, 'Game version mismatch. Refresh the host page.');
    let room = this.rooms.get(data.code);
    let member;
    if (data.type === 'resume') {
      member = room?.members.find((m) => !m.left && m.key === data.key);
      if (!member) return reject(peer, 'Seat expired. Join the room again.');
      if (member.peer) {
        member.peer.member = null;
        member.peer.close();
      }
      room.match?.release(room.members.indexOf(member));
    } else {
      if (typeof data.name !== 'string' || !/^[\p{L}\p{N} ._-]{0,16}$/u.test(data.name))
        return reject(peer, 'Use up to 16 letters, numbers, spaces, dots, dashes or underscores.');
      if (data.type === 'create') {
        if (this.rooms.size >= 64) return reject(peer, 'The host is full. Try again later.');
        const setup = settings(data);
        if (!setup) return reject(peer, 'Invalid race setup.');
        let code;
        do code = newCode();
        while (this.rooms.has(code));
        room = { code, settings: setup, members: [], phase: 'lobby', round: 0, nextId: 1 };
        this.rooms.set(code, room);
      } else if (data.type !== 'join' || !room)
        return reject(peer, 'Room not found. Check the host and code.');
      if (room.phase !== 'lobby')
        return reject(peer, 'Race in progress. Join when the room returns to the lobby.');
      if (room.members.length >= MAX_PLAYERS) return reject(peer, 'Room full. Four riders have joined.');
      const id = room.nextId++;
      const name = data.name.trim() || `Rider ${id}`;
      if (room.members.some((m) => m.name.toLowerCase() === name.toLowerCase()))
        return reject(peer, 'That name is taken. Choose another rider name.');
      member = { id, name, room, key: randomUUID(), ready: false, loaded: false, left: false };
      room.members.push(member);
      room.host ??= member;
    }
    peer.member = member;
    member.peer = peer;
    member.viewing = false;
    peer.send({ type: 'welcome', code: room.code, id: member.id, key: member.key, lan: peer.lan });
    broadcast(room, data.type === 'resume' ? `${member.name} reconnected.` : undefined);
    if (room.phase === 'results') peer.send(scores(room.match));
  }

  receive(peer, data) {
    if (!data || typeof data.type !== 'string') return reject(peer, 'Invalid message.');
    const m = peer.member;
    if (!m) return this.enter(peer, data);
    const { room } = m;
    const host = room.host === m;
    if (data.type === 'leave') {
      this.disconnect(peer, true);
      peer.close();
      return;
    }
    if (data.type === 'input') {
      if (room.phase !== 'race' || data.round !== room.round) return;
      if (
        !integer(data.seq, Number.MAX_SAFE_INTEGER) ||
        !integer(data.buttons, ALL_CONTROLS) ||
        (data.strike !== undefined && !['punch', 'backhand', 'kick'].includes(data.strike))
      )
        return reject(peer, 'Invalid controls.');
      room.match.input(room.members.indexOf(m), data);
      return;
    }
    if (data.type === 'loaded' && room.phase === 'loading' && data.round === room.round) {
      m.loaded = true;
      if (room.members.every((r) => r.loaded && r.peer)) {
        room.phase = 'race';
        broadcast(room);
        publish(room);
        return;
      }
    } else if (room.phase === 'lobby' && data.type === 'ready' && !host && typeof data.ready === 'boolean') {
      m.ready = data.ready;
    } else if (!host) return reject(peer, 'Only the host can change the race.');
    else if (room.phase === 'lobby' && data.type === 'setup') {
      const setup = settings(data);
      if (!setup) return reject(peer, 'Invalid race setup.');
      room.settings = setup;
      for (const r of room.members) r.ready = false;
    } else if (room.phase === 'lobby' && data.type === 'start') {
      if (room.members.length < 2) return reject(peer, 'At least two human riders are required.');
      if (!room.members.every((r) => r.peer && (r === m || r.ready)))
        return reject(peer, 'Wait for all riders to be ready.');
      room.match = new Match(
        room.members.map((r) => r.name),
        room.settings,
        randomInt(2 ** 32)
      );
      room.phase = 'loading';
      room.round++;
      room.loadUntil = this.tick + 60 * TICK_RATE;
    } else if (room.phase === 'results' && data.type === 'rematch') lobby(room);
    else return reject(peer, 'Action unavailable at this point in the race.');
    broadcast(room);
  }

  disconnect(peer, leave = false) {
    const m = peer.member;
    if (!m) return;
    const { room } = m;
    peer.member = m.peer = null;
    m.ready = false;
    m.until = this.tick + REJOIN_SECONDS * TICK_RATE;
    if (room.phase === 'loading') lobby(room);
    room.match?.release(room.members.indexOf(m));
    if (leave) this.remove(m);
    else broadcast(room, `${m.name} disconnected. Seat reserved for ${REJOIN_SECONDS}s.`);
  }

  remove(m) {
    const { room } = m;
    m.left = true;
    // Never renumber a running grid. A departed rider remains in the classification.
    if (room.match) room.match.retire(room.members.indexOf(m), 'left');
    else room.members.splice(room.members.indexOf(m), 1);
    if (room.phase === 'race' && room.match.tick < 0 && room.members.filter((r) => !r.left).length < 2)
      lobby(room);
    const next = room.members.find((r) => r.peer) ?? room.members.find((r) => !r.left);
    if (!next) {
      this.rooms.delete(room.code);
      return;
    }
    if (room.host === m) room.host = next;
    broadcast(room, `${m.name} left the room.`);
  }

  step() {
    this.tick++;
    for (const room of this.rooms.values()) {
      for (const m of room.members.filter((r) => !r.peer && !r.left && this.tick >= r.until)) this.remove(m);
      if (room.phase === 'loading' && this.tick >= room.loadUntil) {
        lobby(room);
        broadcast(room, 'Grid loading timed out. Ready up to try again.');
      }
      if (room.phase !== 'race') continue;
      const match = room.match;
      match.step();
      if (match.over) {
        room.phase = 'results';
        broadcast(room);
        publish(room);
      } else if (match.tick % FRAME_TICKS === 0) publish(room);
    }
  }
}
