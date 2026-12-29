# Tasks

## 1. Make the tests independent of a symlinked temp directory

- [x] 1.1 Confirm that the same 7 tests fail on the current code with `TMPDIR` set to a symlink. Then resolve the path in `createTempDir`, and verify that all tests pass both with the symlinked and with the normal temp directory.

## 2. Check macOS in CI

- [x] 2.1 Add the macOS job to `.github/workflows/ci.yml` as described in design.md. Verify on a temporary branch that it starts only after all other jobs have passed, and that every step passes without changing `TMPDIR`.
- [x] 2.2 Verify on the temporary branch, with a deliberate failure in a Linux job, that the macOS job is skipped and the run is marked as failed.
- [x] 2.3 Update the release skill: the CI step covers macOS, and how to recognize and rerun a job that never got a runner. Verify that the `gh` commands work on a real run.

## 3. Integration

- [x] 3.1 Run `npm test`, `npm run typecheck`, `npm run check:audit`, and `openspec validate support-macos-test-runs --strict`, and verify that all pass.

## Workflow follow-up

- Archive the change after the user approves it, and commit the archive together with the implementation.
- After the push to `main`, confirm that the macOS job runs and passes there.
