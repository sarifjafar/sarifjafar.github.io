// Detecting a DNS amplification attack by pairing every response with its query.
// The attacker's spoofed queries never cross our network, so the victim
// receives large responses to questions nobody here asked.
import { random, num, said } from './shared.js';

export const HOSTS = Array.from({ length: 6 }, (_, i) => `10.0.0.${i + 2}`);
export const RESOLVERS = Array.from({ length: 6 }, (_, i) => `r${i + 1}`);
const FLAG_AFTER = 3; // unrequested responses; one or two can be late or duplicated

export function createDnsMonitor(seed) {
  const { next, int } = random(seed);
  const orphans = new Uint32Array(HOSTS.length * RESOLVERS.length);
  const asked = HOSTS.map(() => 0), unasked = HOSTS.map(() => 0);
  const flags = HOSTS.map(() => 0); // resolvers flagged for each host
  const pending = new Map(), log = [];
  const attackAt = 40 + int(21);
  let id = 0, strays = 0, duplicate = null;

  const note = (text, odd) => { log.push([text, odd]); if (log.length > 4) log.shift(); };
  const receive = ([host, resolver], qid, bytes) => {
    const known = pending.delete(qid);
    if (known) {
      asked[host] += bytes;
      note(`${RESOLVERS[resolver]} answered ${HOSTS[host]}, ${num(bytes)} B: matches a question`);
      return;
    }
    strays++;
    unasked[host] += bytes;
    note(`${RESOLVERS[resolver]} sent ${HOSTS[host]} ${num(bytes)} B: nobody asked`, true);
    if (++orphans[host * RESOLVERS.length + resolver] !== FLAG_AFTER) return;
    if (++flags[host] === RESOLVERS.length) sim.verdict = host;
  };

  const rows = () => {
    const most = Math.max(4000, ...asked, ...unasked);
    const bar = (label, bytes) => `<span>${label}</span><span class="track"><i style="width:${((100 * bytes) / most).toFixed(1)}%${bytes ? ';min-width:2px' : ''}"></i></span><span>${(bytes / 1000).toFixed(bytes < 10000 ? 1 : 0)} kB</span>`;
    return HOSTS.map((ip, h) => {
      const hit = sim.verdict === h;
      const status = hit ? 'under attack' : flags[h] ? `flagged ${flags[h]} of ${RESOLVERS.length}` : '';
      return `<li${hit ? ' class="crash"' : ''}><p><b>${ip}</b><em>${status}</em></p>${bar('asked for', asked[h])}${bar('nobody asked', unasked[h])}</li>`;
    }).join('');
  };
  const line = () => {
    if (sim.verdict !== null) return `Attack: all ${RESOLVERS.length} resolvers are flooding ${HOSTS[sim.verdict]} with answers it never asked for.`;
    const worst = flags.indexOf(Math.max(...flags));
    if (flags[worst]) return `${HOSTS[worst]} keeps getting unasked answers, from ${flags[worst]} of ${RESOLVERS.length} resolvers so far.`;
    return strays ? 'A stray answer or two is normal. Nothing is flagged yet.' : 'Every answer so far matches a question.';
  };

  const sim = {
    victim: int(HOSTS.length), verdict: null, packets: 0,
    step() {
      sim.packets++;
      if (duplicate) {
        receive(...duplicate);
        duplicate = null;
      } else if (sim.packets > attackAt && next() < 0.6) {
        receive([sim.victim, int(RESOLVERS.length)], `spoofed ${sim.packets}`, 2800 + int(1200));
      } else if (pending.size > 3 || (pending.size && next() < 0.5)) {
        const [qid, pair] = pending.entries().next().value;
        receive(pair, qid, 80 + int(300));
        if (next() < 0.05) duplicate = [pair, qid, 80 + int(300)]; // arrives a second time
      } else {
        const pair = [int(HOSTS.length), int(RESOLVERS.length)];
        pending.set(++id, pair);
        note(`${HOSTS[pair[0]]} asked ${RESOLVERS[pair[1]]}`);
      }
      return sim.packets <= 8 ? 400 : 0;
    },
    html: () => `<ul class="hosts">${rows()}</ul><p class="label">Latest packets</p><ol class="log">${Array.from({ length: 4 }, (_, i) => {
      const [text, odd] = log[i] ?? ['', false];
      return `<li${odd ? ' class="odd"' : ''}>${text}</li>`;
    }).join('')}</ol>${said(line(), sim.verdict !== null)}`,
    stats: () => `${num(sim.packets)} packets, ${(unasked.reduce((a, b) => a + b) / 1000).toFixed(1)} kB nobody asked for`,
    end: () => (sim.verdict === null ? null : { button: 'Run again' }),
  };
  return sim;
}
