---
title: "Fuzzing a firmware update parser: a signed length byte"
description: "A toy fuzzer finds a signature length bug in a firmware update image. Why the bounds check looks right, why it fails, and how to fix it."
date: 2026-12-22
tags: [fuzzing, firmware]
draft: false
---

Firmware update code reads a file it cannot trust yet. The signature that would prove where the image came from is inside the image, so some parsing has to happen before any verification. A memory bug in that parsing can be reached by anyone who can supply a file.

The demo below fuzzes a small update parser with one such bug planted in it. It usually crashes within a few thousand runs.

[Run the firmware fuzzer](/?demo=firmware)

## The format

I made this format up for the demo, but the shape is common: a magic number, a short header, then records that carry their own type and length.

| Field | Size | Valid values |
| --- | --- | --- |
| Magic | 2 bytes | `55 50`, which is "UP" in ASCII |
| Version | 1 byte | 1 or 2 |
| Record count | 1 byte | 1 to 15 |
| Data record | varies | type `01`, a length byte, then that many bytes |
| Signature record | varies | type `02`, a length byte of 8 or less, then that many bytes |
| Checksum | 1 byte | any value; the toy doesn't verify it |

In the grid, each row is the field the parser is reading and each column is a range of byte values. A label such as `<40` means everything below hex 40 that has no earlier column of its own.

## The bug

The parser does check the signature length. In C it would look like this:

```c
int8_t len = read_byte(p);
if (len > SIG_MAX)
  return ERR_TOO_LONG;
memcpy(sig, p, len);
```

A length of 9 is rejected, and so is 100. The problem is the type. `int8_t` is signed, so a byte of `0x80` is not 128 but -128. That is less than `SIG_MAX`, and the check passes.

`memcpy` takes its size as a `size_t`, which is unsigned. On a 64-bit machine, -128 becomes `0xffffffffffffff80`, and the copy runs far past the end of the buffer.

This is easy to miss in review, because the check is there and does what it says for every length a person is likely to try.

## Getting there

The crash needs a valid header first. The shortest crashing input is six bytes:

```text
55 50   magic
01      version
01      one record
02      signature record
80      length, read as -128
```

If any of the first five bytes is wrong, the parser gives up before it reaches the bug. Coverage feedback is what gets the fuzzer through. An input that starts with `55` reaches the second row, so it is kept and mutated. One that starts with `55 50` reaches the third. The header is solved one byte at a time instead of all at once.

You can see this in the demo as the rows fill from the top down.

## The fix

Read the length as unsigned, and check it against both the buffer and the bytes that are left:

```c
uint8_t len = read_byte(p);
if (len > SIG_MAX || len > (size_t)(end - p))
  return ERR_TOO_LONG;
memcpy(sig, p, len);
```

The second condition matters too. Without it, a valid length near the end of a short file still reads past the input.

Compilers can help find these. GCC and Clang both have `-Wsign-conversion`, which warns when a signed value is implicitly turned into an unsigned one, as happens in the `memcpy` call.

## Fuzzing real firmware

The toy parser runs in a browser, where a fuzzer can call it hundreds of times a second and see every state. Real firmware is harder. The code may expect specific hardware, and a crash on a device may look like a silent reboot.

One common approach is to pull the parser out and build it for a normal computer, with a small harness that passes it a buffer. Then AFL++ or libFuzzer can drive it, and AddressSanitizer reports the bad copy at the moment it happens.
