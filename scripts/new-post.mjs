// npm run new -- "My article title"
import { writeFile } from 'node:fs/promises';
const title = process.argv.slice(2).join(' ').trim();
const slug = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) { console.error('Usage: npm run new -- "My article title"'); process.exit(1); }
const d = new Date();
const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const file = `src/content/writing/${slug}.md`;
try {
  await writeFile(file, `---
title: ${JSON.stringify(title)}
description: "One or two sentences. Google and link previews show this."
date: ${today}
tags: [fuzzing]
draft: true
---

Start writing here.
`, { flag: 'wx' });
} catch (e) {
  if (e.code !== 'EEXIST') throw e;
  console.error(`${file} already exists`); process.exit(1);
}
console.log(`Created ${file}\nPreview it with: npm run dev`);
