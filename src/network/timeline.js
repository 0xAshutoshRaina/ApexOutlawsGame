import { clamp } from '../config.js';
import { TICK_RATE, FRAME_TICKS } from './protocol.js';

// Render one packet behind the fastest recent arrival. A late packet may stall playback,
// but it can't rewind the race or extrapolate through a car. Background tabs keep a short tail.
export class Timeline {
  frames = [];
  offset = Infinity;
  tick = -Infinity;

  push(frame, now) {
    if (this.frames.length && frame.tick <= this.frames.at(-1).tick) return false;
    const observed = (now * TICK_RATE) / 1000 - frame.tick;
    this.offset = Math.min(observed, this.offset + 0.08);
    this.frames.push(frame);
    if (this.frames.length > 8) this.frames.shift();
    return true;
  }

  sample(now) {
    const frames = this.frames;
    if (!frames.length) return null;
    const time = (now * TICK_RATE) / 1000 - this.offset - FRAME_TICKS;
    this.tick = clamp(Math.max(time, this.tick), frames[0].tick, frames.at(-1).tick);
    while (frames.length > 1 && frames[1].tick <= this.tick) frames.shift();
    const [a, b = a] = frames;
    const t = b === a ? 0 : (this.tick - a.tick) / (b.tick - a.tick);
    return { a, b, t, tick: this.tick };
  }
}
