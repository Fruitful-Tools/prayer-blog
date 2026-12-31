# Architecture

Astro 7 renders Markdown with Sätteri and validates frontmatter in build-time content collections. Use static components and layouts, Tailwind CSS, and small browser modules for search, theme, analytics consent, and offline status. Markdown headings keep their anchor IDs while article headings sit under the page title. [Content collections](https://docs.astro.build/en/guides/content-collections/)

`data/prayer/<series>/<slug>.md` produces `/prayer/<series>/<slug>`. The same filtered collection supplies archive pages, tags, feeds, and the sitemap. `/prayer/page/1` continues to serve the first archive page. It stays outside the sitemap. Authors and sources are carried forward from the original corpus. The invalid source date for `for-husband/day31` is stored as `2024-05-01`, the date the previous site displayed.

The postbuild step indexes only rendered prayer articles with Pagefind extended. The title, tags, summary and body are searchable. It also emits `/sw.js` with a digest for each downloadable page, reader asset and search file. Its root scope and the manifest's `/` identity match the prior installation. A complete new cache waits for activation while the previous version continues serving. The worker retains the most recent other complete Astro cache during activation and leaves legacy caches available for recovery. [Pagefind Chinese support](https://pagefind.app/docs/multilingual/)

Trusted main builds use the existing GA4 property. Readers opt in before the analytics script loads. Page views strip query strings and fragments. Search stays on the device.
