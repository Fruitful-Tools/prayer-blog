# Prayer Book

- Verify the checkout, branch, and origin before work. This project lives at `Fruitful-Tools/prayer-blog`. Prepare a tested PR against `main` and leave merge and production changes to the owner unless delegated.
- Use Node 24.18.0, npm 11.16.0, and `npm ci`. Run `npm run validate` before a PR. It runs lint, format check, typecheck, build, unit tests and browser tests. `npm run format`, `npm run lint`, `npm run format:check` and `npm run typecheck` are focused checks.
- Install optional local hooks with `npm run hooks:install`. Pre-commit formats and lints staged files with `lint-staged`; pre-push runs typecheck and unit tests. Run the pre-commit hook with `npm run hooks:run`. Hooks are convenience, not the gate. CI runs all checks with `LEFTHOOK=0` and does not install hooks.
- Preserve published slashless routes, dates, attribution, quotation formatting and installation identity. Drafts never reach the generated site. Keep Markdown and media copyright and provenance with the content.
- Astro renders static HTML. Add client JavaScript only for interactions that require it. Keep analytics consent and offline behavior independent of reading.
- Browser tests run in desktop (Desktop Chrome) and mobile (Pixel 7) projects. The accessibility spec runs axe on representative slashless routes and must stay free of violations. Check keyboard access, labels, language and contrast for UI changes.
- Keep deployment credentials scoped to this Worker and out of code and logs. Follow the documented release and recovery path.

[Architecture](docs/architecture.md) · [Development](docs/development.md) · [Testing](docs/testing.md) · [Publishing](docs/publishing.md)

## Shared practices

Work directly in `Fruitful-Tools/prayer-blog`. Use [development](.agents/skills/publishing-development/SKILL.md) for implementation and tests, [Git](.agents/skills/publishing-git/SKILL.md) for commits and PRs, and [release](.agents/skills/publishing-release/SKILL.md) for CI and recovery. Local product rules take precedence. The committed skills work offline. Review upgrades with their links and `skills-lock.json`. `npm run validate` checks them locally before the project checks.
