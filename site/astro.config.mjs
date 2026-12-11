import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Canonical links use this origin, so a deploy preview points search engines to the live site.
  site: 'https://lintroller-ai.netlify.app',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
