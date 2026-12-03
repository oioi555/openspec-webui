# Proposal

## Why

Since the last dependency update, `npm outdated` reports 12 in-range direct updates and one major update, `@fastify/static` 11. Bringing the tree to a verified baseline before the next release keeps the runtime server and the bundled frontend current. TypeScript 7 is still blocked by the Svelte toolchain.

## What Changes

- Update the 12 in-range direct dependencies to their latest stable versions:
  - runtime: `@fastify/websocket` 11.3.7→11.3.8
  - development: `@inlang/plugin-message-format` 4.6.0→4.6.2, `@lucide/svelte` 1.77.0→1.86.0, `@sveltejs/vite-plugin-svelte` 7.3.1→7.3.2, `@types/node` 26.6.6→26.6.11, `marked` 18.2.1→18.4.0, `shadcn-svelte` 1.8.1→1.8.2, `svelte` 5.59.1→5.60.0, `svelte-check` 4.7.8→4.7.9, `tailwind-merge` 3.7.1→3.7.3, `vite` 8.3.8→8.4.1, `ws` 8.23.0→8.23.1
- Update the runtime dependency `@fastify/static` 10.1.12→11.0.0. Its only breaking change makes dotfiles default to `ignore` (404). The WebUI serves only the Vite build, which has no dotfiles, and unknown non-API paths already fall back to `index.html`.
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

- `package.json`: two runtime dependencies (`@fastify/static`, `@fastify/websocket`) and 11 development dependencies.
- `package-lock.json` and `ThirdPartyNotices.txt`.
- `src/server/index.ts` static serving keeps its options; no code change is expected.
- `engines.node` (`>=22.22.0`), `packageManager` (`npm@11.19.0`), and the package version stay unchanged.
- Known development-only audit findings remain accepted (see design.md).
