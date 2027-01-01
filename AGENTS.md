# Prayer Book

- Verify the checkout, branch, and origin before work. This project lives at `Fruitful-Tools/prayer-blog`. Prepare a tested PR against `main` and leave merge and production changes to the owner unless delegated.
- Use Node 24.18.0, npm 11.16.0, and `npm ci`. Run `npm run validate` before a PR.
- Preserve published slashless routes, dates, attribution, quotation formatting and installation identity. Drafts never reach the generated site. Keep Markdown and media copyright and provenance with the content.
- Astro renders static HTML. Add client JavaScript only for interactions that require it. Keep analytics consent and offline behavior independent of reading.
- Keep deployment credentials scoped to this Worker and out of code and logs. Follow the documented release and recovery path.

[Architecture](docs/architecture.md) · [Development](docs/development.md) · [Testing](docs/testing.md) · [Publishing](docs/publishing.md)

## Shared practices

Work directly in `Fruitful-Tools/prayer-blog`. Use [development](.agents/skills/publishing-development/SKILL.md) for implementation and tests, [Git](.agents/skills/publishing-git/SKILL.md) for commits and PRs, and [release](.agents/skills/publishing-release/SKILL.md) for CI and recovery. Local product rules take precedence. The committed skills work offline. Review upgrades with their links and `skills-lock.json`. `npm run validate` checks them locally before the project checks.
