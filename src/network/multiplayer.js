import { game, inGame, clearInput } from '../state.js';
import { tracks, difficulties, route, difficulty, chooseTrack, shiftDifficulty } from '../tracks.js';
import { draw, followRider, prepareCourse } from '../render/renderer.js';
import { $, note } from '../ui/dom.js';
import { bindRoom } from '../ui/room.js';
import { screen } from '../ui/menu.js';
import { pause } from '../input.js';
import { RoomLink, inviteCode } from './link.js';
import { OnlineRide } from './ride.js';

export function createMultiplayer(loadRenderer, beginRace) {
  let room, id, invite, solo, ride, loading, board;
  const link = new RoomLink({ receive, retrying, failed });
  const ui = bindRoom({
    connect(origin, data) {
      link.connect(origin, { ...data, ...solo, bots: 0 });
    },
    send: (data) => link.send(data),
    action() {
      const me = room.users.find((user) => user.id === id);
      link.send(room.host === id ? { type: 'start' } : { type: 'ready', ready: !me.ready });
    },
    exit() {
      if (room || link.socket) {
        leave();
        screen('multiplayer');
        ui.entry('');
      } else quit();
    }
  });

  function open() {
    solo = { track: tracks.indexOf(route), difficulty: difficulties.indexOf(difficulty) };
    screen('multiplayer');
    ui.entry(inviteCode(location.hash));
  }

  function select(setup) {
    chooseTrack(setup.track);
    shiftDifficulty(setup.difficulty - difficulties.indexOf(difficulty));
  }

  function reset() {
    cancelAnimationFrame(game.frameId);
    if (ride) followRider(0);
    ride = loading = board = null;
    game.online = false;
    select(solo);
    $('notice').hidden = true;
  }

  function leave() {
    link.leave();
    room = null;
    reset();
  }

  function quit() {
    leave();
    screen('menu', 5);
  }

  function failed(message) {
    const code = room?.code || $('roomCode').value;
    leave();
    screen('multiplayer');
    ui.entry(code, message);
  }

  function retrying() {
    if (inGame()) {
      pause(true);
      $('pauseLabel').textContent = 'Reconnecting / Race continues';
      $('resumeHint').hidden = true;
      $('resumeRide').disabled = true;
    } else {
      $('gridAction').disabled = $('setup').disabled = $('rematch').disabled = true;
      ui.status('Connection lost. Reconnecting to your room...');
    }
  }

  async function prepare() {
    const ticket = (loading = {});
    const ready = await loadRenderer();
    if (ticket !== loading) return;
    if (!ready) return failed('Could not load the race. Check WebGL 2 and your internet connection.');
    select(room.settings);
    prepareCourse();
    ride = new OnlineRide(
      room,
      room.users.findIndex((user) => user.id === id),
      link
    );
    // Warm the shaders behind the lobby before the host starts the common countdown.
    draw(0);
    if (!document.hidden)
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (ticket === loading && link.joined) link.send({ type: 'loaded', round: room.round });
  }

  function receive(data) {
    if (data.type === 'welcome') {
      id = data.id;
      invite = `${data.lan || link.origin}/#join=${data.code}`;
      if (game.paused) {
        $('pauseLabel').textContent = 'Reconnected / Race continues';
        $('resumeHint').hidden = false;
        $('resumeRide').disabled = false;
      }
    } else if (data.type === 'room') {
      room = data;
      if (room.phase === 'lobby' || room.phase === 'loading') {
        if (room.phase === 'lobby' && (ride || loading)) {
          reset();
          screen('multiplayer');
        }
        ui.lobby(room, id, invite);
        if (room.phase === 'loading' && !loading)
          prepare().catch((error) => failed(`Failed to prepare the grid: ${error.message}`));
      } else if (ride) {
        room.users.forEach((user, slot) => (ride.grid[slot].connected = user.connected));
        if (board) ui.results(room, id, board);
        else if (room.notice) note(room.notice);
      }
    } else if (data.type === 'frame' && ride) {
      ride.receive(data);
      if (!inGame()) {
        clearInput();
        ride.update(performance.now(), 0);
        beginRace();
      }
    } else if (data.type === 'scores') {
      if (!board) {
        cancelAnimationFrame(game.frameId);
        $('notice').hidden = true;
        screen('multiplayer');
      }
      board = data;
      ui.results(room, id, board);
    } else if (data.type === 'error') {
      if (inGame()) note(data.message);
      else ui.status(data.message);
    }
  }

  window.addEventListener('hashchange', () => {
    if (inviteCode(location.hash) && !link.socket && !room && ['menu', 'multiplayer'].includes(game.state))
      open();
  });
  window.addEventListener('pagehide', () => {
    if (game.state === 'multiplayer' || game.online) quit();
  });
  return {
    open,
    quit,
    key: ui.key,
    connected: () => link.joined,
    controls: (strike) => ride?.controls(strike),
    update: (now, dt) => ride.update(now, dt)
  };
}
