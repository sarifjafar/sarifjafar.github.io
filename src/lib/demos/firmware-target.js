// A deliberately buggy firmware update parser for the toy fuzzer.
// Format: "UP", version, record count, then records of type, length, data. A signature record ends the image.
const STATES = ['magic 1', 'magic 2', 'version', 'count', 'type', 'length', 'data', 'sig len', 'sig', 'crc', 'done'];
const CLASSES = ['00', '01', '02', '<10', '<40', 'U', 'P', '<80', '80', '<ff', 'ff', 'end'];
const [MAGIC1, MAGIC2, VERSION, COUNT, TYPE, LENGTH, DATA, SIG_LEN, SIG, CRC, DONE] = STATES.keys();
const END = 11;

const classOf = (b) => {
  if (b === undefined) return END;
  if (b < 3) return b;
  if (b < 0x10) return 3;
  if (b < 0x40) return 4;
  if (b === 0x55) return 5;
  if (b === 0x50) return 6;
  if (b < 0x80) return 7;
  if (b === 0x80) return 8;
  return b < 0xff ? 9 : 10;
};

function parse(bytes, hit) {
  let state = MAGIC1, left = 0, records = 0;
  for (let i = 0; i <= bytes.length; i++) {
    const b = bytes[i];
    hit(state * CLASSES.length + classOf(b), state);
    if (b === undefined) return state === DONE ? 'ok' : 'reject';
    switch (state) {
      case MAGIC1: if (b !== 0x55) return 'reject'; state = MAGIC2; break;
      case MAGIC2: if (b !== 0x50) return 'reject'; state = VERSION; break;
      case VERSION: if (b < 1 || b > 2) return 'reject'; state = COUNT; break;
      case COUNT: if (b < 1 || b > 0x0f) return 'reject'; records = b; state = TYPE; break;
      case TYPE:
        if (b === 1 && records-- > 0) state = LENGTH;
        else if (b === 2) state = SIG_LEN;
        else return 'reject';
        break;
      case LENGTH: left = b; state = b ? DATA : TYPE; break;
      case DATA: if (--left === 0) state = TYPE; break;
      case SIG_LEN: {
        // The planted bug: the length is read as a signed byte, so 0x80 and up
        // are negative, pass the "not too long" check, and copy out of bounds.
        const length = (b << 24) >> 24;
        if (length > 8) return 'reject';
        if (length < 0) return 'crash';
        left = length; state = length ? SIG : CRC;
        break;
      }
      case SIG: if (--left === 0) state = CRC; break;
      case CRC: state = DONE; break;
      case DONE: return 'reject'; // trailing bytes
    }
  }
}

const hex = (b) => b.toString(16).padStart(2, '0');

export const firmwareTarget = {
  parse, seedInput: [0],
  alphabet: [0, 1, 2, 3, 4, 8, 0x0f, 0x10, 0x20, 0x3f, 0x41, 0x50, 0x55, 0x60, 0x7f, 0x80, 0x90, 0xc0, 0xfe, 0xff],
  tile: hex,
  show: (input) => (input.length > 7 ? '… ' : '') + input.slice(-7).map(hex).join(' '),
  // Parser states on the way to the bug, in order.
  steps: [
    [MAGIC2, 'First magic byte: <b>55</b>'],
    [VERSION, 'Second magic byte: <b>50</b>'],
    [COUNT, 'Version accepted'],
    [TYPE, 'Record count accepted'],
    [SIG_LEN, 'Signature record reached'],
    ['crash', 'Crash: a length of <b>0x80</b> or more is read as negative'],
  ],
  crashed: 'Crash. The signature length was read as a negative number and passed the size check.',
};
