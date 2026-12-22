---
title: "How a coverage-guided fuzzer finds a bug in a JSON parser"
description: "A walk through a toy fuzzer you can run in the page: how coverage feedback turns random mutations into an input that reaches a planted out-of-bounds read."
date: 2026-12-22
tags: [fuzzing, javascript]
draft: false
---

This page runs a small fuzzer in your browser. It attacks a JSON parser with one bug planted in it, and it usually finds that bug after a few thousand runs. This article explains how.

[Run the JSON fuzzer](/?demo=json)

## The target

The parser is a state machine. It reads one character at a time, and what it does next depends on its current state. Each row in the grid is a state and each column is a type of character, so a filled square means some input reached that combination.

The planted bug is in how the parser handles `\u` escapes inside object keys: it assumes four hex digits follow, and never checks that the input is long enough.

In C, that mistake would look something like this:

```c
case 'u':
  /* bug: no check that p + 4 <= end */
  codepoint = parse_hex4(p);
  p += 4;
  break;
```

To trigger it, an input has to open an object, start a key, begin a `\u` escape and then stop. `{"\u` is enough.

## Why random input isn't enough

The shortest crashing input is four specific characters in a row. Drawing from an alphabet of 31 characters, a random four-character string matches about once in a million tries, and each extra required character makes that 31 times worse.

## What coverage changes

A coverage-guided fuzzer keeps any input that reaches something new, and builds later inputs from it. Simplified, the loop is:

```js
const input = mutate(pick(corpus));
let fresh = false;
const result = parse(input, (square) => {
  if (!hits[square]++) fresh = true;
});
if (result === 'crash') report(input);
else if (fresh) corpus.push(input);
```

Now the four characters no longer have to arrive together. `{` reaches a new state, so it is saved. A mutation of it adds `"`, which is also saved. Each step is a small guess made from the last success.

You can watch this in the grid. Rows near the start of the format fill in first, and a new row often opens up as soon as one input gets into it.

## What real fuzzers add

This toy records which parser state met which type of input. Tools such as AFL++ and libFuzzer instrument compiled code instead, and add much more: hit counts, smarter scheduling, comparison tracing, and sanitizers that turn silent memory errors into crashes.
