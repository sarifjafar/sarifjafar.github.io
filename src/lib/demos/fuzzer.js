// A small coverage-guided fuzzer. A target is a parser that reports each
// (state, input class) pair it reaches and returns 'crash' when its bug fires.
import { random, shade, ALERT } from './shared.js';

export function createFuzzer(target, seed) {
  const { int, pick } = random(seed);
  const f = {
    hits: new Uint32Array(target.rows.length * target.cols.length),
    covered: 0, runs: 0, corpus: [target.seedInput], input: target.seedInput, crash: null,
  };
  const mutate = (input) => {
    let s = [...input];
    for (let n = 1 + int(3); n--; ) {
      const i = int(s.length + 1);
      const op = int(5);
      if (op < 2) s.splice(i, 0, pick(target.alphabet));
      else if (op === 2) s.splice(i, 1, pick(target.alphabet));
      else if (op === 3) s.splice(i, 1);
      else { const o = pick(f.corpus); s = [...s.slice(0, i), ...o.slice(int(o.length + 1))]; }
    }
    return s.slice(0, 24);
  };
  let last = 0;
  return Object.assign(f, {
    step() {
      f.input = mutate(pick(f.corpus));
      f.runs++;
      let fresh = false;
      const result = target.parse(f.input, (cell) => {
        last = cell;
        if (!f.hits[cell]++) { f.covered++; fresh = true; }
      });
      if (result === 'crash') f.crash = last;
      else if (fresh) f.corpus.push(f.input);
    },
    level: (i) => (i === f.crash ? ALERT : shade(f.hits[i])),
    status: () => ({ label: f.crash === null ? 'input' : 'crash', text: target.show(f.input), alert: f.crash !== null }),
    stats: () => `${f.runs.toLocaleString('en')} runs, ${f.covered} of ${f.hits.length} squares reached`,
    end: () => (f.crash === null ? null : { button: 'Fuzz again' }),
  });
}
