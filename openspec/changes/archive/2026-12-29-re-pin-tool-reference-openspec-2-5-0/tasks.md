# Tasks

## 1. Agent table layout

- [x] 1.1 In `scripts/tool-reference-sources.mjs`, recognize the table by its declaration (`AGENT_SPECS` since `skills` 1.11.0, `agents` before) and evaluate the 1.11.0 folder forms: home-relative string, `undefined`, and the reviewed resolver functions, with their environment overrides. Verify with tests on a captured 1.11.0 table that it yields the same scope data as the captured earlier table, and that an unknown layout, resolver or universal-agent rule is refused.
- [x] 1.2 Check the reader against the published package: for every agent, the folders read from the 1.11.0 source match what `getSupportedAgents()` of `skills@1.11.0` returns, and an analysis for `v2.4.2` still reports no change to the current data.
- [x] 1.3 Describe both layouts in `.agents/skills/update-tool-reference/SKILL.md`, and verify that `scripts/tool-reference-skill.test.mjs` passes.

## 2. Pin v2.5.0

- [x] 2.1 Run the analysis for `v2.5.0`, confirm that only `goose` and `zencoder` change and that no tool is added or removed, then write the datasets with the reviewed hash.
- [x] 2.2 Update the source metadata assertions in `tool-reference-data.test.ts`, `tool-compatibility-reference.test.ts` and `server.integration.test.ts`, assert the new folders of both tools, and verify that the tests pass.
- [x] 2.3 Set the tested version in `README.md` to 2.5.0, after comparing the JSON output of the CLI commands the WebUI calls between 2.4.2 and 2.5.0 and running `scripts/ci-smoke.mjs` against OpenSpec 2.5.0.

## 3. Integration checks

- [x] 3.1 Run the full test suite, both type checks, `npm run check:audit`, the production build and `openspec validate --all --strict`. Confirm that the build output contains the four tool-reference JSON files, and that the tool reference dialog shows `.agents/skills` for Goose and Zencoder.

## Workflow follow-up

- Archive the change after the user approves it, and commit the archive together with the implementation.
