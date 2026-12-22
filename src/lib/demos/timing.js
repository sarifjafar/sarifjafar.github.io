// A timing attack on a door code. The check compares key by key and stops at the
// first wrong one, so a guess with more correct keys takes slightly longer.
import { random, ALERT } from './shared.js';

export const KEYS = [...'0123456789*#'];
export const LENGTH = 11;
const SAMPLES = 40, MAX_SAMPLES = 120;

export function createTimingAttack(seed, constantTime = false) {
  const { next, int } = random(seed);
  const code = Array.from({ length: LENGTH }, () => int(KEYS.length));
  const noise = () => (next() + next() + next() + next() - 2) * 1.7; // roughly normal, sd about 1
  // Simulated response time, in units of one key comparison.
  const check = (guess) => {
    let matched = 0;
    while (matched < LENGTH && guess[matched] === code[matched]) matched++;
    return { open: matched === LENGTH, time: 20 + (constantTime ? LENGTH : matched) + noise() };
  };

  const found = [];
  const shades = new Uint8Array(LENGTH * KEYS.length);
  let sums = new Float64Array(KEYS.length), n = 0, guesses = 0, key = 0, guess = [], result = null;

  return {
    code,
    step() {
      const row = found.length;
      guess = Array.from({ length: LENGTH }, (_, i) => (i < row ? found[i] : i === row ? key : 0));
      const { open, time } = check(guess);
      guesses++;
      if (open) { found.splice(0, LENGTH, ...guess); result = 'open'; return; }
      sums[key] += time;
      if (++key < KEYS.length) return;
      key = 0;
      n++;
      const order = [...KEYS.keys()].sort((a, b) => sums[b] - sums[a]);
      order.forEach((k, rank) => { shades[row * KEYS.length + k] = rank === 0 ? 3 : rank < 4 ? 2 : 1; });
      const lead = (sums[order[0]] - sums[order[1]]) / n;
      if (n >= SAMPLES && lead > 0.5 && row < LENGTH - 1) {
        shades[row * KEYS.length + order[0]] = 4;
        found.push(order[0]);
        sums = new Float64Array(KEYS.length);
        n = 0;
      } else if (n >= MAX_SAMPLES) result = 'stuck';
    },
    level: (i) => {
      const row = Math.floor(i / KEYS.length);
      return result === 'open' && found[row] === i % KEYS.length ? ALERT : shades[i];
    },
    status: () => ({
      label: result === 'open' ? 'code found' : result ? 'no signal' : 'guess',
      text: (result === 'open' ? found : guess).map((k) => KEYS[k]).join(''),
      alert: result === 'open',
    }),
    stats: () => `${guesses.toLocaleString('en')} guesses, ${found.length} of ${LENGTH} keys recovered`,
    end: () => result && (constantTime
      ? { button: 'Undo the fix', mode: false }
      : { button: 'Fix the check', mode: true }),
  };
}
