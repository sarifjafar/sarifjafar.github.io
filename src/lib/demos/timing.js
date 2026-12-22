// A timing attack on a door code. The check compares key by key and stops at the
// first wrong one, so a guess with more correct keys takes slightly longer.
import { random, num, said } from './shared.js';

export const KEYS = [...'0123456789*#'];
export const LENGTH = 6;
const SAMPLES = 40, MAX_SAMPLES = 120;
const CLEAR = 0.5; // how far ahead, in key comparisons, the slowest key has to be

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

  const found = [], sums = new Float64Array(KEYS.length);
  // `position` is the one the sums belong to; `solved` holds its chart on screen until the next guess.
  let n = 0, key = 0, position = 0, solved = false;

  // Average time per key so far, and the keys from slowest to fastest.
  const averages = () => {
    const mean = [...sums].map((s, k) => (n || k < key ? s / (n + (k < key ? 1 : 0)) : null));
    const order = [...KEYS.keys()].filter((k) => mean[k] !== null).sort((a, b) => mean[b] - mean[a]);
    return { mean, order, clear: order.length === KEYS.length && mean[order[0]] - mean[order[1]] > CLEAR };
  };
  const chart = () => {
    const { mean, order, clear } = averages();
    const middle = mean[order[order.length >> 1]];
    return KEYS.map((name, k) => {
      // Zoomed: the typical key fills about a third, and one comparison is half the track.
      const extra = mean[k] === null ? null : mean[k] - middle;
      const width = extra === null ? 0 : Math.max(2, Math.min(100, 35 + 50 * extra));
      const slowest = k === order[0];
      return `<li${slowest && clear ? ' class="out"' : ''}><b>${name}</b><span><i style="width:${width.toFixed(1)}%"></i></span><em>${slowest ? `${extra < 0 ? '' : '+'}${extra.toFixed(2)} slowest` : ''}</em></li>`;
    }).join('');
  };
  const slots = () => Array.from({ length: LENGTH }, (_, i) => {
    const known = i < found.length;
    const now = !sim.result && i === found.length;
    const word = sim.result === 'open' ? 'open' : known ? 'found' : now ? 'now' : '';
    return `<b class="${sim.result === 'open' ? 'crash' : known ? 'done' : now ? 'now' : ''}">${known ? KEYS[found[i]] : '?'}<small>${word}</small></b>`;
  }).join('');
  const line = () => {
    if (sim.result === 'open') return 'The lock opened. Timing gave the code away one key at a time.';
    if (sim.result) return constantTime
      ? 'Fixed check: every key takes the same time, so none stands out. The attack fails.'
      : 'No key stands out. The attack gives up.';
    if (!sim.guesses) return 'Nothing tried yet.';
    if (solved) return `Key ${KEYS[found.at(-1)]} was clearly the slowest, so it is correct.`;
    if (found.length === LENGTH - 1) return 'Last key: no timing needed. Try each until the lock opens.';
    return `${constantTime ? 'Fixed check. ' : ''}Timing every key for position ${found.length + 1}: ${n} tries each so far.`;
  };

  const sim = {
    code, found, guesses: 0, result: null,
    step() {
      const at = found.length;
      const timing = at < LENGTH - 1;
      if (solved && timing) { sums.fill(0); n = 0; position = at; }
      solved = false;
      const guess = Array.from({ length: LENGTH }, (_, i) => (i < at ? found[i] : i === at ? key : 0));
      const { open, time } = check(guess);
      sim.guesses++;
      if (open) { found.splice(0, LENGTH, ...guess); sim.result = 'open'; return; }
      if (timing) sums[key] += time;
      if (++key < KEYS.length) return;
      key = 0;
      if (!timing) { sim.result = 'stuck'; return; }
      n++;
      const { order, clear } = averages();
      if (n >= SAMPLES && clear) {
        found.push(order[0]);
        solved = true;
        return 1000;
      }
      if (n >= MAX_SAMPLES) sim.result = 'stuck';
    },
    // Run on to the next key.
    advance() {
      const before = found.length;
      do sim.step(); while (!sim.result && found.length === before);
    },
    html: () => `<div class="slots">${slots()}</div><p class="label">Position ${position + 1}: average answer time for each key, zoomed in (+1.00 is one extra key check)</p><ul class="keys">${chart()}</ul>${said(line(), sim.result === 'open')}`,
    stats: () => `${num(sim.guesses)} guesses, ${found.length} of ${LENGTH} keys found`,
    end: () => sim.result && (constantTime
      ? { button: 'Undo the fix', mode: false }
      : { button: 'Fix the check', mode: true }),
  };
  return sim;
}
