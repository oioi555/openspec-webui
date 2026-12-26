# Tasks

## 1. Prepare and verify in a throwaway copy

- [x] 1.1 Install the nine versions listed in proposal.md with the pinned npm. Verify that every lockfile change traces to them, that `npm ls` is clean, and that `npm audit` has no new finding.
- [x] 1.2 Migrate the deprecated syntax and update the tests that quote it. Verify that the typecheck reports 0 errors and 0 warnings, and that the compiled output is equivalent.
- [x] 1.3 Fix the outline store and add a regression test. Verify in a browser that `effect_update_depth_exceeded` appears before the fix and not after it.
- [x] 1.4 Run `node ./scripts/verify-release.mjs` and verify that it passes and that `ThirdPartyNotices.txt` changes only for the updated runtime packages.
- [x] 1.5 Compare the old and new builds in a headless browser. Verify that the page text and screenshots match, and that walking through every panel and tab, including a live refresh, logs no console error.

## 2. Apply to the repository

- [x] 2.1 With the dev server stopped, apply the verified changes and install. Verify that the tree matches the copy, and that `npm test` and `npm run typecheck` pass.

## Workflow follow-up

- Run CI on a temporary branch, including Windows, before the change reaches `main`.
- Archive the change after the user approves it, and commit the archive together with the implementation.
