# Design

## Context

See `proposal.md` for motivation.

- `npm audit` reports the same 7 development-only findings accepted in the previous dependency update (1 high `tar`, 6 moderate `glob`, `minimatch`, `postcss-selector-parser` and their parents), all via `generate-license-file` or `@tailwindcss/typography`.
- `svelte-check` 4.7.9 still declares `typescript ^5.0.0 || ^6.0.0`. TypeScript 7.0.2 still exports no JavaScript compiler API.
- `@inlang/paraglide-js` compiles the message catalog into `frontend/src/lib/paraglide` during typecheck and build.

## Goals / Non-Goals

**Goals:**
- Apply the 11 in-range updates as one reviewed batch.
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

### Accept the remaining audit findings
- They come only from build-time tooling that never runs in the published package and never handles untrusted archives.
- Clearing them needs `--force` downgrades or `overrides` that break the upstream version ranges.
- Recheck them on the next dependency update.

### Keep TypeScript 6
- TypeScript 7 still has no JavaScript compiler API, and `svelte-check` still excludes it.

## Risks / Trade-offs

- [Paraglide 3.5 changes the compiled message API] → Typecheck and the i18n tests catch changed exports.
- [bits-ui 2.24 changes dropdown, tooltip, or context menu behavior] → Run the component tests and the packaged page checks.
- [Lucide 1.89 renames or drops icons the UI imports] → Typecheck and build catch missing exports.
- [Lockfile churn beyond the reviewed updates] → Trace every changed package path to one of the direct updates before accepting it.
- [New advisories appear during implementation] → Run a fresh `npm audit`. Stop if any finding is new, or if a finding reaches runtime dependencies.
