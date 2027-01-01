# Development

Use Node 24.18.0 and npm 11.16.0. Install with `npm ci` and start content work with `npm run dev`. Build with `npm run build` and use `npm run preview` to serve the output on loopback with Wrangler. Use the built preview for offline and search work.

Use `npm run lint`, `npm run format:check` and `npm run typecheck` for focused checks. `npm run format` rewrites formatting with Prettier. `npm run validate` runs lint, format check, typecheck, build, unit tests and browser tests in that order. [Testing](testing.md)

## Git hooks

The optional hooks live in `lefthook.yml`. Pre-commit runs `npx --no-install lint-staged`, which runs ESLint fixes and then Prettier on staged code files, and Prettier on staged CSS, JSON, Markdown, YAML and YML files. Pre-push runs `npm run typecheck` only. `npm test` checks generated `dist/` output and needs a fresh build, so unit tests stay in `npm run validate` and CI after the build step. Hooks never replace `npm run validate`. Run the pre-commit hook by hand with `npm run hooks:run`.

Installing hooks and skipping their execution are separate. A normal `npm ci` outside CI lets lefthook's postinstall write hooks into the repository's shared Git directory, so they apply to every linked worktree. Use `CI=true npm ci` or `npm ci --ignore-scripts` when the install must not write hooks there. `npm run hooks:install` writes them explicitly into the shared Git directory. `LEFTHOOK=0` skips hook execution for one command. CI installs with `CI=true` and runs `npm run validate` with `LEFTHOOK=0`.
