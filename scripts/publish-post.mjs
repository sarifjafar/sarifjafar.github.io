// npm run publish                      publishes your draft (lists them if there are several)
// npm run publish -- <slug>            publishes one article, or updates one that is already live
// npm run publish -- <slug> --dry-run  runs every check, then leaves everything as it was
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import matter from 'gray-matter';
import config from '../astro.config.mjs';

const DIR = 'src/content/writing';
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const stop = (message) => { console.error(`\nNot published: ${message}`); process.exit(1); };
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const read = (slug) => readFileSync(`${DIR}/${slug}.md`, 'utf8');

// Which article?
let slug = args.find((a) => !a.startsWith('--'))?.replace(/\\/g, '/').split('/').pop().replace(/\.md$/, '');
if (!slug) {
  const drafts = readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).filter((s) => matter(read(s)).data.draft);
  if (!drafts.length) stop('there are no drafts. To update a live article, add its file name: npm run publish -- my-article');
  if (drafts.length > 1) stop(`there are several drafts, so pick one:\n${drafts.map((d) => `  npm run publish -- ${d}`).join('\n')}`);
  slug = drafts[0];
}
const file = `${DIR}/${slug}.md`;
if (!existsSync(file)) stop(`there is no article at ${file}`);

// Is it finished?
const original = read(slug);
const { data, content } = matter(original);
if (!data.description || data.description.startsWith('One or two sentences.')) stop('write a description at the top of the file first.');
if (!content.trim() || /^Start writing here\.\s*$/m.test(content)) stop('the article still has the "Start writing here." placeholder.');
const images = [...new Set([...content.matchAll(/(?:\]\(|src=")\/(images\/[^)\s"]+)/g)].map((m) => `public/${decodeURI(m[1])}`))];
const missing = images.filter((i) => !existsSync(i));
if (missing.length) stop(`these images are missing:\n${missing.map((i) => `  ${i}`).join('\n')}`);

if (git('branch', '--show-current') !== 'main') stop('switch to the main branch first: git switch main');
if (!dryRun) {
  try { git('pull', '--ff-only'); } catch (e) { stop(`could not get the latest version from GitHub.\n${e.stderr}`); }
  if (read(slug) !== original) stop('this article just changed on GitHub. Look it over, then run this again.');
}

// Leave draft, dated today. An article that is already live keeps its date.
const d = new Date();
const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
if (data.draft) {
  writeFileSync(file, original.replace(/^draft: *true/m, 'draft: false').replace(/^date: *[^\r\n]*/m, `date: ${today}`));
}
const undo = () => writeFileSync(file, original);
if (matter(read(slug)).data.draft) { undo(); stop('could not find a "draft: true" line to change.'); }

console.log(`Checking "${data.title}"...`);
try {
  const bin = JSON.parse(readFileSync('node_modules/astro/package.json', 'utf8')).bin.astro;
  execFileSync(process.execPath, [`node_modules/astro/${bin}`, 'build'], { encoding: 'utf8', stdio: 'pipe' });
} catch (e) {
  undo();
  stop(`the site did not build.\n${`${e.stdout}\n${e.stderr}`.trim().split('\n').slice(-15).join('\n')}`);
}
if (dryRun) { undo(); console.log('All checks passed. Nothing was changed or published.'); process.exit(); }

// Commit only this article and its images, using the email this repo's history already shows.
const files = [file, ...images];
git('add', '--', ...files);
if (!git('diff', '--cached', '--name-only', '--', ...files)) {
  if (!git('log', '--oneline', '@{u}..', '--', ...files)) stop('nothing has changed since it was last published.');
} else {
  const email = git('log', '-1', '--format=%ae');
  git('-c', `user.email=${email}`, 'commit', '-m', `${data.draft ? 'Publish' : 'Update'}: ${data.title}`, '--', ...files);
}
try { git('push', 'origin', 'main'); } catch (e) {
  stop(`the article is saved and committed, but the push failed. Run this again to retry.\n${e.stderr}`);
}
execFileSync(process.execPath, ['scripts/export-post.mjs', slug]);
console.log(`\nPublished. It should be live in a couple of minutes:\n${config.site.replace(/\/$/, '')}/writing/${slug}/\n\nCopies for DEV, Medium and LinkedIn are in exports/${slug}/`);
