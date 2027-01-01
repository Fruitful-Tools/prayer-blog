# Prayer Book

- Verify the checkout, branch, and origin before work. This project lives at `Fruitful-Tools/prayer-blog`. Prepare a tested PR against `main` and leave merge and production changes to the owner unless delegated.
- Use Node 24.18.0, npm 11.16.0, and `npm ci`. Run `npm run validate` before a PR. It runs lint, format check, typecheck, build, unit tests and browser tests. `npm run format`, `npm run lint`, `npm run format:check` and `npm run typecheck` are focused checks.
- Optional local hooks live in `lefthook.yml`. Pre-commit lints and formats staged files with `lint-staged`; pre-push runs typecheck only. `npm test` checks generated `dist/` output, so unit tests stay in `npm run validate` and CI after the build; hooks never replace validate.
- A normal `npm ci` outside CI runs lefthook's postinstall and writes hooks into the shared Git directory for every linked worktree. Use `CI=true npm ci` or `npm ci --ignore-scripts` to prevent that in a linked worktree. `npm run hooks:install` installs hooks explicitly, `npm run hooks:run` runs the pre-commit hook, and `LEFTHOOK=0` skips hook execution for one command. CI installs with `CI=true` and runs validate with `LEFTHOOK=0`.
- Preserve published slashless routes, dates, attribution, quotation formatting and installation identity. Drafts never reach the generated site. Keep Markdown and media copyright and provenance with the content.
- Astro renders static HTML. Add client JavaScript only for interactions that require it. Keep analytics consent and offline behavior independent of reading.
- Browser tests run in desktop (Desktop Chrome) and mobile (Pixel 7) projects. The accessibility spec runs axe on representative slashless routes and must stay free of violations. Check keyboard access, labels, language and contrast for UI changes.
- Keep deployment credentials scoped to this Worker and out of code and logs. Follow the documented release and recovery path.

[Architecture](docs/architecture.md) · [Development](docs/development.md) · [Testing](docs/testing.md) · [Publishing](docs/publishing.md)

## Shared practices

Work directly in `Fruitful-Tools/prayer-blog`. Use [development](.agents/skills/publishing-development/SKILL.md) for implementation and tests, [Git](.agents/skills/publishing-git/SKILL.md) for commits and PRs, [release](.agents/skills/publishing-release/SKILL.md) for CI and recovery, and [analytics](.agents/skills/publishing-analytics/SKILL.md) for Search Console, GA4 and consent verification. Local product rules take precedence. The committed skills work offline. Review upgrades with their links and `skills-lock.json`. `npm run validate` checks them locally before the project checks.
