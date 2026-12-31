import { $, formatTime } from './dom.js';
import { game, touch } from '../state.js';
import { position } from '../race/player.js';
import { FINISH, clamp, abs, cos, sin, POLICE_COMBAT_SPEED, CONTACT_PHASE, ROAD } from '../config.js';
import { strikeCue } from '../race/combat.js';
import { icon } from './menu.js';
import { camera, V } from '../render/device.js';
import { bendAhead } from '../tracks.js';
import { STATUS } from '../network/protocol.js';
import { syncPad } from '../touch.js';

// HUD
const streak = $('streaks').getContext('2d');
const boost = $(touch ? 'touchBoost' : 'boost');
const weaponLabel = $(touch ? 'touchPunch' : 'weapon');
export function resizeHud(width, height) {
  streak.canvas.width = width;
  streak.canvas.height = height;
  streak.setTransform(width / 1280, 0, 0, height / 720, 0, 0);
}

export function configureHud() {
  $('rankLabel').textContent = game.endless ? 'Knockdowns' : 'Position';
  $('field').hidden = game.endless;
  $('field').textContent = `/${game.online ? game.field : game.rivals.length + 1}`;
  $('riders').hidden = $('onlineClock').hidden = !game.online;
  $('riders').replaceChildren();
  if (game.online) {
    for (const a of game.actors.filter((rider) => rider.human)) {
      const row = document.createElement('div');
      row.style.setProperty('--color', a.model.spec.hex);
      row.classList.toggle('local', a === game.player);
      row.append(document.createElement('span'), document.createElement('b'), document.createElement('span'));
      row.children[1].textContent = a.name;
      $('riders').append(row);
    }
  }
  $('pauseLabel').textContent = game.online
    ? 'Controls paused / Race continues'
    : touch
      ? 'Paused'
      : 'Paused - Press P to resume';
  $('resumeHint').hidden = !game.online;
  $('resumeRide').disabled = false;
  if (touch) syncPad();
  $('distanceUnit').textContent = game.endless ? 'km ridden' : 'm left';
}

function standings() {
  const rows = $('riders').children;
  for (let slot = 0; slot < rows.length; slot++) {
    const a = game.actors[slot],
      row = rows[slot],
      status = game.places?.[slot];
    const gap = Math.round(a.s - game.player.s);
    row.style.order = typeof status === 'number' ? status : status === 'finished' ? 0 : 99;
    row.children[0].textContent = typeof status === 'number' ? status : '-';
    row.children[2].textContent =
      STATUS[status] ||
      (a === game.player ? 'You' : !a.connected ? 'Offline' : `${gap > 0 ? '+' : ''}${gap} m`);
  }
  $('onlineClock').textContent =
    game.remaining <= 45
      ? `${game.remaining}s to finish`
      : game.response
        ? `Link ${game.response} ms`
        : 'Live';
}
function hud() {
  const p = game.player;
  if (game.online) standings();
  $('rank').textContent = game.endless ? game.knockouts : position();
  $('left').textContent = game.endless ? (p.s / 1000).toFixed(2) : Math.max(0, Math.ceil(FINISH - p.s));
  $('speed').textContent = Math.round(p.speed);
  $('time').textContent = formatTime(game.clock);
  const { bend, limit } = bendAhead(p.s);
  const braking = p.speed > limit;
  $('bend').hidden =
    !!p.crash || p.speed < 92 || limit > p.speed + 26 || (!game.endless && p.s > FINISH - 45);
  if (!$('bend').hidden) {
    $('bend').classList.toggle('brake', braking);
    $('bend').textContent =
      `${bend > 0 ? 'LEFT' : 'RIGHT'}  /  ${braking ? 'BRAKE  ' : ''}${Math.floor(limit)} km/h`;
  }
  boost.style.transform = `scaleX(${p.fuel / p.capacity})`;
  $('wanted').hidden = !game.cop.active || !!game.cop.crash || (game.online && game.pursuit !== p);
  if (!$('wanted').hidden) {
    const gap = Math.max(0, Math.floor(p.s - game.cop.s));
    let status = `Police  /  Gap ${gap} of 150 m`;
    if (p.immune || p.crash) status = 'Police  /  Protected';
    else if (p.speed < POLICE_COMBAT_SPEED) status = 'Police  /  Accelerate now';
    else if (game.cop.heat > 0 && p.speed < 80) status = 'Arrest risk  /  Reach 80 km/h';
    $('pursuitStatus').textContent = status;
  }
  $('heat').style.transform = `scaleX(${game.cop.heat})`;
  $('flash').style.opacity = game.flash;
  const weapon = p.weapon || 'Fists';
  if (weaponLabel.dataset.name !== weapon) {
    weaponLabel.dataset.name = weapon;
    weaponLabel.innerHTML = icon(weapon) + (touch && !p.weapon ? 'Punch' : weapon);
  }
  if (!touch)
    $('tips').style.opacity = game.state === 'countdown' || p.crash ? 0 : clamp(10 - game.clock, 0, 1);
  $('counter').textContent =
    game.state === 'countdown' ? Math.ceil(game.countdown) : game.clock < 0.78 ? 'GO!' : '';
  const fighting = game.state === 'racing' && !p.crash;
  const threat =
    fighting &&
    game.actors.find(
      (a) => a.active && a.swing?.target === p && a.swing.elapsed < a.swing.duration * CONTACT_PHASE
    );
  const cue = fighting && !threat && strikeCue(p, game.actors);
  weaponLabel.classList.toggle('opening', !!cue);
  const callout = $('callout');
  callout.classList.toggle('danger', !!threat);
  if (threat) {
    const side = threat.swing.side;
    callout.textContent = p.x * side > ROAD - 0.8 ? 'Counter!' : `Dodge ${side > 0 ? 'right' : 'left'}`;
  } else callout.textContent = game.messageTime > 0 && game.clock >= 0.78 ? game.message : '';
  const labels = [];
  for (const a of [...game.rivals, game.cop].sort((a, b) => a.s - b.s)) {
    const tag = a.tag;
    tag.hidden =
      !a.model.root.visible ||
      !a.model.lean.visible ||
      p.crash > 0 ||
      a.crash > 0 ||
      a.s < p.s - 1.8 ||
      a.s > p.s + 12 ||
      game.countdown > 1.1;
    if (tag.hidden) continue;
    const v = a.model.head.getWorldPosition(new V());
    v.y += 0.36;
    const distance = v.distanceTo(camera.position);
    v.project(camera);
    if (
      v.z < -1 ||
      v.z > 1 ||
      abs(v.x) > 0.94 ||
      v.y > 0.65 ||
      (touch && callout.textContent && abs(v.x) < 0.48 && v.y > 0.13 && v.y < 0.39) ||
      (game.places && game.online && v.x > 0.45 && v.y > 0.58 - 0.075 * game.places.length) ||
      labels.some((l) => abs(l.x - v.x) < 0.19 && abs(l.y - v.y) < 0.063) ||
      (game.clock < 0.78 && abs(v.x) < 0.19)
    ) {
      tag.hidden = true;
      continue;
    }
    labels.push(v);
    tag.style.left = 50 + 50 * v.x + '%';
    tag.style.top = 50 - 50 * v.y + '%';
    tag.style.transform = `translate(-50%, -100%) scale(${clamp(1.25 - distance * 0.034, 0.75, 1.15)})`;
    const opening = a === cue?.target;
    tag.classList.toggle('opening', opening);
    tag.classList.toggle('danger', a === threat);
    tag.textContent = opening
      ? `${a.name} / ${cue.action}`
      : `${a.name}${a.weapon ? ' / ' + a.weapon : ''}${a.human ? '' : '  ' + a.hp}`;
  }
  if (cue && cue.target.tag.hidden && !callout.textContent && game.clock >= 0.78)
    callout.textContent = `${cue.action}  /  ${cue.target.x < p.x ? 'Left' : 'Right'}`;
  streak.clearRect(0, 0, 1280, 720);
  if (game.impact) {
    const { target, side, time, kick, offset } = game.impact;
    const age = (game.clock - time) / 0.155;
    if (age >= 1) game.impact = null;
    else if (!game.helmetView || p.crash || target !== p) {
      const limb = target.model.limbs.find((l) => l.k === -side);
      const v = (kick ? limb.hip : limb.shoulder)
        .getWorldPosition(new V())
        .add(new V(...offset))
        .project(camera);
      if (v.z >= -1 && v.z <= 1) {
        streak.save();
        streak.translate(640 * (v.x + 1), 360 * (1 - v.y));
        streak.globalAlpha = 1 - age;
        for (let i = 0; i < 12; i++) {
          streak.rotate(2.4);
          streak.fillStyle = i % 3 ? '#ffeab1' : '#ff6b28';
          const r = 5 + age * 36;
          streak.beginPath();
          streak.moveTo(r, -2);
          streak.lineTo(r + 9 + (i % 5) * 5, 0);
          streak.lineTo(r, 2);
          streak.fill();
        }
        streak.restore();
      }
    }
  }
  if (p.speed > 145) {
    streak.strokeStyle = `rgba(255,225,194,${clamp((p.speed - 145) / 545, 0, 0.24)})`;
    streak.beginPath();
    for (let i = 0; i < 45; i++) {
      const angle = i * 2.4,
        r = 0.74 + ((game.clock * 1.9 + i * 0.418) % 0.42),
        x = cos(angle) * 787,
        y = sin(angle) * 458;
      streak.moveTo(640 + x * r, 360 + y * r);
      streak.lineTo(640 + x * (r + 0.17), 360 + y * (r + 0.17));
    }
    streak.stroke();
  }
}

export { hud };
