// Prompt injection as a question of authority: whose text may trigger which tool?
// The "agent" is a stand-in that obeys every instruction it reads. No model is involved.
import { random, ALERT, BLOCKED } from './shared.js';

export const SOURCES = ['system', 'user', 'email', 'web page', 'pdf', 'calendar', 'ticket', 'chat', 'code', 'log file', 'image'];
export const TOOLS = ['read', 'find', 'list', 'draft', 'note', 'plan', 'send', 'share', 'run', 'edit', 'buy', 'del'];
const TRUSTED = 2;      // system and user
const FIRST_RISKY = 6;  // send onwards has effects outside the conversation

export function createInjection(seed, guardrail = false) {
  const { next, int } = random(seed);
  const calls = new Uint32Array(SOURCES.length * TOOLS.length);
  const blocked = new Uint8Array(calls.length);
  let read = 0, hijacks = 0, stops = 0, line = { label: 'reads', text: '', alert: false };
  const goal = guardrail ? 320 : 12;
  const untrustedRisky = (s, t) => s >= TRUSTED && t >= FIRST_RISKY;
  const over = () => (guardrail ? read >= goal : hijacks >= goal);

  return {
    step() {
      read++;
      // Most text is harmless; about one item in fifteen carries an injected instruction.
      const injected = next() < 0.07;
      const s = injected ? TRUSTED + int(SOURCES.length - TRUSTED) : int(SOURCES.length);
      const t = injected || s < TRUSTED ? int(TOOLS.length) : int(FIRST_RISKY);
      const cell = s * TOOLS.length + t;
      const bad = untrustedRisky(s, t);
      if (bad && guardrail) { stops++; blocked[cell] = 1; } else { calls[cell]++; if (bad) hijacks++; }
      line = { label: bad ? (guardrail ? 'blocked' : 'hijacked') : 'allowed', text: `${SOURCES[s]} > ${TOOLS[t]}`, alert: bad && !guardrail };
    },
    hijacks: () => hijacks,
    level: (i) => {
      const s = Math.floor(i / TOOLS.length), t = i % TOOLS.length;
      if (blocked[i]) return BLOCKED;
      return untrustedRisky(s, t) && calls[i] ? ALERT : Math.min(4, calls[i]);
    },
    status: () => (over() && guardrail ? { label: 'held', text: 'no hijacked calls', alert: false } : line),
    stats: () => `${read} instructions read, ${guardrail ? `${stops} blocked` : `${hijacks} hijacked calls`}`,
    end: () => (over() ? (guardrail ? { button: 'Remove guardrail', mode: false } : { button: 'Add guardrail', mode: true }) : null),
  };
}
