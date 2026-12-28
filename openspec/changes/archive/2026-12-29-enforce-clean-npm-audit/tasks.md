# Tasks

## 1. Clear the current findings

- [x] 1.1 Add the `overrides` from design.md and install with the pinned npm. Verify that `npm audit` reports 0 findings, `npm ls` is clean, `npm ci` works with npm 10 (bundled with Node 22), 11, and 12, and every lockfile change belongs to `minimatch`, `glob`, `tar`, `postcss-selector-parser`, or their own dependencies.
- [x] 1.2 Regenerate `ThirdPartyNotices.txt` and verify that only version numbers of already listed packages change.
- [x] 1.3 Build before and after in throwaway copies and verify that the generated CSS is identical.

## 2. Add the audit check

- [x] 2.1 Move the npm command and environment helpers from `verify-release.mjs` to `dev-utils.mjs`, and verify that `scripts/dev-utils.test.mjs` covers the Windows, `npm_execpath`, and plain cases and the dropped settings.
- [x] 2.2 Add `scripts/check-audit.mjs`, `scripts/audit-exceptions.json` (`[]`), and the `check:audit` script. Add `scripts/check-audit.test.mjs` to `scripts/test.mjs`, and verify that it covers a clean result, an unapproved advisory, an approved one, a new advisory for a package with an exception, an incomplete exception, an unused exception, and a result without `vulnerabilities`.
- [x] 2.3 Verify the script for real: it passes on the updated tree with npm 10, 11, and 12, fails and names the packages on a copy of the previous lockfile, and fails when the registry is unreachable.

## 3. Enforce it

- [x] 3.1 Run the check first in `verify-release.mjs`. Verify that the full release verification passes on the updated tree, and that it stops at the audit on a copy with the previous lockfile.
- [x] 3.2 Add the check to `run-checks` in `openspec/config.yaml`, with the rule to stop and ask before adding an exception. Verify that `openspec lifecycle actions --at change.archive.before` shows the new instructions.
- [x] 3.3 Update the release skill: the list of what `verify-release.mjs` runs, what to do when the audit stops a release, and when to try removing the overrides. Verify that the text matches the script's behavior.

## 4. Integration

- [x] 4.1 Run `npm test`, `npm run typecheck`, and `openspec validate enforce-clean-npm-audit --strict`, and verify that all pass.

## Workflow follow-up

- Run CI on a temporary branch, including Windows, before the change reaches `main`.
- Archive the change after the user approves it, and commit the archive together with the implementation.
