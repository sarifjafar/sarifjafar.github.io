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

/** Shade 0 to 4 for a hit count, on a log scale. */
export const shade = (n) => (n ? Math.min(4, 1 + Math.floor(Math.log10(n))) : 0);

// Special cell levels, next to shades 0 to 4.
export const ALERT = 5;
export const BLOCKED = 6;
