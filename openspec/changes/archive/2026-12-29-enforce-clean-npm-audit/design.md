# Design

## Context

See `proposal.md` for motivation.

- `generate-license-file` 4.2.5 and `@tailwindcss/typography` 0.5.20 are the latest versions. The old packages are below them:
  - `@tailwindcss/typography` pins `postcss-selector-parser` to exactly 6.0.10. The fix is in 6.1.6.
  - `generate-license-file` requires `glob ^13` and `@npmcli/arborist ^10`. Below arborist, `pacote` still requires `tar ^7`, and the fixes are in tar 8.
- `npm audit fix` without `--force` leaves all 7 findings. With `--force` it downgrades both tools.
- A trial in a throwaway clone with the overrides below, using the pinned npm 11.19.0, reports 0 findings and a valid `npm ls`. Compared with the current tree, all 1277 tests, the typecheck, and the build pass, the generated CSS is identical, and `ThirdPartyNotices.txt` differs only in four version numbers.
- `scripts/verify-release.mjs` runs during dependency updates, in release preparation, and from `prepublishOnly` in the publish job.
- When the registry is unreachable, `npm audit --json` exits with 1, as it does for findings, and prints JSON without a `vulnerabilities` field.

## Goals / Non-Goals

**Goals:**
- One check, used by the release verification and by `run-checks`, so both apply the same rule and the same exceptions.
- A failure message that is enough to decide what to do next.

**Non-Goals:**
- Fixing findings automatically.
- Replacing `generate-license-file` or `@tailwindcss/typography`.
- Matching the scores of third-party package scanners.

## Decisions

### Keep the overrides away from runtime dependencies

```json
"overrides": {
  "@tailwindcss/typography": { "postcss-selector-parser": "^6.1.6" },
  "generate-license-file": { "glob": "^14.0.6", "minimatch": "^11.0.28" },
  "tar": "^8.0.2"
}
```

- Scoped entries leave the runtime dependencies to their own ranges. A global override could hide a version that users really get.
- `tar` is the exception. npm 10, which Node 22 bundles and CI uses, does not apply a scoped `tar` override that deep, and `npm ci` rejects the lockfile. A global entry works with npm 10, 11, and 12, and nothing at runtime depends on `tar`.
- `minimatch`, `glob`, and `tar` move to a newer major version than the tools ask for. The trial covers the only use here, generating the license notices.
- Alternative: replace the tools. That is much more work for the same result.

### Put the check in its own script
- `scripts/check-audit.mjs` runs `npm audit --json --include=dev`, collects the advisories by GHSA ID, and compares them with the exceptions. The comparison is a pure function, so tests need no network.
- It decides from the JSON, not from the exit code, because npm returns 1 both for findings and for a failed request. JSON without `vulnerabilities` is a failure.
- `package.json` gets a `check:audit` script, so anyone working on a fork or a clone, and `run-checks`, can call it by name.
- `verify-release.mjs` already finds npm without a shell shim on Windows, and drops the parent npm's `allow-scripts` and `dry-run` settings, which a nested npm 11 rejects. Both helpers move to `dev-utils.mjs` and both scripts use them.
- Alternative: call `npm audit` directly and use its exit code. It has no way to approve a single advisory.

### Run it first in the release verification
- The audit takes about a second, so a finding shows up before the build and the tests.

### Keep exceptions in `scripts/audit-exceptions.json`
- The file is an array of `{ "id", "reason", "approvedOn" }`, and it starts as `[]`.
- Exceptions are per advisory, not per package. The high `tar` findings joined an existing "accepted" list unnoticed, and an ID-based list would have stopped that.
- An unused exception is only reported. Failing on it would block a release because something got better.

### Ask before archiving
- `run-checks` also runs `npm run check:audit`. On a failure, the agent reports the findings and stops, and it adds an exception only after the user approves that advisory.

### Do not run it on every push
- Advisories appear at any time, so unrelated pull requests would fail without any change of their own.

## Risks / Trade-offs

- [An advisory is published between release preparation and the publish job] → The publish job stops before uploading. Fix or approve the advisory in a new commit on `main`, then ask the maintainer how to retag. The release skill will list this as a cause of a failed publish job.
- [An override outlives its purpose and holds a package back] → The release skill will say to try removing the overrides when either tool gets a new version.
- [A release is urgent and a finding has no fix] → The maintainer can approve that advisory with a reason.
- [The registry is down] → The release waits. Publishing needs the registry anyway.
