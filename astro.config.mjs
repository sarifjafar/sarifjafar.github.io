import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Moving host or adding a custom domain? Change this one line (or set SITE_URL).
export default defineConfig({
  site: process.env.SITE_URL || 'https://sarifjafar.github.io',
  trailingSlash: 'always',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  markdown: { shikiConfig: { themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' }, defaultColor: false } },
});
