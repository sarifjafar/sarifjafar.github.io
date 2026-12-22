// npm run export -- <slug>            writes exports/<slug>/ for each platform
// npm run export -- <slug> --devto    also creates an unpublished draft on DEV (needs DEVTO_API_KEY)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import matter from 'gray-matter';
import { marked } from 'marked';
import config from '../astro.config.mjs';

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith('--'))?.replace(/\.md$/, '');
if (!slug || !/^[\w-]+$/.test(slug)) { console.error('Usage: npm run export -- <slug> [--devto]'); process.exit(1); }

const source = await readFile(`src/content/writing/${slug}.md`, 'utf8').catch(() => {
  console.error(`No article at src/content/writing/${slug}.md`); process.exit(1);
});
const { data, content } = matter(source);
const site = config.site.replace(/\/$/, '');
const canonical = `${site}/writing/${slug}/`;
const cover = `${site}/og/${slug}.png`;

// Other platforms can't resolve "/images/x.png", so make root-relative links absolute, leaving code alone.
let fence = null;
const body = content.trim().split('\n').map((line) => {
  const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
  if (mark && !fence) { fence = mark; return line; }
  if (fence) { if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = null; return line; }
  return line.split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : part
    .replace(/\]\(\/(?!\/)/g, `](${site}/`)
    .replace(/\b(src|href)="\/(?!\/)/g, `$1="${site}/`))).join('');
}).join('\n');

const q = JSON.stringify;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const devTags = (data.tags ?? []).map((t) => t.replace(/[^a-z0-9]/g, '')).slice(0, 4); // DEV: 4 tags, alphanumeric
const credit = `Originally published at ${canonical}`;

const files = {
  'devto.md': `---\ntitle: ${q(data.title)}\npublished: false\ndescription: ${q(data.description)}\ntags: ${devTags.join(', ')}\ncanonical_url: ${canonical}\ncover_image: ${cover}\n---\n\n${body}\n`,
  'article.md': `# ${data.title}\n\n${body}\n\n---\n\n*[${credit}](${canonical})*\n`,
  'article.html': `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(data.title)}</title>
<style>body{font:17px/1.6 system-ui;max-width:42rem;margin:0 auto;padding:24px}pre{overflow:auto;background:#f3f3f3;padding:14px}img{max-width:100%}button{font:600 16px system-ui;padding:12px 18px;margin-bottom:24px}</style>
<button>Copy article for LinkedIn, Medium or Substack</button>
<main><h1>${esc(data.title)}</h1>\n${marked.parse(body)}\n<p><em>Originally published at <a href="${canonical}">${canonical}</a></em></p></main>
<script>document.querySelector('button').onclick=(e)=>{const r=document.createRange();r.selectNodeContents(document.querySelector('main'));const s=getSelection();s.removeAllRanges();s.addRange(r);e.target.textContent=document.execCommand('copy')?'Copied. Paste it into the editor.':'Press Ctrl+C to copy the selection'}</script></html>\n`,
  'linkedin-post.txt': `${data.title}\n\n${data.description}\n\n${canonical}\n\n${(data.tags ?? []).map((t) => '#' + t.replace(/-/g, '')).join(' ')}\n`,
};
await mkdir(`exports/${slug}`, { recursive: true });
await Promise.all(Object.entries(files).map(([name, text]) => writeFile(`exports/${slug}/${name}`, text)));
console.log(`Wrote exports/${slug}/: ${Object.keys(files).join(', ')}`);
if (data.draft) console.log('Note: this article is still a draft. Publish it on your own site first, so the canonical link works.');

if (args.includes('--devto')) {
  if (data.draft) { console.error('Not sent to DEV: set draft: false and deploy first.'); process.exit(1); }
  const key = process.env.DEVTO_API_KEY;
  if (!key) { console.error('Not sent to DEV: set DEVTO_API_KEY (dev.to > Settings > Extensions).'); process.exit(1); }
  const res = await fetch('https://dev.to/api/articles', {
    method: 'POST',
    headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/vnd.forem.api-v1+json' },
    body: JSON.stringify({ article: { title: data.title, body_markdown: body, published: false, description: data.description, tags: devTags, canonical_url: canonical, main_image: cover } }),
  });
  if (!res.ok) { console.error(`DEV returned ${res.status}: ${await res.text()}`); process.exit(1); }
  console.log('Created an unpublished draft on DEV. Review it at https://dev.to/dashboard');
}
