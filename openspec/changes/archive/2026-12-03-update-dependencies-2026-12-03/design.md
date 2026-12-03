# Design

## Context

See `proposal.md` for motivation.

- `npm audit` reports 7 findings, all from development-only dependencies:
  - 1 high: `tar` 7.5.23, via `generate-license-file` → `@npmcli/arborist` → `pacote`. `pacote` requires `tar ^7.4.3`, and the fixes are in tar 8.
  - 6 moderate: `glob` and `minimatch` via `generate-license-file` (which requires `glob ^13`), `@npmcli/arborist`, `postcss-selector-parser` via `@tailwindcss/typography`, and the direct `generate-license-file` and `@tailwindcss/typography` entries.
  - `generate-license-file` 4.2.5, `@npmcli/arborist` 10.0.5, and `@tailwindcss/typography` 0.5.20 are already the latest versions. `npm audit fix` without `--force` leaves all 7 findings in place.
- `svelte-check` 4.7.9 still declares `typescript ^5.0.0 || ^6.0.0`. TypeScript 7.0.2 still exports no JavaScript compiler API.
- `@fastify/static` is registered once in `src/server/index.ts`, with `root` set to the frontend build and `prefix: '/'`. A `setNotFoundHandler` serves `index.html` for every non-API path.

## Goals / Non-Goals

**Goals:**
- Apply the 12 in-range updates and `@fastify/static` 11 as one reviewed batch.
- Keep declarations, the lockfile, and the license notices in sync.
- Keep typecheck, tests, build, and packaged-install checks green.

**Non-Goals:**
- TypeScript 7, `overrides`, or `npm audit fix --force`.
- Replacing `generate-license-file` or `@tailwindcss/typography` to clear the audit findings.
- Changing `engines`, `packageManager`, the package version, or publishing.

## Decisions

### Install the reviewed versions explicitly
- Install each package at the exact target version listed in `proposal.md`, keeping caret ranges and the existing `dependencies` / `devDependencies` sections.
- Why not an unrestricted `npm update`: its result depends on registry state at run time, so it is not reproducible.

### Take `@fastify/static` 11 without setting `dotfiles`
- The built frontend has no dotfiles, so the new `ignore` default changes nothing the WebUI serves.
- A request for a dotfile path still reaches the existing not-found handler and receives the SPA `index.html`, as any unknown path does.
- Why not pin `dotfiles: 'allow'`: that would keep a less safe default for no benefit.

### Accept the remaining audit findings
- They come only from build-time tooling, which reads this repository's own `node_modules` and package manifests. That tooling never runs in the published package, and it never handles untrusted archives.
- Clearing them needs `--force` downgrades or `overrides` that break the upstream version ranges.
- Recheck them on the next dependency update.

### Keep TypeScript 6
- TypeScript 7 still has no JavaScript compiler API, and `svelte-check` still excludes it.

## Risks / Trade-offs

- [`@fastify/static` 11 changes routing or content types for the built assets] → Run `verify-release.mjs`, which starts the packed CLI and requests packaged pages and assets. Also run the server integration tests.
- [Svelte 5.60 or Vite 8.4 changes compiled output] → Require Svelte diagnostics, the frontend tests, and a production build.
- [Lucide 1.86 renames or drops icons the UI imports] → Typecheck and build catch missing exports.
- [Lockfile churn beyond the reviewed updates] → Trace every changed package path to one of the direct updates before accepting it.
- [New advisories appear during implementation] → Run a fresh `npm audit`. Stop if any finding is new, or if a finding reaches runtime dependencies.
