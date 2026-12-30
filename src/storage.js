import { SAVE } from './config.js';
import { note } from './ui/dom.js';
import { game } from './state.js';

const { wallet } = game;
let persistent = true;
const displayKey = `${SAVE}-native`;
export let nativeResolution = false;
try {
  nativeResolution = localStorage.getItem(displayKey) === '1';
  const data = JSON.parse(localStorage.getItem(SAVE));
  if (data)
    for (const k of Object.keys(wallet)) {
      if (!Number.isSafeInteger(data[k]) || data[k] < 0 || (k !== 'money' && data[k] > 5))
        throw Error('Invalid save');
      wallet[k] = data[k];
    }
} catch {
  persistent = false;
}

export function toggleResolution() {
  nativeResolution = !nativeResolution;
  try {
    localStorage.setItem(displayKey, nativeResolution ? '1' : '0');
    return true;
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    return false;
  }
}

function save() {
  try {
    localStorage.setItem(SAVE, JSON.stringify(wallet));
    persistent = true;
  } catch {
    persistent = false;
    note('Storage unavailable - progress is for this session only');
  }
}

export { wallet, save, persistent };
