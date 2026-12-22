# sarifjafar.github.io

Personal site and technical blog. Built with [Astro](https://astro.build), deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

**One-time setup:** in the repository on GitHub, set Settings > Pages > Source to **GitHub Actions**, before merging this version to `main`.

## Write an article

```sh
npm install                      # first time only
npm run new -- "My article title"
npm run dev                      # preview at http://localhost:4321, drafts included
```

Articles are Markdown files in `src/content/writing/`. Put images in `public/images/` and use them as `![What it shows](/images/name.png)`. When it's ready, run `npm run publish`. It takes the article out of draft, dates it today, checks that the site builds, then commits and pushes only that article and its images. If you have several drafts, or want to update a live article, add the file name: `npm run publish -- my-article-title`. Add `--dry-run` to check without publishing. Drafts are left out of the published site, but the file is still readable in this public repository once pushed.

## Cross-post it

Publish here first, then run `npm run export -- article-file-name`. It writes `exports/<article>/`:

| Platform | What to do |
| --- | --- |
| DEV | Paste `devto.md`, or add `--devto` to create an unpublished draft through the API (needs `DEVTO_API_KEY`) |
| Medium | Import the article's URL with Medium's import tool, or paste from `article.html` |
| Hashnode | Paste `article.md` and set the canonical URL in the article settings |
| LinkedIn, Substack | Open `article.html`, press Copy, paste into the editor. `linkedin-post.txt` is a short post with the link |

Where a platform supports a canonical URL, set it to this site so search engines credit the original.

## Update the content

Jobs, skills and contact details are in `src/data/profile.ts`. To update the resume, replace `public/jafar-sarif-resume.pdf` (use a copy without your phone number).

## Home page demos

Each visit to the home page picks one of the simulations in `src/lib/demos/` at random. Add `?demo=` and an id (`json`, `firmware`, `timing`, `dns`, `injection`) to link to a specific one. To put one inside an article, give a link like `[Try the fuzzer](/?demo=json)` a paragraph of its own. It turns into the live demo here, and stays a link in exports. To add another, follow the note at the top of `src/lib/demos/index.js`.

## Move to another host

`npm run build` writes a plain static site to `dist/`, which works on any static host. Set the new address in `astro.config.mjs` so canonical links, the sitemap and RSS follow.
