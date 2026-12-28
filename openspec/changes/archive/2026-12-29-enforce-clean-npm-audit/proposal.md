# Proposal

## Why

Anyone who forks or clones the repository to change it and runs `npm install` sees 7 audit findings (1 high, 6 moderate). They come from development tools and do not reach the published package, so the last three dependency updates recorded them as accepted and moved on. The current requirement allows this: it only covers findings that the planned updates can fix. People who fork the project or adapt it for themselves are users too, and a finding must not stay without an explicit decision.

## What Changes

- Clear the 7 findings with npm `overrides` for `postcss-selector-parser`, `minimatch`, `glob`, and `tar`. They change only development tools: `generate-license-file` and `@tailwindcss/typography`.
- Add an audit check that covers runtime and development dependencies. It fails on any advisory the maintainer has not approved, and it also fails when the audit cannot be completed.
- Keep approved exceptions in a committed list, by advisory ID with a reason and the approval date. The list starts empty.
- Run the check in the release verification, so a package with an unapproved finding is not published, and in the `run-checks` action that runs before a change is archived.
- Tighten the `package-distribution` requirement: every finding counts, not only those with an easy fix.
- Not included: an audit on every push or pull request, new direct dependency versions, a version bump, or publishing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `package-distribution`: the audit requirement covers all dependencies and all findings, and exceptions need the maintainer's approval.

## Impact

- `package.json`, `package-lock.json`, `ThirdPartyNotices.txt`.
- A new check script with its test and exception list under `scripts/`, plus `scripts/verify-release.mjs` and `scripts/test.mjs`.
- `openspec/config.yaml` (`run-checks`) and the release skill in `.agents/skills/npm-release-workflow/`.
- Users who install the published package see no change. `overrides` apply only inside this repository.
