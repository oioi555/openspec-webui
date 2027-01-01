# Tasks

## 1. Exceptions that end

- [x] 1.1 End an exception in `check-audit.mjs` when its package has `fixAvailable: true` or 30 days have passed, and verify with unit tests for each scenario of the spec, including the last valid day and the day after
- [x] 1.2 Reject approval dates that are no calendar date or more than one day ahead, and verify with unit tests
- [x] 1.3 Print the last valid day of counting exceptions and the reason and next step for ended ones, and verify by running the check with an old date and with a package that has a fix in range

## 2. glob

- [x] 2.1 Move the development copies of `glob` to 15.0.14 or later with overrides for their direct users, and verify with `npm ci` in npm 10, 11, and 12, `npm ls`, and a regenerated `ThirdPartyNotices.txt` that differs only in version numbers
- [x] 2.2 Add the two approved exceptions with their reason, and verify that `npm run check:audit` passes and names 2027-02-01

## 3. Guidance and integration check

- [x] 3.1 Describe the ending of exceptions and the new override entries in the release skill, and verify that it matches the output of the check
- [x] 3.2 Run `npm test`, the type check, the build, and `scripts/verify-release.mjs` in a clone, and verify all pass
- [x] 3.3 Run `openspec validate expire-audit-exceptions --strict` and verify it passes
