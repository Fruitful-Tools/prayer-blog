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
        {
          // English quotations inside the Chinese pages need their own language for assistive technology.
          name: 'prayer-english-quote-lang',
          blockquote: (node, context) => {
            const text = context.textContent(node);
            const latin = (text.match(/[A-Za-z]/g) ?? []).length;
            const cjk = (text.match(/[\u3400-\u9fff]/g) ?? []).length;
            if (latin < 2 || cjk > 0) return;
            context.setField(node, 'data', {
              hProperties: { lang: 'en' },
            });
          },
        },
      ],
    }),
  },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
