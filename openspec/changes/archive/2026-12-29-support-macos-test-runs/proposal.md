# Proposal

## Why

OpenSpec WebUI can be installed on macOS, but it was never checked there until now. A first trial run on GitHub's macOS runners showed that the packaged CLI installs, starts, and finds OpenSpec, while 7 of the 1288 tests fail. The failures come from the tests, not from the app, so a real macOS problem would be hard to notice among them.

## What Changes

- Fix the shared temp-directory helper of the server integration tests, so that all tests pass when the system temp directory is a symlink, as it is on macOS.
- Add a macOS job to the existing CI workflow. It runs the tests, the type checks, and the build, and then installs and starts the packaged CLI.
- Start the macOS job only after every Linux and Windows job has passed. Most of the code is shared, so a change that fails there would very likely fail on macOS too.
- Describe in the release steps how to recognize and retry a macOS job that never got a runner.
- Not included: changes to the app, a version bump, or publishing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `continuous-integration`: adds a macOS check that runs after the Linux and Windows checks pass.

## Impact

- `src/server/server.integration.test.ts` (test helper only).
- `.github/workflows/ci.yml`. `release.yml` stays as it is.
- The release skill in `.agents/skills/npm-release-workflow/`. Its existing rule to wait for CI before tagging then covers macOS too.
- Users see no change.
