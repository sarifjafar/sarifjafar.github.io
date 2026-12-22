// A deliberately buggy JSON parser for the toy fuzzer.
import { esc } from './shared.js';

const STATES = ['value', 'object', 'key', 'key \\', 'key \\u', 'colon', 'string', 'string \\', 'number', 'word', 'after'];
const CLASSES = ['{', '}', '[', ']', ':', ',', '"', '\\', '0-9', 'a-z', 'other', 'end'];
const [VALUE, OBJECT, KEY, KEY_ESC, KEY_U, COLON, STRING, STR_ESC, NUMBER, WORD, AFTER] = STATES.keys();
const END = 11;

const classOf = (c) => {
  if (c === undefined) return END;
  const i = '{}[]:,"\\'.indexOf(c);
  if (i >= 0) return i;
  if (c >= '0' && c <= '9') return 8;
  return /[a-z]/i.test(c) ? 9 : 10;
};

/** Parse a list of characters, reporting each (state, character class) pair it exercises. */
function parse(s, hit) {
  let state = VALUE, hex = 0;
  const stack = [];
  for (let i = 0; i <= s.length; i++) {
    const c = s[i], k = classOf(c);
    hit(state * CLASSES.length + k, state);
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

const visible = (c) => (c === ' ' ? '␣' : c);

export const jsonTarget = {
  parse, seedInput: ['1'],
  alphabet: [...'{}[]:,"\\0123456789abcdefnrtu -.'],
  tile: (c) => esc(visible(c)),
  show: (input) => esc((input.length > 16 ? '…' : '') + input.slice(-16).map(visible).join('')),
  // Parser states on the way to the bug, in order.
  steps: [
    [OBJECT, 'Opens an object <b>{</b>'],
    [KEY, 'Starts a key <b>"</b>'],
    [KEY_ESC, 'Starts an escape in the key <b>\\</b>'],
    [KEY_U, 'Makes it a unicode escape <b>\\u</b>'],
    ['crash', 'Crash: the input ends inside the escape and the parser reads past the end'],
  ],
  crashed: 'Crash. The text ended inside a \\u escape, before its four characters had arrived.',
};
