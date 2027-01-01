# Development

Use Node 24.18.0 and npm 11.16.0. Install with `npm ci` and start content work with `npm run dev`. Build with `npm run build` and use `npm run preview` to serve the output on loopback with Wrangler. Use the built preview for offline and search work.

Use `npm run lint`, `npm run format:check` and `npm run typecheck` for focused checks. `npm run format` rewrites formatting with Prettier. `npm run validate` runs lint, format check, typecheck, build, unit tests and browser tests in that order. [Testing](testing.md)

## Git hooks

Install the optional local hooks with `npm run hooks:install`. `lefthook` runs `npx --no-install lint-staged` before commit to format and lint staged files, and runs typecheck and unit tests before push. Run the pre-commit hook by hand with `npm run hooks:run`.

Hooks are developer convenience and never replace CI. Build output checks and browser tests stay in CI, which sets `LEFTHOOK=0` and does not install hooks. Delete the hook entries or skip them with `LEFTHOOK=0` when needed.
