import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { inSitemap } from './src/lib/seo.ts';

export default defineConfig({
  // Canonical links use this origin, so a deploy preview points search engines to the live site.
  // Netlify sets URL to the main address of the site, which is the custom domain when one is set:
  // https://docs.netlify.com/build/configure-builds/environment-variables/#deploy-urls-and-metadata
  site: process.env.URL ?? 'https://lintroller-ai.netlify.app',
  // Pages build as `<name>.html`, and Netlify serves `/rules/<id>` from that file with no redirect.
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [react(), sitemap({ filter: inSitemap })],
  markdown: {
    // Vesper's near-black background matches the page.
    shikiConfig: { theme: 'vesper' },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
