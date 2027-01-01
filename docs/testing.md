# Verification

Run `npm ci`, `npx playwright install chromium` and `npm run validate`. The checks cover the supported static routes, feed output, metadata, offline asset hashes, consent, reopening settings, GPC and DNT refusal, dark mode, mobile navigation, Chinese body search and offline launch. Browser coverage exercises a transient 429 retry, a failed asset integrity check, activation with an existing installation, downgrade and the repair worker.

Playwright runs every spec in a desktop project (Desktop Chrome) and a mobile project (Pixel 7). The accessibility spec runs axe against `/`, `/prayer/for-children/day1`, `/about` and `/search` with the WCAG 2.0, 2.1 and 2.2 A and AA tags, and fails on any violation. Run one project with `npm run test:e2e -- --project=desktop` or one spec with `npm run test:e2e -- e2e/accessibility.spec.ts`. CI sets one retry, forbids `test.only` and limits the browser run to 15 minutes. Local runs have no retry and no global limit.

`npm test` runs `test/built.test.mjs`, which reads generated `dist/` output. It runs after `npm run build` inside `npm run validate` and CI. Because it needs a fresh build, the pre-push hook runs typecheck only; hooks never replace `npm run validate`. CI installs with `CI=true` and runs validation with `LEFTHOOK=0`. See [Development](development.md) for hook installation and execution.

To compare against the original site, export revision `71cb692` in a separate checkout with `EXPORT=1 UNOPTIMIZED=1 BASE_PATH='' npm run build`. With the Astro build present, compare rendered bodies and attributions using `node scripts/compare-legacy.mjs /path/to/legacy/out`. Run the real installed-client test using `PRAYER_LEGACY_OUT=/path/to/legacy/out npm run test:e2e -- e2e/pwa-update.spec.ts`.

Before a production release, probe the same canonical paths and existing manifest over HTTPS, test all five series, and verify offline upgrade and GA4 continuity with a consented reading session. Preserve the reviewed release and deployed version while testing recovery.
