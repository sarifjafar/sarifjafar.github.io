---
title: "How a coverage-guided fuzzer finds a bug in a JSON parser"
description: "A walk through a toy fuzzer you can run in the page: how coverage feedback turns random mutations into inputs that reach planted memory bugs."
date: 2026-12-22
tags: [fuzzing, javascript]
draft: true
---

This page runs a small fuzzer in your browser. It attacks a JSON parser with one bug planted in it, and it usually finds that bug after a few thousand runs. This article explains how, then points the same fuzzer at a binary format.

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

## The same fuzzer on a binary format

Nothing in that loop knows about JSON. Swap the parser and the set of bytes to mutate with, and it works on something like a firmware update image:

[Run the firmware fuzzer](/?demo=firmware)

This made-up format starts with the bytes `55 50` ("UP"), then a version, a record count and a list of records. The last record is a signature with its own length byte, and that is where the bug is:

```c
int8_t len = read_byte(p);
if (len > SIG_MAX)      /* bug: 0x80 and up are negative, so they pass */
  return ERR_TOO_LONG;
memcpy(sig, p, len);    /* and become a huge size here */
```

The check looks right, and it does reject lengths that are a little too long. It fails only when the length byte is `0x80` or more, in an image whose header is valid enough to get that far. Coverage gets the fuzzer through the header one byte at a time.

## What real fuzzers add

This toy records which parser state met which type of input. Tools such as AFL++ and libFuzzer instrument compiled code instead, and add much more: hit counts, smarter scheduling, comparison tracing, and sanitizers that turn silent memory errors into crashes.
