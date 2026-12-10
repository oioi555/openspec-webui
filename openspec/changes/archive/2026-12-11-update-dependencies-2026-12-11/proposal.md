# Proposal

## Why

Since the last dependency update, `npm outdated` reports 11 in-range direct updates and one major update, TypeScript 7. Bringing the tree to a verified baseline before the next release keeps the runtime server and the bundled frontend current. TypeScript 7 is still blocked by the Svelte toolchain.

## What Changes

- Update the 11 in-range direct dependencies to their latest stable versions:
  - runtime: `chokidar` 6.0.0→6.0.1
  - development: `@inlang/paraglide-js` 3.2.2→3.5.1, `@inlang/plugin-message-format` 4.6.2→4.6.4, `@lucide/svelte` 1.86.0→1.89.0, `@sveltejs/vite-plugin-svelte` 7.3.2→7.3.3, `@types/node` 26.6.11→26.6.12, `bits-ui` 2.22.0→2.24.0, `marked` 18.4.0→18.4.1, `svelte` 5.60.0→5.60.2, `vite` 8.4.1→8.4.2, `ws` 8.23.1→8.23.2
- Update `package-lock.json` and keep its changes limited to these direct updates and their compatible transitive resolutions.
- Regenerate `ThirdPartyNotices.txt`.
- Verify with `npm audit`, typecheck, tests, build, and `scripts/verify-release.mjs`.
- Not included: TypeScript 7, a version bump of `openspec-webui`, or publishing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is dependency maintenance with no user-visible requirement change, so the change sets `skip_specs: true`.

## Impact

- `package.json`: one runtime dependency (`chokidar`) and 10 development dependencies.
- `package-lock.json` and `ThirdPartyNotices.txt`.
- `@inlang/paraglide-js` 3.5 regenerates the compiled message modules at build time; no source change is expected.
- `engines.node` (`>=22.22.0`), `packageManager` (`npm@11.19.0`), and the package version stay unchanged.
- Known development-only audit findings remain accepted (see design.md).
