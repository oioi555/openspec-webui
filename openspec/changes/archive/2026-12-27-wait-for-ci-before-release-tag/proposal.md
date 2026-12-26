# Proposal

## Why

The release procedure pushes `main` and then the version tag without waiting for CI. The release workflow does not check CI either, so v2.1.0 was published while CI on the same commit was failing. Recent releases waited, but only out of habit. The procedure also does not say how to test a change to the workflows, although that is possible without publishing.

## What Changes

- The `npm-release-workflow` skill waits for `ci.yml` to pass on the release commit before it creates the tag, and stops when CI fails.
- The skill describes how to rehearse workflow changes on a temporary branch with `npm publish --dry-run`.
- Not included: changes to the workflows or scripts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Only the maintainer procedure changes, so the change sets `skip_specs: true`.

## Impact

- `.agents/skills/npm-release-workflow/SKILL.md`.
