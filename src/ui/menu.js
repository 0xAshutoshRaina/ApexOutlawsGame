import { game, clearInput, touch } from '../state.js';
import { $, formatTime } from './dom.js';
import { wallet, save } from '../storage.js';
import { FIGHT_SPEED } from '../race/combat.js';
import { audioUpdate } from '../audio.js';
import { randomSource, upgrades } from '../config.js';
import { tracks, route, chooseTrack, difficulty, shiftDifficulty } from '../tracks.js';

let start, previewGarage, multiplayer;
export function openMenu(onStart, onGarage, onMultiplayer) {
  start = onStart;
  previewGarage = onGarage;
  multiplayer = onMultiplayer;
  screen('menu');
}

const controls = [
  ['Accelerate', 'ArrowUp', 'W'],
  ['Brake', 'ArrowDown', 'S'],
  ['Steer Left', 'ArrowLeft', 'A'],
  ['Steer Right', 'ArrowRight', 'D'],
  ['Lean Left (sharp)', 'Home', 'Q'],
  ['Lean Right (sharp)', 'PageUp', 'E'],
  ['Punch / Use Weapon / Grab Weapon', 'Insert OR Numpad0', 'J OR Z'],
  ['Backhand Punch', 'Space', 'K OR X'],
  ['Kick', 'Enter', 'L OR C'],
  ['Nitro', 'N', 'ShiftLeft'],
  ['Camera: Chase / Helmet', 'V', 'V'],
  ['Pause/Resume', 'P', 'Escape'],
  ['Mute', 'M', 'M'],
  ['Fullscreen', 'F', 'F'],
  ['Resolution: 1080p cap / Native', 'R', 'R'],
  [
    'Menu navigation',
    'ArrowUp/ArrowDown to select, Enter to confirm, Escape to go back',
    'W/S to select, Enter to confirm, Escape to go back'
  ]
];
const touchControls = [
  ['Steer', 'Hold an arrow. Slide up to lean harder or across to change direction.'],
  ['Accelerate', 'Hold Gas, or tap Auto gas to keep accelerating. Tap again to coast.'],
  ['Brake / Nitro', 'Hold Brake to slow down, or hold Nitro to boost on asphalt.'],
  ['Punch', 'Tap to hit a nearby rider, steal a weapon, or swing it.'],
  ['Backhand / Kick', 'Backhand is quick and close. Kick pushes a rival sideways.'],
  ['Camera', 'Tap the camera to switch between chase and helmet views.'],
  ['Pause', 'Pause to resume or quit. Online, the race continues while you coast.']
];
const icons = {
  riders:
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm10 14v-2a5 5 0 0 0-4-5m-2-11a4 4 0 0 1 0 8',
  infinity: 'M12 12C6 3 2 7 2 12s4 9 10 0 10-5 10 0-4 9-10 0Z',
  map: 'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3ZM8 2v17m8-14v17',
  flag: 'M4 22V3m0 1c6-5 10 5 17 0v11c-7 5-11-5-17 0M9 3v11m6-10v12M4 9c6-5 10 5 17 0',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  tool: 'M20 10a6 6 0 0 1-7 2L5 21a2 2 0 0 1-3-3l9-9a6 6 0 0 1 7-7l-4 4 4 4 4-4a6 6 0 0 1-2 4',
  back: 'M10 5l-7 7 7 7M3 12h17',
  home: 'M2 11l10-9 10 9M5 9v12h14V9',
  Engine: 'M3 19a10 10 0 1 1 18 0ZM12 15l5-7M6 12h1m5-6v1',
  Armor: 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6Z',
  Nitro: 'M14 2L4 13h7l-1 9 10-12h-7Z',
  Fists: 'M6 21l-4-8V9h3V5h4V3h4v2h4v2h4v7l-4 7ZM5 9h7v4H8m1-8v4m4-4v4m4-2v3',
  Chain: 'M10 7l4-4a5 5 0 0 1 7 7l-4 4m-3 3-4 4a5 5 0 0 1-7-7l4-4m1 2 6-6',
  Club: 'M3 21l-1-2 7-7 7-10 6 6-10 7-7 7Z'
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

function select(i) {
  game.selection = (i + game.actions.length) % game.actions.length;
  [...$('options').children].forEach((b, k) => b.classList.toggle('active', game.selection === k));
  if (game.state === 'tracks') preview();
}

function nextRace() {
  chooseTrack(tracks.indexOf(route) + 1);
  start();
}

export function changeClass(delta) {
  shiftDifficulty(delta);
  $('className').textContent = difficulty.name;
  $('difficulty').textContent = difficulty.name;
}

function preview() {
  const course = tracks[game.selection];
  const random = randomSource(688);
  $('courseName').textContent = course.name;
  const chart = $('profile').getContext('2d');
  chart.clearRect(0, 0, 800, 260);
  const sky = chart.createLinearGradient(0, 0, 0, 260);
  course.sky.forEach((color, i) => sky.addColorStop(1 - i * 0.5, '#' + color.toString(16).padStart(6, '0')));
  chart.fillStyle = sky;
  chart.fillRect(0, 0, 800, 260);
  chart.fillStyle = '#fff5cd';
  chart.beginPath();
  chart.arc(625, 103, 60, 0, Math.PI * 2);
  chart.fill();
  for (let layer = 0; layer < 3; layer++) {
    chart.beginPath();
    chart.moveTo(0, 260);
    for (let x = 0; x <= 800; x++) {
      const s = x * 6.25 + layer * 410;
      const ridge = course.hill(s) * 1.7 + course.center(s) * 0.35 + 3 * random();
      chart.lineTo(x, 127 + layer * 47 - ridge);
    }
    chart.lineTo(800, 260);
    chart.fillStyle = ['#2416335e', '#191029aa', '#100f1b'][layer];
    chart.fill();
  }
  const city = course.biome === 'city',
    snow = course.biome === 'alpine';
  if (course.biome === 'coast' || city) {
    chart.fillStyle = city ? '#232143' : '#d86554';
    chart.fillRect(0, 201, 800, 59);
    for (let i = 0; i < 170; i++) {
      chart.fillStyle = city ? '#7ab4ff80' : '#ffd68a91';
      chart.fillRect(500 + random() * 206, 201 + random() * 60, random() * 40, 1 + random() * 2);
    }
  }
  if (snow) {
    chart.fillStyle = '#523f58';
    chart.fill(new Path2D('M58 225L290 29 476 227Z'));
    chart.fillStyle = '#fff9ed';
    chart.fill(new Path2D('M169 131L290 29 377 122 308 91 279 121 255 98Z'));
  }
  for (let x = 0; x < 800; x += city ? 31 : 14) {
    chart.fillStyle = '#100f1b';
    if (city) {
      const h = 29 + random() * 105;
      chart.fillRect(x, 201 - h, 30, h);
      chart.fillStyle = '#ff9567';
      for (let y = 204 - h; y < 200; y += 8)
        for (let i = 0; i < 4; i++) if (random() > 0.58) chart.fillRect(x + 2 + 7 * i, y, 4, 3);
    } else if (course.biome === 'desert') {
      if (x % 98) continue;
      const y = 124 + random() * 60;
      chart.fillRect(x, y, 9, 260 - y);
      chart.fillRect(x - 14, y + 21, 6, 26);
      chart.fillRect(x - 14, y + 43, 17, 6);
      chart.fillRect(x + 18, y + 10, 6, 22);
      chart.fillRect(x + 6, y + 30, 18, 6);
    } else if (course.biome === 'forest' || x < 140 || x > 685) {
      const h = 40 + random() * (snow ? 98 : 126);
      chart.beginPath();
      chart.moveTo(x - 29, 260);
      chart.lineTo(x, 260 - h);
      chart.lineTo(x + 29, 260);
      chart.fill();
    }
  }
  $('terrain').textContent = course.description;
  $('routeTitle').textContent = course.name;
}
function buy(k) {
  const level = wallet[k],
    cost = 200 * (level + 1);
  if (level === 5 || wallet.money < cost) {
    $('report').textContent = level === 5 ? 'Maximum level reached' : `Need $${cost - wallet.money} more`;
    return;
  }
  wallet.money -= cost;
  wallet[k]++;
  save();
  screen('garage', game.selection);
  $('report').textContent = `${k} upgraded to level ${wallet[k]}`;
}
function screen(next, index = 0) {
  if (next === 'garage' && game.state !== 'garage') game.origin = game.state;
  if (next === 'menu') game.endless = false;
  game.state = next;
  clearInput();
  game.paused = false;
  audioUpdate();
  $('pause').hidden = $('hud').hidden = true;
  $('front').hidden = $('poster').hidden = false;
  $('front').scrollTop = 0;
  $('front').className = 'layer ' + (next === 'menu' ? '' : 'sub ') + next;
  $('panel').hidden = $('money').hidden = next === 'multiplayer';
  $('multiplayer').hidden = next !== 'multiplayer';
  $('logo').hidden = next !== 'menu';
  $('back').hidden = next === 'menu';
  $('touchBack').hidden = !['tracks', 'garage', 'help'].includes(next);
  $('money').textContent = '$' + wallet.money.toLocaleString('en-US');
  $('courseName').textContent = route.name;
  $('raceLength').textContent = game.endless ? 'Endless' : '5.0 km';
  $('className').textContent = difficulty.name;
  document.title = `Apex Outlaws | ${route.name}`;
  if (next === 'multiplayer') return;
  $('report').hidden = next !== 'garage';
  $('report').textContent = '';
  const heading = document.querySelector('h1');
  heading.hidden = next === 'menu';
  let details = '';
  const home = ['Menu', 'home', () => screen('menu')],
    garage = ['Bike Garage', 'tool', () => screen('garage')];
  if (next === 'menu') {
    game.actions = [
      ['Start Race', 'flag', start],
      ['How to Play', 'book', () => screen('help')],
      garage,
      [
        'Endless Ride',
        'infinity',
        () => {
          game.endless = true;
          screen('tracks', tracks.indexOf(route));
        }
      ],
      ['Race Setup', 'map', () => screen('tracks', tracks.indexOf(route))],
      ['Multiplayer <small>2&ndash;4</small>', 'riders', multiplayer]
    ];
  } else if (next === 'tracks') {
    heading.textContent = game.endless ? 'Endless Ride' : 'Choose track';
    details = `<div class="classPicker">Difficulty <button id="prevClass" aria-label="Previous difficulty">&lt;</button>
      <b id="difficulty">${difficulty.name}</b><button id="nextClass" aria-label="Next difficulty">&gt;</button>
      <kbd>&larr;</kbd><kbd>&rarr;</kbd></div>
      <aside id="preview"><canvas width="800" height="260" id="profile"></canvas>
      <strong id="routeTitle"></strong><p id="terrain"></p>
      <b>${game.endless ? 'No finish line or police &nbsp; / &nbsp; Enter to ride' : 'Enter to race &nbsp; / &nbsp; Esc to return'}</b></aside>`;
    game.actions = tracks.map((course, i) => [
      course.name,
      'flag',
      () => {
        chooseTrack(i);
        start();
      }
    ]);
  } else if (next === 'help') {
    heading.textContent = 'How to Play';
    const headers = touch ? ['Action', 'Touch controls'] : ['Action', 'Original', 'Modern'];
    const rows = touch ? touchControls : controls;
    details = `<table><thead><tr>${headers.map((label) => `<th>${label}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => '<tr>' + row.map((cell) => `<td>${cell}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
    details += `<p class="fightTip"><b>Gold:</b> Punch as bikes draw level at ${FIGHT_SPEED}+ km/h, steal a weapon or swing it for a one-hit knockdown. <b>Red:</b> Dodge or counter.</p>`;
    game.actions = [['Back', 'back', () => screen('menu', 1)]];
  } else if (next === 'garage') {
    heading.textContent = 'Bike Garage';
    $('report').textContent = touch ? 'Tap an upgrade to buy it' : 'Hold A / D to rotate the bike';
    previewGarage();
    details = `<b>${190 + 15 * wallet.Engine} km/h</b> top speed &nbsp; / &nbsp; <b>${2 + 0.5 * wallet.Armor}s</b> remount shield &nbsp; / &nbsp; <b>${4 + wallet.Nitro}s</b> nitro`;
    game.actions = upgrades.map((k) => [
      `${k}<span class="levels" aria-label="Level ${wallet[k]}">${Array.from({ length: 5 }, (_, i) => `<i class="${i < wallet[k] ? 'on' : ''}"></i>`).join('')}</span><span class="price">${wallet[k] === 5 ? 'Max' : '$' + 200 * (wallet[k] + 1)}</span>`,
      k,
      () => buy(k)
    ]);
    game.actions.push(
      [
        game.origin === 'finished' ? 'Next Race' : 'Start Race',
        'flag',
        game.origin === 'finished' ? nextRace : start
      ],
      home
    );
  } else if (next === 'finished') {
    heading.textContent = game.result.rank === 1 ? 'Victory' : 'Finished';
    details = `<strong>${game.result.rank} / 13 &nbsp; ${formatTime(game.clock)}</strong><br>Prize $${game.result.prize} &nbsp; + &nbsp; ${game.knockouts} knockdowns &times; $100<br><b>Earned $${game.result.prize + game.knockouts * 100}</b>`;
    game.actions = [['Next Race', 'flag', nextRace], garage, home];
  } else {
    heading.textContent = next;
    details = 'Earned $0 &nbsp; / &nbsp; <b>Repair fee $200</b>';
    game.actions = [['Retry', 'flag', start], home];
  }
  $('details').innerHTML = details;
  if (next === 'tracks') {
    $('prevClass').onclick = () => changeClass(-1);
    $('nextClass').onclick = () => changeClass(1);
  }
  $('options').replaceChildren(
    ...game.actions.map(([label, symbol, run], i) => {
      const b = document.createElement('button');
      b.className = 'option';
      b.innerHTML = icon(symbol) + label;
      b.onmousemove = () => {
        if (i !== game.selection) select(i);
      };
      b.onclick = run;
      return b;
    })
  );
  select(index);
}

export { select, screen, icon };
