# Contributor guide

To suggest a new prayer, report a problem, or request a feature, open an issue. You can also fork the repository, create a branch, and send a pull request. Use a Conventional Commit such as `feat: add a new prayer`. [Issues](https://github.com/Fruitful-Tools/prayer-blog/issues)

## Add or edit a prayer

1. Add a Markdown file under `data/prayer/<series>/`. Its filename is the last segment of the public URL. Preserve filenames and series for published prayers.
2. Use the frontmatter below. Quote dates and use the date of publication. Set `draft: true` to exclude the prayer from the site, search, feeds, and offline download.
3. Identify the author by filename under `data/authors/`. When omitted, `authors` uses the default author. Link the original prayer or translation in the body or the optional `source` field and confirm permission to publish it.
4. Preview your Markdown and preserve Scripture quotations, personalized blanks, and intentional line breaks. Use Markdown blockquotes and end a line with a backslash for an explicit line break within a verse.
5. Run `npm run validate`, then open your pull request.

```yaml
---
title: 為家人禱告
date: '2027-01-01'
tags: ['family']
draft: true
summary: 為家人彼此相愛禱告
authors: ['default']
---
```

The collection schema also accepts `lastmod` as a quoted ISO date. Keep private writing outside this public repository. [Content schema](src/content.config.ts)

Use existing tag values in frontmatter to preserve their public URLs. The tag map supplies the Traditional Chinese labels. [Tag map](src/lib/prayers.ts)

## Work on the site

Use Node 24.18.0 and npm 11.16.0. Run `npm ci`, then `npm run dev`. Put shared page UI in `src/components` or `src/layouts`, route templates in `src/pages`, and reader assets in `public/static`. [Development](docs/development.md)
