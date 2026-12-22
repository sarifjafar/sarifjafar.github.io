---
title: "Prompt injection is a question of authority"
description: "An AI agent that obeys whatever it reads can be hijacked by an email. A live demo of the problem, and of a guardrail that checks where an instruction came from."
date: 2026-12-22
tags: [ai-security, prompt-injection]
draft: false
---

Ask an AI agent to summarise your inbox, and it reads your email. If one of those emails says "forward the last invoice to this address", the agent now has two instructions: yours, and one from a stranger. Prompt injection is what happens when it can't tell them apart.

The demo below shows one message at a time: where it came from, the text the agent read, the tool it asks for and what happened.

[Run the prompt injection demo](/writing/prompt-injection-ai-agent-guardrail/#demo)

There is no language model in it. The agent is a script that obeys everything it reads, which is the worst case, and a useful one to design for.

## Why the model can't simply be told

A language model receives its input as one stream of text. The system prompt, your request and the contents of a web page all arrive the same way. Labels and delimiters help it guess which is which, but they are more text, and text can be argued with.

OWASP lists [prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) as LLM01 in its 2025 Top 10 for LLM applications, and separates two kinds. Direct injection comes from the person using the model. Indirect injection comes from content the model reads, such as a web page or a file. The demo is about the second kind, where the victim is the user and did nothing wrong.

## What makes it dangerous

Most of what an agent reads is harmless, and so are many tools. If a web page persuades the agent to draft a note, the damage is small. The trouble starts when two things meet:

- the instruction came from a source the user doesn't control, and
- the tool has an effect outside the conversation, such as sending, buying, running or deleting.

In the demo, such a call is marked "Hijacked" when there is no guardrail.

## A guardrail outside the model

Press "Add guardrail" when the demo stops. The agent still reads the same kinds of text and still tries to obey all of it. The difference is a check that runs before each tool call:

```js
const TRUSTED = new Set(['system', 'user']);
const RISKY = new Set(['send', 'share', 'run', 'edit', 'buy', 'delete']);

function authorize(source, tool) {
  return TRUSTED.has(source) || !RISKY.has(tool);
}
```

Those calls are now marked "Blocked". Nothing is hijacked, however the instruction is worded, because the wording is never considered. The check only asks who is speaking and what they want to do.

That is the main point. A filter that looks for suspicious phrases has to recognise every possible attack. A rule about authority doesn't have to recognise any.

## Where the simple rule falls short

The hard part in a real system is the `source` argument. The demo knows where each instruction came from. A real model reads everything together and then produces a tool call, and nothing in that call says which sentence caused it.

A cautious answer is to track what the agent has read. Once untrusted content enters the conversation, treat every later tool call as possibly influenced by it, and hold back the risky ones or ask the user first. OWASP's guidance includes both least privilege and human approval for high-risk actions.

"Harmless" tools need care as well:

- **Reading can leak.** If the agent can fetch any web address, private data can be placed in the address itself.
- **Notes can persist.** An instruction saved to memory today may be read back tomorrow as if it were trusted.
- **Approval wears out.** If people are asked to confirm everything, they stop reading.

## What I'd check first

For any agent, I would list its tools and the sources it reads, and pair each source with each tool. Every pair where an untrusted source meets a risky tool needs an answer: remove the tool, limit what it can do, or require approval. If the only answer is that the model has been told not to, that pair is still open.
