import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  {
    ignores: [
      'dist/**',
      '.astro/**',
      '.wrangler/**',
      'test-results/**',
      'playwright-report/**',
      'data/**',
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...astro.configs['flat/recommended'],
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    files: ['scripts/sw.js', 'scripts/repair-sw.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    files: ['scripts/sw.js'],
    languageOptions: { globals: { offlineRelease: 'readonly' } },
  },
);
