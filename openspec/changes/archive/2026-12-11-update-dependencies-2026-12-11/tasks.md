# Tasks

## 1. Update Dependency Resolution

- [x] 1.1 Install `chokidar@6.0.1` as a runtime dependency. Install `@inlang/paraglide-js@3.5.1`, `@inlang/plugin-message-format@4.6.4`, `@lucide/svelte@1.89.0`, `@sveltejs/vite-plugin-svelte@7.3.3`, `@types/node@26.6.12`, `bits-ui@2.24.0`, `marked@18.4.1`, `svelte@5.60.2`, `vite@8.4.2`, and `ws@8.23.2` as development dependencies. Verify that `package.json` records exactly these updates in their existing sections.
- [x] 1.2 Review `package-lock.json`. Verify that every change traces to one of the 11 direct updates or their compatible transitive resolutions, with no unexplained churn and no invalid peer dependencies (`npm ls` exits cleanly).
- [x] 1.3 Run `npm outdated --json`. Verify that TypeScript 7 is the only remaining direct update, that TypeScript stays on 6.x, and that `engines.node`, `packageManager`, and the package version are unchanged.

## 2. Synchronize Generated Notices

- [x] 2.1 Run `node ./scripts/generate-licenses.mjs`. Verify that the `ThirdPartyNotices.txt` diff contains only changes attributable to the updated dependency graph.

## 3. Verify Compatibility and Security

- [x] 3.1 Run `npm run typecheck` and verify that it completes with no errors or warnings.
- [x] 3.2 Run `npm test` and verify that the full suite passes.
- [x] 3.3 Run `npm run build` and verify that the frontend and server build without unexpected generated-file changes.
- [x] 3.4 Run `npm audit` and verify that the only findings are the 7 accepted development-only findings listed in design.md, with no new finding, and that none reaches a runtime dependency.
- [x] 3.5 Run `node ./scripts/verify-release.mjs` and verify that the tarball, installed CLI, startup, and packaged page and API checks pass, without changing the package version or publishing.
- [x] 3.6 Run `openspec validate update-dependencies-2026-12-11 --strict` and verify that the change is valid.
