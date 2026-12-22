---
title: "How a timing attack recovers a secret one key at a time"
description: "A comparison that stops at the first wrong key leaks how much of a guess was right. A live demo of the attack, and the constant-time fix that stops it."
date: 2026-12-22
tags: [timing-attacks, application-security]
draft: false
---

A lock with a 6-key code and 12 possible keys has about 3 million combinations. The simulated attacker below usually opens it in around 2,400 guesses, because the lock takes slightly longer to reject a better guess.

[Run the timing attack](/writing/timing-attack-early-exit-comparison/#demo)

## The leak

The lock compares the guess with the code in the obvious way:

```python
def check(guess, code):
    for g, c in zip(guess, code):
        if g != c:
            return False
    return True
```

This is correct, and fast. It also stops at the first wrong key. A guess with no correct keys at the start needs one comparison, and a guess with five needs six. The answer is "no" both times, but the second "no" arrives a little later.

## The attack

That difference lets the attacker solve one position at a time:

1. Try all 12 keys in the first position, with anything in the rest.
2. The key that takes longest to be rejected is the right one.
3. Fix that key and repeat for the second position.

In the demo, the six boxes are the code, and the bars show the average time for each of the 12 keys in the current position. As the measurements add up, one bar pulls ahead.

This changes the size of the problem. Guessing the whole code means multiplying the options, 12 × 12 × 12 and so on for 6 positions. Guessing one position at a time means adding them.

## Dealing with noise

One measurement is not enough. In the demo, the random variation in each response is about as large as the time taken by one comparison, so a single slow answer means nothing.

Averaging fixes that. The noise in an average shrinks with the square root of the number of samples, so 40 measurements per key cut it by a factor of about six. The attacker measures every key at least 40 times and moves on only when one is clearly ahead. That accounts for nearly all of the guesses: 12 keys, 40 samples and 5 positions make 2,400. The last position needs no timing, because the lock simply opens.

## The fix

Press "Fix the check" when the demo finishes, and the same attack finds nothing. The fixed version always looks at every key, so the time no longer depends on how many were right:

```python
import hmac

def check(guess, code):
    return hmac.compare_digest(guess, code)
```

Python's documentation describes [`compare_digest`](https://docs.python.org/3/library/hmac.html#hmac.compare_digest) as designed to prevent timing analysis. It notes that inputs of different lengths could in theory still reveal their length, though not their contents. Most languages have an equivalent, and it is better to use it than to write your own, since a compiler may optimise a hand-written loop back into an early exit.

## How this differs from real systems

The demo is generous to the attacker. On real hardware one comparison takes nanoseconds, while network delays vary by far more, so an attack needs many more samples and may not be practical at all from a distance. It gets easier from the same machine or data centre, or when each step of the comparison is slow.

Other defences help as well. The attack needs thousands of attempts, so a limit on failed attempts stops it early. Passwords should be stored as salted hashes, which means the secret is never compared directly.

The rule I'd keep is simple: when comparing a token, a signature or any other secret, use the constant-time function. It costs nothing and removes the question.
