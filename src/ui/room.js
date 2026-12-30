import { $, formatTime } from './dom.js';
import { touch } from '../state.js';
import { roster, PLAYER_COLOR } from '../config.js';
import { tracks, difficulties } from '../tracks.js';
import { MAX_BOTS, MAX_PLAYERS, STATUS, CODE_PATTERN } from '../network/protocol.js';
import { hostAddress } from '../network/link.js';

const fromFile = location.protocol === 'file:';
const status = (text) => ($('roomStatus').textContent = text);

function show(part, title) {
  if ($(part).hidden) $('front').scrollTop = 0;
  $('roomTitle').textContent = title;
  for (const id of ['entry', 'lobby', 'classification']) $(id).hidden = part !== id;
  if (part !== 'classification') $('rematch').hidden = true;
  $('exitRoom').textContent = part === 'entry' ? (touch ? 'Back' : 'Back to menu') : 'Leave room';
}

function row(slot, name, label, local) {
  const item = document.createElement('li');
  if (name) {
    const color = slot ? roster[slot - 1][1] : PLAYER_COLOR;
    item.style.setProperty('--color', '#' + color.toString(16).padStart(6, '0'));
  }
  item.classList.toggle('local', local);
  const title = document.createElement('b'),
    detail = document.createElement('small');
  title.textContent = name || 'Open seat';
  detail.textContent = label;
  item.append(title, detail);
  return item;
}

function entry(code, message) {
  show('entry', 'Multiplayer');
  $('addressLabel').hidden = !fromFile;
  $('hostHint').textContent = fromFile
    ? 'Run npm start in the game folder on one PC. Use its network address here or open the invite link.'
    : 'Create a room and share the invite, or enter a six-character code from this server.';
  $('createRoom').disabled = $('joinRoom').disabled = false;
  $('roomCode').value = code;
  $('entry').classList.toggle('invited', !!code);
  if (touch && code)
    $('hostHint').textContent = 'Tap Join room, then Ready up. Turn sideways for a wider view.';
  status(message || (code && !touch ? `Invited to ${code}. Press Enter to join.` : ''));
  if (!touch) $('riderName').focus();
}

function lobby(room, id, invite) {
  const { users, host, code, settings, phase } = room;
  const isHost = id === host;
  const me = users.find((user) => user.id === id);
  const loading = phase === 'loading';
  const entering = $('lobby').hidden;
  show('lobby', loading ? 'Preparing grid' : 'Race lobby');
  $('code').textContent = code;
  $('invite').value = invite;
  $('courseName').textContent = tracks[settings.track].name;
  $('className').textContent = difficulties[settings.difficulty].name;
  $('seats').replaceChildren(
    ...Array.from({ length: MAX_PLAYERS }, (_, slot) => {
      const user = users[slot];
      if (!user) return row(slot, '', '');
      const role = user.id === host ? 'Host' : user.ready ? 'Ready' : 'Not ready';
      const label = !user.connected ? 'Reconnecting' : loading ? (user.loaded ? 'On grid' : 'Loading') : role;
      const item = row(slot, user.name, (user === me ? 'You / ' : '') + label, user === me);
      item.classList.toggle('ready', user.connected && (loading ? user.loaded : user.ready));
      return item;
    })
  );
  const bots = `${settings.bots} ${settings.bots === 1 ? 'bot' : 'bots'}`;
  const occupancy = `${users.length} of ${MAX_PLAYERS} riders  /  ${bots}`;
  $('gridSize').textContent = touch ? occupancy : `${occupancy}  /  ${users.length + settings.bots} on grid`;
  $('roomTrack').value = settings.track;
  $('roomLevel').value = settings.difficulty;
  $('roomBots').value = settings.bots;
  $('setup').disabled = loading || !isHost;
  const allReady = users.length >= 2 && users.every((u) => u.connected && (u.id === host || u.ready));
  const action = $('gridAction');
  action.disabled = loading || (isHost && !allReady);
  action.textContent = loading
    ? 'Loading...'
    : isHost
      ? 'Start race'
      : me.ready
        ? 'Cancel ready'
        : 'Ready up';
  let hint;
  if (loading) hint = 'The countdown starts once everyone has loaded.';
  else if (users.length < 2) hint = 'Share the invite. You need one more human rider to race.';
  else if (isHost)
    hint = allReady
      ? touch
        ? 'All riders ready. Start the race.'
        : 'All riders ready. Press Enter to start.'
      : 'Waiting for riders to ready up.';
  else
    hint = me.ready
      ? 'Waiting for the host to start.'
      : 'Ready up to race. The host sets the course and bots.';
  status(room.notice || hint);
  if (touch) return;
  if (entering) (isHost ? $('copyInvite') : action).focus();
  else if (allReady && isHost && !loading && !document.activeElement.matches('select, input')) action.focus();
}

function results(room, id, board) {
  const { final, rows, remaining } = board;
  const slot = room.users.findIndex((user) => user.id === id);
  const own = rows.findIndex((r) => r.slot === slot);
  const mine = rows[own];
  show('classification', final ? 'Race results' : 'Live results');
  $('myResult').textContent =
    mine.status === 'finished'
      ? `${mine.name} / ${own + 1} of ${rows.length} / ${formatTime(mine.time)}`
      : `${mine.name} / ${STATUS[mine.status]}`;
  $('scores').replaceChildren(
    ...rows.map((r, i) => {
      const who = r.slot >= room.users.length ? `${r.name} (bot)` : r.name;
      const time =
        r.status === 'racing' ? `${r.left} m left` : r.time != null ? formatTime(r.time) : STATUS[r.status];
      return row(r.slot, `${i + 1}. ${who}`, time, r.slot === slot);
    })
  );
  const rematch = $('rematch');
  const wasHidden = rematch.hidden;
  rematch.hidden = !final || room.host !== id;
  rematch.disabled = false;
  if (!touch && wasHidden && !rematch.hidden) rematch.focus();
  status(
    !final
      ? `Race still live. Up to ${remaining}s remaining.`
      : room.host === id
        ? 'Return to the same room to set up another race.'
        : 'Waiting for the host to return to the lobby.'
  );
}

async function copyInvite() {
  const field = $('invite');
  const manual = touch
    ? 'Touch and hold the invite link to copy it.'
    : 'Link selected. Press Ctrl+C or Cmd+C to copy.';
  field.select();
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(field.value);
    else if (!document.execCommand?.('copy')) {
      status(manual);
      return;
    }
    status('Invite copied. Send it to riders who can reach this server.');
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    status(manual);
  }
}

function key(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  const text = e.target instanceof HTMLInputElement;
  const select = e.target instanceof HTMLSelectElement;
  if (e.code === 'Escape') {
    e.preventDefault();
    if (!e.repeat) $('exitRoom').click();
  } else if (e.code === 'Enter' && !select) {
    e.preventDefault();
    if (e.repeat) return true;
    if (e.target instanceof HTMLButtonElement) e.target.click();
    else if (!$('entry').hidden) ($('roomCode').value ? $('joinRoom') : $('createRoom')).click();
    else if (e.target === $('invite')) $('copyInvite').click();
    else if (!$('lobby').hidden) $('gridAction').click();
    else if (!$('rematch').hidden) $('rematch').click();
  } else if (
    !select &&
    (['ArrowUp', 'ArrowDown'].includes(e.code) || (!text && ['KeyW', 'KeyS'].includes(e.code)))
  ) {
    e.preventDefault();
    const controls = [
      ...$('multiplayer').querySelectorAll('button:enabled, input:enabled, select:enabled')
    ].filter((node) => node.getClientRects().length);
    const delta = ['ArrowUp', 'KeyW'].includes(e.code) ? -1 : 1;
    controls[(controls.indexOf(e.target) + delta + controls.length) % controls.length].focus();
  } else if (!text && !select && ['KeyF', 'KeyR', 'KeyM'].includes(e.code)) return false;
  return true;
}

export function bindRoom({ connect, send, action, exit }) {
  if (touch) {
    $('roomCode').placeholder = 'Code';
    $('copyInvite').textContent = 'Copy link';
  }
  function enter(type) {
    const origin = fromFile ? hostAddress($('serverAddress').value) : location.origin;
    const code = $('roomCode').value.trim().toUpperCase();
    if (!origin) return status('Enter the host address, for example http://192.168.1.8:8787.');
    if (type === 'join' && !CODE_PATTERN.test(code))
      return status('Enter the six-character code shown in the host lobby.');
    if (touch && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    $('createRoom').disabled = $('joinRoom').disabled = true;
    $('exitRoom').textContent = 'Cancel';
    status('Connecting to the race server...');
    connect(origin, { type, code, name: $('riderName').value.trim() });
  }
  $('createRoom').onclick = () => enter('create');
  $('joinRoom').onclick = () => enter('join');
  $('invite').onclick = () => $('invite').select();
  $('copyInvite').onclick = copyInvite;
  $('gridAction').onclick = action;
  $('exitRoom').onclick = exit;
  $('rematch').onclick = () => send({ type: 'rematch' });
  for (const [i, track] of tracks.entries()) $('roomTrack').add(new Option(track.name, i));
  for (const [i, level] of difficulties.entries()) $('roomLevel').add(new Option(level.name, i));
  for (let i = 0; i <= MAX_BOTS; i++) $('roomBots').add(new Option(i || 'Off', i));
  $('setup').onchange = () =>
    send({
      type: 'setup',
      track: Number($('roomTrack').value),
      difficulty: Number($('roomLevel').value),
      bots: Number($('roomBots').value)
    });
  return { entry, lobby, results, status, key };
}
