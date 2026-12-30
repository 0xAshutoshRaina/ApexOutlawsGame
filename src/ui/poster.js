import { $ } from './dom.js';
import { PLAYER_NUMBER, randomSource } from '../config.js';

// MENU ART - a screen-printed coastal sunset and the player's sport bike.
function poster() {
  const c = $('poster').getContext('2d'),
    rand = randomSource(71);
  c.scale(1.2, 1.2);
  function grad(x, y, X, Y, ...colors) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function path(d, fill, stroke, width = 1) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function rect(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function disk(x, y, r, col, stroke, width = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  const sky = grad(0, 0, 0, 510, '#362642', '#945262', '#fc7554', '#ffac5c', '#ffd17c');
  rect(0, 0, 1600, 900, sky);
  const halo = c.createRadialGradient(1110, 290, 120, 1110, 290, 570);
  halo.addColorStop(0, '#ffbc5fd4');
  halo.addColorStop(1, '#ff593500');
  rect(0, 0, 1600, 570, halo);
  disk(1110, 283, 151, grad(0, 136, 0, 410, '#fff9cc', '#ffeb99', '#ffc265'));
  for (let i = 0; i < 82; i++) {
    const x = rand() * 1660 - 90,
      y = rand() * 362,
      w = rand() * 245 + 10,
      h = rand() ** 3 * 15 + 1;
    if (Math.abs(x - 1100) < 190 && y < 275) continue;
    path(
      `M${x - w * 0.4} ${y} l${w * 0.5} ${-h * 0.38} ${w * 0.2} ${-h} ${w * 0.3} ${h * 0.75} ${w * 0.6} ${h * 0.45}Z`,
      y < 165 ? '#64364f55' : '#ff895481'
    );
    rect(x, y, w * 0.7, 0.8, '#ffcb847a');
  }
  for (let i = 0; i < 8; i++) rect(957, 333 + i * 12, 310, i * 0.75 + 1, '#ffae58');
  function ridge(points, color, roughness) {
    c.beginPath();
    c.moveTo(0, 580);
    let noise = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [x, y] = points[i];
      for (let k = a; k < x; k += 2) {
        noise = noise * 0.81 + (rand() - 0.5) * roughness;
        c.lineTo(k, b + ((y - b) * (k - a)) / (x - a) + noise);
      }
    }
    c.lineTo(1600, 580);
    c.fillStyle = color;
    c.fill();
  }
  ridge(
    [
      [0, 270],
      [590, 290],
      [736, 345],
      [832, 306],
      [965, 379],
      [1070, 392],
      [1150, 384],
      [1272, 327],
      [1310, 340],
      [1435, 259],
      [1600, 200]
    ],
    '#d56854',
    6
  );
  ridge(
    [
      [0, 190],
      [485, 210],
      [573, 251],
      [645, 219],
      [760, 315],
      [788, 306],
      [902, 395],
      [1035, 425],
      [1200, 428],
      [1330, 370],
      [1462, 310],
      [1600, 287]
    ],
    '#914356',
    7
  );
  rect(0, 427, 1600, 152, grad(0, 427, 0, 565, '#fda169', '#a25560', '#493049'));
  for (let i = 0; i < 930; i++) {
    const x = rand() * 1600,
      y = 428 + rand() * 126;
    rect(
      x,
      y,
      5 + rand() * 74,
      0.4 + rand() * 1.6,
      Math.abs(x - 1082) < rand() * 150 ? '#ffda87bf' : rand() < 0.5 ? '#ffac7155' : '#692d494f'
    );
  }
  ridge(
    [
      [0, 113],
      [420, 295],
      [559, 274],
      [628, 300],
      [717, 377],
      [798, 403],
      [885, 450],
      [1030, 482],
      [1190, 467],
      [1300, 435],
      [1420, 351],
      [1600, 278]
    ],
    '#492a42',
    6
  );
  // Open the cove between the headlands.
  path('M842 432 L1290 432 1195 465 1024 486 937 468 894 464Z', grad(0, 430, 0, 487, '#ffa665', '#c76b62'));
  for (let i = 0; i < 100; i++) rect(950 + rand() * 220, 433 + rand() * 31, rand() * 75, 1, '#ffdf8da8');
  function pine(x, y, h, col) {
    rect(x - h * 0.012, y - h, h * 0.023, h, col);
    for (let k = 0; k < 19; k++) {
      const t = k / 23,
        w = (0.02 + 0.15 * t) * h * (0.75 + rand() * 0.42),
        b = y - h + t * h;
      path(`M${x} ${b - h * 0.05}l${w} ${h * 0.16} -${w} -${h * 0.034} -${w * 1.07} ${h * 0.044}Z`, col);
    }
  }
  for (let i = 0; i < 175; i++) {
    const x = rand() * 1660,
      dist = Math.abs(x - 1010);
    if (dist > 315) pine(x, 536, Math.max(30, (dist - 200) * (0.18 + rand() * 0.35)), '#301f35');
  }
  for (const [x, h] of [
    [1605, 540],
    [1545, 421],
    [1480, 295],
    [1410, 208],
    [1378, 245],
    [65, 520],
    [176, 408],
    [282, 277],
    [471, 231],
    [540, 185]
  ])
    pine(x, 551, h, '#191526');
  for (const [x, y, s] of [
    [825, 196, 12],
    [867, 218, 7],
    [912, 185, 8],
    [883, 161, 5],
    [799, 224, 6]
  ]) {
    path(
      `M${x - s} ${y - s * 0.42}q${s * 0.55} 0 ${s} ${s * 0.3}q${s * 0.4} -${s * 0.55} ${s} -${s * 0.55}q-${s * 0.6} ${s * 0.23} -${s} ${s}Z`,
      '#4b2835'
    );
  }
  path('M0 474L625 476 812 508 1600 476V900H0Z', '#221c2d');
  path(
    'M0 625L836 509 1214 509 1600 557V900H0Z',
    grad(0, 500, 0, 820, '#794053', '#392637', '#171521', '#110f19')
  );
  path('M0 692L864 516 883 516 0 730ZM912 536L957 536 1600 811 1600 862Z', '#e27c48');
  path('M0 554L1600 493V510L0 572ZM0 583L1600 517V523L0 590Z', '#241926', '#bb604c', 2);
  for (let i = 0; i < 13; i++) rect(i * 143, 548 - i * 5.5, 12, 60, '#201724');
  for (let i = 0; i < 5600; i++)
    rect(rand() * 1600, 570 + rand() * 330, rand() * 19 + 1, rand() * 2, '#f4ae8220');
  const shade = grad(0, 260, 932, 400, '#0a0a13f5', '#110e1be8', '#1a12218c', '#1b132000');
  rect(0, 0, 1600, 900, shade);
  rect(0, 665, 1600, 235, grad(0, 665, 0, 900, '#0c0b1200', '#0b0a12c0', '#090910'));

  c.save();
  c.translate(687, 357);
  c.scale(1.045, 1.045);
  const ink = '#0d0c16',
    rim = '#433849',
    red = '#fa3a1d',
    light = '#ffb157',
    silver = '#b0a0a0';
  const steel = grad(0, 120, 35, 263, '#fff1c9', '#675461', '#25202c', '#968089', '#352d39');
  const paint = grad(0, 53, 15, 231, '#ffc15d', '#ff5723', '#d51f1c', '#7b1321');
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.save();
  c.translate(399, 385);
  c.scale(1, 0.052);
  disk(0, 0, 465, '#080811ed');
  c.restore();
  function wheel(x, y, r) {
    c.save();
    c.translate(x, y);
    c.scale(0.96, 1);
    disk(0, 0, r, grad(0, -r, 0, r, '#64505c', ink, '#070710'), ink, 4);
    disk(0, 0, r - 8, null, '#292532', 5);
    disk(0, 0, r - 24, ink, '#5a4950', 3);
    disk(0, 0, r - 30, '#2b2330', '#bd8149', 4);
    disk(0, 0, r - 38, '#171420', '#615361', 3);
    for (let i = 0; i < 48; i++) {
      c.rotate(Math.PI / 24);
      path(`M-5 ${r - 14}l9 9`, null, '#090912', 2);
      if (i % 4 === 0) path(`M-8 17L-13 ${r - 36} 0 ${r - 36} 6 16Z`, rim, '#88737a', 1.5);
    }
    disk(0, 0, r * 0.5, null, '#98858a', 13);
    disk(0, 0, r * 0.44, null, rim, 3);
    for (let i = 0; i < 28; i++) {
      c.rotate(Math.PI / 14);
      disk(0, r * 0.5, 2.3, ink);
    }
    disk(0, 0, 26, ink, silver, 3);
    disk(0, 0, 12, rim, '#edbb8c', 3);
    disk(0, 0, 6, ink);
    c.restore();
  }
  wheel(166, 256, 128);
  wheel(692, 263, 120);
  path('M16 133Q105 75 236 119L292 186 243 154Q118 102 16 166Z', ink, rim, 4);
  path('M152 246L395 217 425 268 163 277Z', steel, ink, 7);
  path('M167 245L381 230 404 255 172 267Z', ink, rim, 2);
  path('M156 235L390 222M157 280L393 266', null, '#a8897b', 3);
  for (let i = 0; i < 13; i++) {
    path(`M${247 + i * 5} ${117 + i * 7}l27 -10`, null, i % 2 ? ink : light, 6);
  }
  path('M200 102L327 193 529 93 568 153 503 324 343 333 273 189Z', ink, rim, 6);
  for (let i = 0; i < 4; i++) {
    const x = 476 + i * 14;
    const tube = `M${x} 197 Q${x + 65} ${290 + i * 10} ${x - 13} ${303 + i * 8} L297 ${306 + i * 8}`;
    path(tube, null, ink, 16);
    path(tube, null, '#906357', 10);
    path(tube, null, '#ef9e60', 2);
  }
  path('M348 158L476 133 508 222 459 274 360 242Z', rim, ink, 6);
  for (let i = 0; i < 10; i++)
    path(`M${362 + i * 2} ${174 + i * 6}l111 -18`, null, i % 2 ? '#0d0b12' : '#917880', 4);
  for (const [x, y, r] of [
    [393, 254, 52],
    [460, 252, 35],
    [339, 245, 25]
  ]) {
    disk(x, y, r, steel, ink, 5);
    disk(x, y, r * 0.78, '#29212b', rim, 3);
    disk(x, y, r * 0.52, ink, '#5f4950', 3);
    for (let i = 0; i < 6; i++)
      disk(x + Math.cos(i * 1.047) * r * 0.87, y + Math.sin(i * 1.047) * r * 0.87, 2.6, '#d5a486');
  }
  path('M213 104L357 238 322 133 538 103M292 178L365 127', null, '#a51b1d', 13);
  path('M213 100L350 227M320 131L525 104', null, '#ff7234', 3);
  path('M590 184Q656 100 769 173L792 206Q711 164 625 206L601 237Z', paint, ink, 5);
  path('M604 180Q673 115 765 172', null, '#ff9c48', 4);
  for (const x of [564, 600]) {
    path(`M${x} 63L${x + 91} 263`, null, ink, 29);
    path(`M${x} 63L${x + 82} 243`, null, '#be6422', 17);
    path(`M${x - 4} 61L${x + 71} 224`, null, '#ffce64', 5);
    path(`M${x + 66} 205l24 56`, null, steel, 19);
  }
  disk(689, 262, 15, rim, ink, 4);
  disk(689, 262, 7, silver);
  path('M40 52L124 43 254 86 385 77 330 148 241 143 174 108 60 85Z', paint, ink, 7);
  path('M103 44L222 59Q258 84 361 72L337 103 249 105 193 72Z', ink, '#57404d', 4);
  path('M51 57L139 52 230 98 183 96 64 73Z', '#fff0c9');
  path('M44 69L126 83 56 83Z', '#ff221b');
  path('M43 70L101 78', null, '#ff9560', 6);
  path('M296 94Q312 58 368 39 Q415 15 482 36L541 78 493 127 364 131Z', paint, ink, 6);
  path('M307 89Q350 19 452 35L476 42Q367 36 334 88Z', '#ffad56');
  path('M324 97L439 68 497 77 450 96 365 119Z', '#e8321b');
  path('M358 95L395 75 433 73 399 85 378 101Z M384 103L414 87 434 87 410 100Z', '#fff0c9');
  path(
    'M487 67L566 72 562 32 529 -21Q611 -16 655 45L701 100 599 139 555 247 487 305 513 197 459 137Z',
    paint,
    ink,
    6
  );
  path('M530 -22Q589 -29 641 30L553 18Z', '#221a2c', '#ff9663', 3);
  path('M550 -16L598 6 556 -4Z', '#785060');
  path('M569 62L676 73 698 100 613 112Z', ink);
  path('M607 74L679 82 693 96 642 94Z', '#fff5ca', '#ffc34e', 4);
  path('M480 126L570 82 592 112 571 173 499 221 538 156Z', ink);
  path('M469 128L550 100 582 116 558 166 490 186 510 146Z', '#fbe6c6');
  c.fillStyle = ink;
  c.font = 'italic 1000 50px Arial';
  c.fillText(String(PLAYER_NUMBER).padStart(2, '0'), 504, 158);
  for (let i = 0; i < 3; i++) path(`M${505 + i * 13} 77l9 2 -14 18 -11 -1Z`, ink);
  path('M549 207L489 256 520 244 485 306 550 271 577 211Z', paint, ink, 3);
  path('M322 287L397 314 530 284 485 343 335 343Z', paint, ink, 5);
  path('M336 317L470 326 505 308 480 337 350 337Z', ink);
  c.font = 'italic 1000 15px Arial';
  c.fillStyle = '#ffdcab';
  c.fillText('VXR', 375, 338);
  c.fillStyle = red;
  c.fillText('950', 410, 338);
  path('M369 327L161 230 106 228 115 263 283 329Z', steel, ink, 6);
  path('M117 235L189 242 321 309 280 310 131 261Z', '#211c27', '#ba967a', 3);
  path('M143 239L154 268M252 281L266 304', null, silver, 5);
  path('M95 232L113 229 126 260 103 257Z', ink, silver, 3);
  path('M246 141L321 135 358 177 280 172Z', ink, rim, 3);
  path('M323 178L301 267 344 238Z', steel, ink, 4);
  path('M292 266L332 266M540 69L503 24 458 21M568 26L542 -27 506 -37', null, ink, 10);
  path('M533 -27L490 -31 471 -53 527 -46Z', ink, '#955661', 3);
  path('M456 18L502 20', null, '#978287', 5);
  path('M696 87L953 73 957 158 696 99Z', grad(696, 0, 940, 0, '#ffeaaa80', '#ffb04600'));
  c.restore();
  const pixels = c.getImageData(0, 0, 1920, 1080);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = (rand() - 0.5) * 16;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += n;
  }
  c.putImageData(pixels, 0, 0);
}
function lettering() {
  const glyph = {
    A: 'M0 100L14 0H55L69 100H44L42 80H26L24 100ZM28 60H40L34 17Z',
    P: 'M0 100V0H56L66 10V55L55 67H26V100ZM26 21V46H41V21Z',
    E: 'M0 100V0H63V22H26V39H57V60H26V78H63V100Z',
    X: 'M0 0H27L36 29 46 0H72L51 49 72 100H45L35 69 25 100H-2L20 49Z',
    O: 'M0 12L12 0H55L67 12V88L55 100H12L0 88ZM26 22V78H41V22Z',
    U: 'M0 0H26V78H41V0H67V88L55 100H12L0 88Z',
    T: 'M0 0H67V23H46V100H20V23H0Z',
    L: 'M0 0H26V77H59V100H0Z',
    W: 'M0 0H24L27 61 36 0H57L65 61 70 0H93L81 100H53L46 54 39 100H11Z',
    S: 'M0 11L11 0H55L66 11V32H41V21H25V38L56 44 66 55V89L55 100H11L0 89V68H25V79H41V62L10 55 0 45Z'
  };
  const c = $('logo').getContext('2d'),
    rand = randomSource(92);
  function word(text, x, y, sx, sy, col) {
    c.save();
    c.transform(sx, 0, -0.23 * sy, sy, x, y);
    c.fillStyle = col;
    for (const ch of text) {
      c.fill(new Path2D(glyph[ch]), 'evenodd');
      c.translate(({ W: 93, L: 59, E: 63, A: 69 }[ch] || 67) + 5, 0);
    }
    c.restore();
  }
  word('APEX', 145, 22, 3.49, 2.84, '#fff4d9');
  word('OUTLAWS', 77, 323, 2.38, 2.32, '#ff5023');
  c.fillStyle = '#ff5023';
  for (let i = 0; i < 3; i++) c.fill(new Path2D(`M${1172 + i * 55} 22h35l-66 284h-35Z`));
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 4200; i++) c.fillRect(rand() * 1350, rand() * 574, rand() ** 6 * 14 + 1, rand() * 2.7);
}

export { poster, lettering };
