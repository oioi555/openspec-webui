# Design

## Context

See `proposal.md` for motivation.

- On macOS the temp directory is below `/var`, which is a symlink to `/private/var`. The integration tests keep the symlinked path that `mkdtemp` returns, but `process.cwd()` in the server and in the fake OpenSpec CLI returns the real path. The comparisons then fail as strings.
- The same 7 tests fail on Linux when `TMPDIR` points to a symlink, so the problem can be reproduced without a Mac.
- All 7 go through one helper, `createTempDir` in `src/server/server.integration.test.ts`. In a trial, resolving the path there made all 1288 tests pass with a symlinked `TMPDIR`.
- In the trial runs, one macOS job was cancelled after 15 minutes because GitHub had no free runner. Rerunning only that job passed.

## Goals / Non-Goals

**Goals:**
- A macOS result for the change that was just pushed, not at some later release.
- No macOS runner spent on a change that already failed elsewhere.

**Non-Goals:**
- Resolving symlinks in the app. It keeps showing project paths as the user registered them.
- Testing several macOS or Node.js versions.

## Decisions

### Resolve the path in the helper
- `createTempDir` returns `await realpath(await mkdtemp(...))`. One place covers all 7 tests and any later test that uses the helper.
- Alternative: set `TMPDIR` to the real path in the workflow. The tests would still fail for anyone who runs them on a Mac.

### Add a job to `ci.yml` that needs all other jobs
- `needs` lists `checks`, `smoke-windows-npm`, and `smoke-windows-standalone`. GitHub skips the job when any of them fails, and the run still counts as failed.
- The release steps already wait for CI on the release commit, so macOS needs no release step of its own.
- Alternative: a macOS entry in the `checks` matrix. It would start at the same time as the others and use a scarce runner even when Linux fails.
- Alternative: a separate workflow, started by hand or on a schedule. By hand, a problem stays hidden until someone remembers to start it. On a schedule, it mostly repeats a known result.

### Use one job for everything on macOS
- One job needs only one runner. The start check reuses `scripts/ci-smoke.mjs --expect-manager npm`, which already works on macOS.

## Risks / Trade-offs

- [No macOS runner is free, and GitHub cancels the job after about 15 minutes] → The run turns red although the code is fine. The release skill says how to recognize this and how to rerun only that job. If it happens again, the user decides.
- [CI takes longer] → The macOS job took about a minute in the trial, plus the wait for a runner. The Linux and Windows results arrive as early as before.
- [A problem that exists only on macOS is reported after the others] → It is still reported for the same push.
