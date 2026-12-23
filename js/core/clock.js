// Time is in game seconds since 24/01/2027 00:00.
export const RATE = 2.5;
export const START = 23 * 3600;
export const BEATS = [24, 24 + 10 / 60, 24 + 20 / 60, 25].map((h) => Math.round(h * 3600));
const END = BEATS[BEATS.length - 1];

export function formatTime(t) {
  const day = t >= 86400 ? '25/01' : '24/01';
  const two = (n) => String(n).padStart(2, '0');
  return `${two(Math.floor(t / 3600) % 24)}:${two(Math.floor(t / 60) % 60)}  ${day}`;
}

export function createClock(bus) {
  let time = START;
  function advance(to) {
    const from = time;
    time = Math.min(to, END);
    for (const beat of BEATS) if (from < beat && time >= beat) bus.emit('time:reached', beat);
    if (Math.floor(from / 60) !== Math.floor(time / 60)) bus.emit('time:tick', time);
  }
  return {
    get time() { return time; },
    update(realSeconds) { advance(time + realSeconds * RATE); },
    skip() {
      const next = BEATS.find((b) => b > time);
      if (next) { advance(next); bus.emit('time:skip', time); }
      return Boolean(next);
    }
  };
}
