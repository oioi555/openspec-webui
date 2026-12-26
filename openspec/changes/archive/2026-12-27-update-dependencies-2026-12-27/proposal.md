# Proposal

## Why

Nine direct dependencies have in-range updates. Two of them matter for users: `fastify` 5.12.9 and 5.12.10 and `ws` 8.23.4 fix published security advisories, several of them rated high, and both packages run in the server. The next release should start from these versions.

## What Changes

- Update to the latest stable versions:
  - runtime: `fastify` 5.12.8→5.12.10
  - development: `@lucide/svelte` 1.89.0→1.96.0, `@sveltejs/vite-plugin-svelte` 7.3.3→7.4.0, `bits-ui` 2.24.0→2.24.3, `marked` 18.4.1→18.4.4, `svelte` 5.60.2→5.63.0, `tsx` 4.23.15→4.23.16, `vite` 8.4.2→8.4.6, `ws` 8.23.2→8.23.4
- Replace the syntax that Svelte now reports as deprecated: 56 `{@const x = y}` tags become `{const x = $derived(y)}`, and one `class:` directive becomes a `class` array.
- Fix the outline store, whose `publish` made the calling effect depend on the value it writes. Svelte 5.61 and later stop this with `effect_update_depth_exceeded`.
- Regenerate `ThirdPartyNotices.txt`.
- Not included: other refactoring, a version bump of `openspec-webui`, or publishing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The app looks and behaves the same, so the change sets `skip_specs: true`.

## Impact

- `package.json`, `package-lock.json`, `ThirdPartyNotices.txt`.
- 21 Svelte components (syntax only), `frontend/src/lib/state/outline.svelte.ts`, and the source-assertion tests that quote the old syntax.
- A dev server that was started before the update must be restarted, because the old Svelte compiler cannot read the new syntax.
