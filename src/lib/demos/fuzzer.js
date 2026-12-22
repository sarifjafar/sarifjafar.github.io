// A small coverage-guided fuzzer. A target is a parser that reports each
// (state, input class) pair it reaches and returns 'crash' when its bug fires.
import { random, num, said } from './shared.js';

const TILES = 16; // most characters or bytes drawn at once

export function createFuzzer(target, seed) {
  const { int, pick } = random(seed);
  const seen = new Set(), corpus = [target.seedInput];
  const reached = target.steps.map(() => null); // the run and input that first got to each step
  const count = () => reached.filter(Boolean).length;
  let input = target.seedInput, at = -1, result = '', fresh = false, found = -1;
  const mutate = (input) => {
    let s = [...input];
    for (let n = 1 + int(3); n--; ) {
      const i = int(s.length + 1);
      const op = int(5);
      if (op < 2) s.splice(i, 0, pick(target.alphabet));
      else if (op === 2) s.splice(i, 1, pick(target.alphabet));
      else if (op === 3) s.splice(i, 1);
      else { const o = pick(corpus); s = [...s.slice(0, i), ...o.slice(int(o.length + 1))]; }
    }
    return s.slice(0, 24);
  };

  const tiles = () => {
    const all = [...input.map(target.tile), '<small>end</small>'];
    const from = Math.max(0, at - TILES + 2);
    const word = result === 'crash' ? 'crash' : result === 'ok' ? 'accepted' : at === input.length ? 'ran out' : 'stopped';
    const drawn = all.slice(from, from + TILES).map((t, n) => {
      const i = n + from;
      if (i === at) return `<i class="at${result === 'crash' ? ' crash' : ''}">${t}<small>${word}</small></i>`;
      return `<i${at >= 0 && i > at ? ' class="unread"' : ''}>${t}</i>`;
    });
    return `${from ? '<i>…</i>' : ''}${drawn.join('')}${from + TILES < all.length ? '<i>…</i>' : ''}`;
  };
  const line = () => {
    if (!sim.runs) return 'Nothing tried yet.';
    if (sim.crash) return target.crashed;
    if (found >= 0) return `Step ${found + 1} of ${target.steps.length} reached. This input is kept and built on.`;
    return fresh ? 'Something new in the parser, so this input is kept.' : 'Nothing new, so this input is thrown away.';
  };

  const sim = {
    reached, runs: 0, crash: false,
    step() {
      input = mutate(pick(corpus));
      sim.runs++;
      at = -1;
      fresh = false;
      found = -1;
      result = target.parse(input, (cell, state) => {
        at++;
        if (!seen.has(cell)) { seen.add(cell); fresh = true; }
        const n = target.steps.findIndex(([s]) => s === state);
        if (n >= 0 && !reached[n]) { reached[n] = { run: sim.runs, input: input.slice(0, at) }; found = n; }
      });
      if (result === 'crash') { sim.crash = true; reached[reached.length - 1] = { run: sim.runs, input }; }
      else if (fresh) corpus.push(input);
      // Slow enough at first to see single inputs, and a pause on each new step.
      return found >= 0 ? 1200 : sim.runs <= 8 ? 350 : 0;
    },
    // Run on to the next step towards the bug.
    advance() {
      const before = count();
      do sim.step(); while (!sim.crash && count() === before);
    },
    html: () => `<p class="label">Trying</p><div class="tiles">${tiles()}</div><p class="label">Steps to the bug</p><ol class="steps">${target.steps.map(([, label], n) => {
      const r = reached[n];
      const crash = r && sim.crash && n === reached.length - 1;
      return `<li class="${crash ? 'crash' : r ? 'done' : ''}">${label}<span>${r ? `run ${num(r.run)}: <b>${target.show(r.input)}</b>` : 'not reached yet'}</span></li>`;
    }).join('')}</ol>${said(line(), sim.crash)}`,
    stats: () => `${num(sim.runs)} runs, ${corpus.length} inputs kept`,
    end: () => (sim.crash ? { button: 'Fuzz again' } : null),
  };
  return sim;
}
