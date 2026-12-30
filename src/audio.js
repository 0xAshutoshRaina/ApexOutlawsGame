import { game, inGame, held } from './state.js';
import { sin, ROAD } from './config.js';

// AUDIO
let audio, master, engine, wind, tyres, siren, noise;
function initAudio() {
  if (audio) {
    if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume();
    return;
  }
  audio = new AudioContext();
  master = audio.createGain();
  master.connect(audio.destination);
  noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function loop(type, cutoff) {
    const src = type ? audio.createOscillator() : audio.createBufferSource();
    if (type) src.type = type;
    else {
      src.buffer = noise;
      src.loop = true;
    }
    const gain = audio.createGain(),
      filter = audio.createBiquadFilter();
    filter.frequency.value = cutoff;
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    return { src, level: gain.gain, cutoff: filter.frequency };
  }
  engine = loop('sawtooth', 420);
  wind = loop(null, 1200);
  tyres = loop(null, 420);
  siren = loop('sine', 1600);
  audioUpdate();
}
function sound(kind) {
  if (!audio || game.muted || game.paused) return;
  const [freq, end, duration, volume] = {
    tick: [610, 610, 0.13, 0.24],
    go: [1140, 1140, 0.37, 0.26],
    punch: [155, 39, 0.18, 0.6],
    backhand: [213, 53, 0.13, 0.49],
    kick: [109, 28, 0.29, 0.7],
    swish: [0, 1240, 0.14, 0.18],
    snap: [0, 3800, 0.076, 0.52],
    Chain: [0, 2400, 0.26, 0.46],
    Club: [0, 780, 0.21, 0.48],
    crash: [0, 510, 0.95, 0.9],
    hit: [135, 39, 0.25, 0.6]
  }[kind];
  const src = freq ? audio.createOscillator() : audio.createBufferSource(),
    g = audio.createGain(),
    t = audio.currentTime;
  if (freq) {
    src.frequency.setValueAtTime(freq, t);
    src.frequency.exponentialRampToValueAtTime(end, t + duration);
    src.connect(g);
  } else {
    src.buffer = noise;
    const f = audio.createBiquadFilter();
    f.frequency.setValueAtTime(end * 2, t);
    f.frequency.exponentialRampToValueAtTime(end * 0.18, t + duration);
    src.connect(f).connect(g);
  }
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  g.connect(master);
  src.start();
  src.stop(t + duration);
}
function audioUpdate() {
  if (!audio) return;
  const t = audio.currentTime,
    active = inGame() && !game.paused;
  master.gain.setTargetAtTime(game.muted || game.paused ? 0 : 0.54, t, 0.015);
  const speed = game.player?.speed || 0,
    rev = held('ArrowUp', 'KeyW') && game.state === 'countdown';
  engine.level.setTargetAtTime(active ? 0.17 : 0, t, 0.045);
  engine.src.frequency.setTargetAtTime(
    rev ? 116 + sin(t * 13) * 25 : 38 + speed * 0.68 + (speed % 42) * 0.68,
    t,
    0.065
  );
  wind.level.setTargetAtTime(active ? speed * 0.00084 : 0, t, 0.08);
  const shoulder = active && !game.player.crash && Math.abs(game.player.x) > ROAD;
  tyres.level.setTargetAtTime(shoulder ? 0.33 * Math.min(1, speed / 80) : 0, t, 0.06);
  tyres.cutoff.setTargetAtTime(game.player?.scraping ? 2200 : 310 + speed * 2, t, 0.04);
  const nearby = active && game.cop?.active && !game.cop.crash && Math.abs(game.cop.s - game.player.s) < 150;
  siren.level.setTargetAtTime(nearby ? 0.095 : 0, t, 0.04);
  siren.src.frequency.setTargetAtTime(770 + sin(t * 6) * 225, t, 0.025);
}

export { audioUpdate, initAudio, sound };
