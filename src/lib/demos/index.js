// Each demo is shown inside one article. To add another, give it a title, an intro,
// a rate (steps per second), a `part` (advances to a part-finished state, shown without
// JavaScript and with reduced motion) and a create(seed, mode) that returns step, html,
// stats and end. step may return milliseconds to hold before the next one; an optional
// advance is what the Step button does instead of a single step. html returns the view's
// markup from the current state, so escape any text in it.
// `article` is the file name of that article. A paragraph in it that is only a link to
// /writing/<article>/#demo becomes the demo.
import { createFuzzer } from './fuzzer.js';
import { jsonTarget } from './json-target.js';
import { firmwareTarget } from './firmware-target.js';
import { createTimingAttack, LENGTH } from './timing.js';
import { createDnsMonitor } from './dns.js';
import { createInjection } from './injection.js';

export const demos = [
  {
    id: 'json', article: 'toy-coverage-guided-fuzzer', title: 'Fuzzing a JSON parser', rate: 500, part: 3,
    create: (seed) => createFuzzer(jsonTarget, seed),
    intro: 'A fuzzer feeds mangled text to a parser, looking for an input that crashes it.',
  },
  {
    id: 'firmware', article: 'fuzzing-firmware-update-parser', title: 'Fuzzing a firmware update', rate: 500, part: 3,
    create: (seed) => createFuzzer(firmwareTarget, seed),
    intro: 'A fuzzer feeds mangled bytes to an update parser, looking for a file that crashes it.',
  },
  {
    id: 'timing', article: 'timing-attack-early-exit-comparison', title: 'Stealing a code by timing it', rate: 160, part: 2,
    create: createTimingAttack,
    intro: `An attacker guesses a ${LENGTH}-key door code by timing how long the lock takes to say no.`,
  },
  {
    id: 'dns', article: 'detecting-dns-amplification', title: 'Spotting DNS amplification', rate: 7, part: 65,
    create: createDnsMonitor,
    intro: 'A network monitor looks for a computer being flooded with DNS answers it never asked for.',
  },
  {
    id: 'injection', article: 'prompt-injection-ai-agent-guardrail', title: 'Prompt injection in an AI agent', rate: 30, part: 3,
    create: createInjection,
    intro: 'Strangers hide orders in the text that an obedient AI agent reads.',
  },
];
