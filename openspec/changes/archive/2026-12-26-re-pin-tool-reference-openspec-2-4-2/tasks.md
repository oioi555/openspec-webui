# Tasks

## 1. Agent table path

- [x] 1.1 In `scripts/tool-reference-sources.mjs`, choose the agent table path from the bundled `skills` version and use it in `prepareAnalysisInput`. Make the reader's error messages independent of the file name. Verify with a test that assembles the input for `skills` 1.9.1 and 1.10.1 from stubbed sources.
- [x] 1.2 Update the source steps in `.agents/skills/update-tool-reference/SKILL.md` to name both paths, and verify that `scripts/tool-reference-skill.test.mjs` passes.

## 2. Pin v2.4.2

- [x] 2.1 Run the analysis for `v2.4.2`, confirm that it reports no added, removed or changed tools or scope entries, then write the datasets with the reviewed hash.
- [x] 2.2 Update the source metadata assertions in `tool-reference-data.test.ts`, `tool-compatibility-reference.test.ts` and `server.integration.test.ts`, and verify that they pass.
- [x] 2.3 Set the tested version in `README.md` to 2.4.2, after comparing the CLI's JSON output between 2.4.1 and 2.4.2 and running `scripts/ci-smoke.mjs` against OpenSpec 2.4.2.

## 3. Integration checks

- [x] 3.1 Run the full test suite, both type checks, the production build and `openspec validate --all --strict`, and confirm that the build output contains the four tool-reference JSON files.

## Workflow follow-up

- Archive the change after the user approves it, and commit the archive together with the implementation.
