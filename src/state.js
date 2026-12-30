const game = {
  state: 'menu',
  endless: false,
  online: false,
  wallet: { money: 0, Engine: 0, Armor: 0, Nitro: 0 },
  helmetView: false,
  paused: false,
  muted: false,
  selection: 0,
  actions: [],
  origin: 'menu',
  player: null,
  rivals: [],
  cop: null,
  traffic: [],
  actors: [],
  clock: 0,
  countdown: 0,
  knockouts: 0,
  result: null,
  shake: 0,
  flash: 0,
  impact: null,
  message: '',
  messageTime: 0,
  loading: false,
  ready: false,
  nextCar: 0,
  checkpoint: 0,
  last: 0,
  frameId: null,
  random: Math.random
};
const inGame = (race = game) => race.state === 'countdown' || race.state === 'racing';
export function callout(race, text, seconds = 1.1) {
  race.message = text;
  race.messageTime = seconds;
}
const keys = new Set(),
  blocked = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'PageUp',
    'PageDown',
    'Home',
    'Insert'
  ]);
const held = (...codes) => codes.some((code) => keys.has(code));

export { game, keys, inGame, blocked, held };
