// Detecting a DNS amplification attack by pairing every response with its query.
// The attacker's spoofed queries never cross our network, so the victim
// receives large responses to questions nobody here asked.
import { random, shade, ALERT } from './shared.js';

export const HOSTS = Array.from({ length: 11 }, (_, i) => `10.0.0.${i + 2}`);
export const RESOLVERS = Array.from({ length: 12 }, (_, i) => `r${i + 1}`);
const FLAG_AFTER = 3; // unrequested responses; one or two can be late or duplicated

export function createDnsMonitor(seed) {
  const { next, int } = random(seed);
  const size = HOSTS.length * RESOLVERS.length;
  const paired = new Uint32Array(size), orphans = new Uint32Array(size);
  const pending = new Map();
  const victim = int(HOSTS.length), attackAt = 250 + int(200);
  let packets = 0, orphanBytes = 0, id = 0, line = '', flagged = 0;

  const receive = (cell, qid, bytes) => {
    const known = pending.delete(qid);
    if (known) paired[cell]++;
    else { orphanBytes += bytes; if (++orphans[cell] === FLAG_AFTER) flagged++; }
    line = `${HOSTS[Math.floor(cell / 12)]} < ${RESOLVERS[cell % 12]} ${bytes} B${known ? '' : ' no query'}`;
  };

  return {
    victim,
    step() {
      packets++;
      if (packets > attackAt && next() < 0.6) {
        receive(victim * 12 + int(12), `spoofed ${packets}`, 2800 + int(1200));
      } else if (pending.size > 6 || (pending.size && next() < 0.5)) {
        const [qid, cell] = pending.entries().next().value;
        receive(cell, qid, 80 + int(300));
        if (next() < 0.01) receive(cell, qid, 80 + int(300)); // an occasional duplicate
      } else {
        const cell = int(size);
        pending.set(++id, cell);
        line = `${HOSTS[Math.floor(cell / 12)]} > ${RESOLVERS[cell % 12]} query`;
      }
    },
    flaggedHosts: () => [...new Set([...orphans.keys()].filter((i) => orphans[i] >= FLAG_AFTER).map((i) => Math.floor(i / 12)))],
    level: (i) => (orphans[i] >= FLAG_AFTER ? ALERT : paired[i] ? Math.min(4, 1 + Math.floor(paired[i] / 2)) : shade(paired[i])),
    status: () => (flagged >= RESOLVERS.length
      ? { label: 'attack', text: `on ${HOSTS[victim]}`, alert: true }
      : { label: 'packet', text: line, alert: false }),
    stats: () => `${packets.toLocaleString('en')} packets, ${Math.round(orphanBytes / 1000)} kB nobody asked for`,
    end: () => (flagged >= RESOLVERS.length ? { button: 'Run again' } : null),
  };
}
