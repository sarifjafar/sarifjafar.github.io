/** Seeded random numbers (mulberry32), so a run can be repeated. */
export function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const int = (n) => Math.floor(next() * n);
  return { next, int, pick: (list) => list[int(list.length)] };
}

/** Text that is safe inside a demo's markup. Fuzz inputs contain quotes and may contain angle brackets. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export const num = (n) => n.toLocaleString('en');

/** The "what just happened" line under every view. */
export const said = (text, crash) => `<p class="said${crash ? ' crash' : ''}">${text}</p>`;
