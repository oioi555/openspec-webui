# Tasks

## 1. Update the workflows

- [x] 1.1 Replace `actions/checkout@v4` and `actions/setup-node@v4` with `@v7` in `ci.yml` and `release.yml`. Verify that the diff contains only these version changes and that both files parse as YAML.
- [x] 1.2 Verify that every input the workflows pass to the two actions exists in their v7 definitions.

## 2. Release workflow check

- [x] 2.1 With the `.npmrc` that `setup-node` v7 writes and no `NODE_AUTH_TOKEN`, run the npm steps of `release.yml` that only read from the registry. Verify that each one succeeds.
- [x] 2.2 Rehearse both workflows on a temporary branch, with `npm publish --dry-run` in the publish job. Verify that every job passes, that the trusted publishing token exchange succeeds, that no Node.js 20 warning appears, and that nothing is published. Delete the branch afterwards.

## Workflow follow-up

- Archive the change after the user approves it, and commit the archive together with the implementation.
- After the push, confirm that all CI jobs pass.
