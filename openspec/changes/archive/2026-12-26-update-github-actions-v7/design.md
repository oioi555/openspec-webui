# Design

## Context

See proposal.md for the motivation. `ci.yml` runs on every push to `main`. `release.yml` runs only when a version tag is pushed, so a normal push does not exercise it.

Differences between v4 and v7 that could matter here:

- `checkout` v6 keeps the Git credentials in a separate file. `release.yml` runs `git fetch` after checkout, which still finds them.
- `checkout` v7 blocks checking out fork pull requests under `pull_request_target` and `workflow_run`. Neither trigger is used.
- `setup-node` v5 and later turn on npm caching when `packageManager` names npm. Every job already sets `cache: npm`.
- `setup-node` v7 no longer exports a placeholder `NODE_AUTH_TOKEN` when `registry-url` is set. The publish job uses trusted publishing and sets no token.

## Decisions

- **Use the major tag `v7` for both actions.** The workflows already follow major tags, so fixes arrive without edits.
- **Update both workflows together.** Leaving `release.yml` on v4 would keep the warning in release logs.

## Risks / Trade-offs

- [`release.yml` normally runs only when a version is published, so a problem would first appear during a release] → Rehearse both workflows on a temporary branch before the change reaches `main`. The rehearsal uses the existing `v2.4.0` tag for the guard and GitHub Release jobs, and an unpublished version with `npm publish --dry-run` for the publish job. A dry run still performs the trusted publishing token exchange and skips only the signing and upload.
