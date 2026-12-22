// The home page picks one of these at random. To add another, give it 11 rows,
// 12 columns and a create(seed, mode) that returns step, level, status, stats and end.
import { createFuzzer } from './fuzzer.js';
import { jsonTarget } from './json-target.js';
import { firmwareTarget } from './firmware-target.js';
import { createTimingAttack, KEYS, LENGTH } from './timing.js';
import { createDnsMonitor, HOSTS, RESOLVERS } from './dns.js';
import { createInjection, SOURCES, TOOLS } from './injection.js';

export const demos = [
  {
    id: 'json', title: 'Fuzzing a JSON parser', rows: jsonTarget.rows, cols: jsonTarget.cols, rate: 500,
    create: (seed) => createFuzzer(jsonTarget, seed),
    caption: 'A toy fuzzer hunting for a bug planted in a small parser. Rows are parser states, columns are the next character; squares fill in as inputs reach them.',
  },
  {
    id: 'firmware', title: 'Fuzzing a firmware update', rows: firmwareTarget.rows, cols: firmwareTarget.cols, rate: 500,
    create: (seed) => createFuzzer(firmwareTarget, seed),
    caption: 'The same fuzzer against a toy update image parser that reads a signature length as a signed byte. Rows are parser states, columns are the next byte in hex.',
  },
  {
    id: 'timing', title: 'Stealing a code by timing it', rows: Array.from({ length: LENGTH }, (_, i) => `key ${i + 1}`), cols: KEYS, rate: 600,
    create: createTimingAttack,
    caption: 'This simulated lock stops checking at the first wrong key, so better guesses take slightly longer. Averaging many noisy timings gives the code away.',
  },
  {
    id: 'dns', title: 'Spotting DNS amplification', rows: HOSTS, cols: RESOLVERS, rate: 70,
    create: createDnsMonitor,
    caption: 'Simulated traffic between hosts (rows) and DNS resolvers (columns). Every response is paired with its query; responses nobody asked for reveal the target.',
  },
  {
    id: 'injection', title: 'Prompt injection in an AI agent', rows: SOURCES, cols: TOOLS, rate: 30,
    create: createInjection,
    caption: 'A scripted agent obeys any text it reads. Rows are where an instruction came from, columns are the tool it triggers. Red means untrusted text used a risky tool.',
  },
];
