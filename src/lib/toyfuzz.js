// A small coverage-guided fuzzer and the deliberately buggy JSON parser it attacks.
// Runs at build time (first frame) and in the browser (everything after).
export const STATES = ['value', 'object', 'key', 'key \\', 'key \\u', 'colon', 'string', 'string \\', 'number', 'word', 'after'];
export const CLASSES = ['{', '}', '[', ']', ':', ',', '"', '\\', '0-9', 'a-z', 'other', 'end'];
const [VALUE, OBJECT, KEY, KEY_ESC, KEY_U, COLON, STRING, STR_ESC, NUMBER, WORD, AFTER] = STATES.keys();
const END = 11;

const classOf = (c) => {
  if (c === undefined) return END;
  const i = '{}[]:,"\\'.indexOf(c);
  if (i >= 0) return i;
  if (c >= '0' && c <= '9') return 8;
  return /[a-z]/i.test(c) ? 9 : 10;
};

/** Parse `s`, reporting each (state, character class) pair it exercises. */
export function parse(s, hit) {
  let state = VALUE, hex = 0;
  const stack = [];
  for (let i = 0; i <= s.length; i++) {
    const c = s[i], k = classOf(c);
    hit(state * CLASSES.length + k);
    if (k === END) {
      // The planted bug: a \u escape in a key reads four hex digits without a length check.
      if (state === KEY_U) return 'crash';
      return state === AFTER && !stack.length ? 'ok' : 'reject';
    }
    switch (state) {
      case VALUE:
        if (c === '{') { stack.push('{'); state = OBJECT; }
        else if (c === '[') stack.push('[');
        else if (c === '"') state = STRING;
        else if (k === 8) state = NUMBER;
        else if (k === 9) state = WORD;
        else if (c === ']' && stack.at(-1) === '[') { stack.pop(); state = AFTER; }
        else if (c !== ' ') return 'reject';
        break;
      case OBJECT:
        if (c === '"') state = KEY;
        else if (c === '}') { stack.pop(); state = AFTER; }
        else if (c !== ' ') return 'reject';
        break;
      case KEY:
        if (c === '"') state = COLON;
        else if (c === '\\') state = KEY_ESC;
        break;
      case KEY_ESC:
        if (c === 'u') { state = KEY_U; hex = 0; } else state = KEY;
        break;
      case KEY_U:
        if (!/[0-9a-f]/i.test(c)) return 'reject';
        if (++hex === 4) state = KEY;
        break;
      case COLON:
        if (c === ':') state = VALUE; else if (c !== ' ') return 'reject';
        break;
      case STRING:
        if (c === '"') state = AFTER; else if (c === '\\') state = STR_ESC;
        break;
      case STR_ESC: state = STRING; break;
      case NUMBER:
      case WORD:
        if (k === (state === NUMBER ? 8 : 9)) break;
        state = AFTER;
      // falls through
      case AFTER:
        if (c === ',' && stack.length) state = stack.at(-1) === '{' ? OBJECT : VALUE;
        else if (c === '}' && stack.at(-1) === '{') stack.pop();
        else if (c === ']' && stack.at(-1) === '[') stack.pop();
        else if (c !== ' ') return 'reject';
    }
  }
}

const ALPHABET = '{}[]:,"\\0123456789abcdefnrtu -.';

export function createFuzzer(seed) {
  let a = seed >>> 0;
  const rnd = (n) => { // mulberry32
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
  const f = { hits: new Uint32Array(STATES.length * CLASSES.length), covered: 0, execs: 0, corpus: ['1'], input: '1', crash: null };
  const char = () => ALPHABET[rnd(ALPHABET.length)];
  const mutate = (s) => {
    for (let n = 1 + rnd(3); n--;) {
      const i = rnd(s.length + 1);
      const op = rnd(5);
      if (op < 2) s = s.slice(0, i) + char() + s.slice(i);
      else if (op === 2) s = s.slice(0, i) + char() + s.slice(i + 1);
      else if (op === 3) s = s.slice(0, i) + s.slice(i + 1);
      else { const o = f.corpus[rnd(f.corpus.length)]; s = s.slice(0, i) + o.slice(rnd(o.length + 1)); }
    }
    return s.slice(0, 24);
  };
  f.step = () => {
    if (f.crash !== null) return;
    f.input = mutate(f.corpus[rnd(f.corpus.length)]);
    f.execs++;
    let fresh = false;
    const result = parse(f.input, (e) => { if (!f.hits[e]++) { f.covered++; fresh = true; } });
    if (result === 'crash') f.crash = f.input;
    else if (fresh) f.corpus.push(f.input);
  };
  return f;
}
