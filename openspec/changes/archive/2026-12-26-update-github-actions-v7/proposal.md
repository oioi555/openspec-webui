# Proposal

## Why

Every CI job prints a warning that `actions/checkout@v4` and `actions/setup-node@v4` target Node.js 20, which reached end of life in April 2026. GitHub already forces them to run on Node.js 24. The current major version of both actions, v7, targets Node.js 24.

## What Changes

- Update `actions/checkout` and `actions/setup-node` from v4 to v7 in `ci.yml` and `release.yml`.
- Not included: the Node.js versions the jobs test with, `engines.node`, caching settings, or any other workflow step.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The jobs run the same checks and the release flow keeps the same behavior, so the change sets `skip_specs: true`.

## Impact

- `.github/workflows/ci.yml` and `.github/workflows/release.yml`.
- The published package and its users are not affected.
