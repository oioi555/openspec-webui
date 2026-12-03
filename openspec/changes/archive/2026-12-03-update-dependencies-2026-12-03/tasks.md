# Tasks

## 1. Update Dependency Resolution

- [x] 1.1 Install `@fastify/static@11.0.0` and `@fastify/websocket@11.3.8` as runtime dependencies. Install `@inlang/plugin-message-format@4.6.2`, `@lucide/svelte@1.86.0`, `@sveltejs/vite-plugin-svelte@7.3.2`, `@types/node@26.6.11`, `marked@18.4.0`, `shadcn-svelte@1.8.2`, `svelte@5.60.0`, `svelte-check@4.7.9`, `tailwind-merge@3.7.3`, `vite@8.4.1`, and `ws@8.23.1` as development dependencies. Verify that `package.json` records exactly these updates in their existing sections.
- [x] 1.2 Review `package-lock.json`. Verify that every change traces to one of the 13 direct updates or their compatible transitive resolutions, with no unexplained churn and no invalid peer dependencies (`npm ls` exits cleanly).
- [x] 1.3 Run `npm outdated --json`. Verify that TypeScript 7 is the only remaining direct update, that TypeScript stays on 6.x, and that `engines.node`, `packageManager`, and the package version are unchanged.

## 2. Synchronize Generated Notices

- [x] 2.1 Run `node ./scripts/generate-licenses.mjs`. Verify that the `ThirdPartyNotices.txt` diff contains only changes attributable to the updated dependency graph.

## 3. Verify Compatibility and Security

- [x] 3.1 Run `npm run typecheck` and verify that it completes with no errors or warnings.
- [x] 3.2 Run `npm test` and verify that the full suite passes, including the server integration tests that serve the frontend.
- [x] 3.3 Run `npm run build` and verify that the frontend and server build without unexpected generated-file changes and that `dist-frontend` contains no dotfiles.
- [x] 3.4 Run `npm audit` and verify that the only findings are the 7 accepted development-only findings listed in design.md, with no new finding. Verify that every finding's dependency path (`npm ls <package>`) starts at `generate-license-file` or `@tailwindcss/typography`, not at a runtime dependency.
- [x] 3.5 Run `node ./scripts/verify-release.mjs` and verify that the tarball, installed CLI, startup, and packaged page and API checks pass, without changing the package version or publishing.
- [x] 3.6 Run `openspec validate update-dependencies-2026-12-03 --strict` and verify that the change is valid.
