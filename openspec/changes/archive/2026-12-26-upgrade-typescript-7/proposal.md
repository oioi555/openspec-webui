# Proposal

## Why

TypeScript 7 is the only major update left in the dependency tree. It was blocked because 7.0 shipped without the API that `svelte-check` needs. TypeScript 7.1.2 is now stable, and `svelte-check` 4.8 accepts `^7.1.0`, so the upgrade can go ahead.

## What Changes

- Update `typescript` from 6.0.3 to 7.1.2 and `svelte-check` from 4.8.0 to 4.8.2.
- Add `@sveltejs/ts-content-mapper` as a development dependency and register it in `frontend/tsconfig.json`. Without it, TypeScript 7 does not check Svelte files, and `svelte-check` stops with an error.
- Update `package-lock.json` to match.
- Not included: the other in-range dependency updates, source changes, a version bump of `openspec-webui`, or publishing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Only development tooling changes, so the change sets `skip_specs: true`.

## Impact

- `package.json`, `package-lock.json` and `frontend/tsconfig.json`.
- All three packages are development dependencies. Runtime dependencies, `ThirdPartyNotices.txt`, `engines.node` and the npm scripts stay the same.
- **Published package**: the compiled JavaScript is unchanged. Source maps differ, and three `.d.ts` files differ only in the quote style of string literals and, in one of them, the order of a union's members.
- **Contributors**: run `npm ci` after pulling. TypeScript 7 is a native binary that npm installs for each platform.
