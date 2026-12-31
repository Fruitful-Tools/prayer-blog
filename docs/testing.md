# Verification

Run `npm ci`, `npx playwright install chromium` and `npm run validate`. The checks cover the supported static routes, feed output, metadata, offline asset hashes, consent, dark mode, mobile navigation, Chinese body search and offline launch. Browser coverage exercises a transient 429 retry, a failed asset integrity check, activation with an existing installation, downgrade and the repair worker.

To compare against the original site, export revision `71cb692` in a separate checkout with `EXPORT=1 UNOPTIMIZED=1 BASE_PATH='' npm run build`. With the Astro build present, compare rendered bodies and attributions using `node scripts/compare-legacy.mjs /path/to/legacy/out`. Run the real installed-client test using `PRAYER_LEGACY_OUT=/path/to/legacy/out npm run test:e2e -- e2e/pwa-update.spec.ts`.

Before a production release, probe the same canonical paths and existing manifest over HTTPS, test all five series, and verify offline upgrade and GA4 continuity with a consented reading session. Preserve the reviewed release and deployed version while testing recovery.
