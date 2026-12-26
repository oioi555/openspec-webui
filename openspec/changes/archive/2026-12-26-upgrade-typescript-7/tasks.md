# Tasks

## 1. Update the toolchain

- [x] 1.1 Install `typescript@7.1.2`, `svelte-check@4.8.2` and `@sveltejs/ts-content-mapper@0.2.2` as development dependencies. Verify that `package.json` changes only these three entries and that `npm ls` reports no invalid peers.
- [x] 1.2 Review `package-lock.json`. Verify that every change traces to these three packages, and that `@typescript/typescript-*` entries exist for Linux, macOS and Windows on x64 and arm64.
- [x] 1.3 Add the `contentMappers` entry to `frontend/tsconfig.json`. Verify that `npm run typecheck` finishes with 0 errors and 0 warnings.

## 2. Integration checks

- [x] 2.1 In a throwaway copy, add deliberate errors to a Svelte file, a frontend `.ts` file and a server `.ts` file. Verify that TypeScript 7 reports the same errors and warnings as TypeScript 6.
- [x] 2.2 Run `npm test` and verify that the full suite passes.
- [x] 2.3 Build with TypeScript 7 and verify that the emitted `.js` files match a TypeScript 6 build of the same commit.
- [x] 2.4 Run `npm audit` and verify that there is no new finding compared with the current tree. Regenerate `ThirdPartyNotices.txt` and verify that this change adds nothing to it.
- [x] 2.5 Run `node ./scripts/verify-release.mjs` in a throwaway copy and verify that the packaged CLI starts and its checks pass, without publishing.

## Workflow follow-up

- Archive the change after the user approves it, and commit the archive together with the implementation.
- After the push, confirm that the Ubuntu and Windows CI jobs pass before tagging a release.
