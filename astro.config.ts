import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { site } from './src/lib/site';

export default defineConfig({
  site: site.origin,
  output: 'static',
  trailingSlash: 'never',
  prerenderConflictBehavior: 'error',
  build: { format: 'file', inlineStylesheets: 'never' },
  markdown: {
    processor: satteri({
      features: { smartPunctuation: false },
      mdastPlugins: [
        {
          name: 'prayer-heading-level',
          heading: (node) =>
            node.depth === 1 ? { ...node, depth: 2 } : undefined,
        },
      ],
    }),
  },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
