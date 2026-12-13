# Tasks

## 1. Server

- [x] 1.1 Add `presets` to `PLANNING_CONFIG_KEYS` and read `ParsedPlanningContext.presetLinks` leniently in `project.ts` (repo with sha, or path; string names in `use`; bad entries skipped). Verify with parser tests covering repo, path, and malformed entries.
- [x] 1.2 In `lifecycle-actions.ts`, keep `presets[]` (`{ name, hooks }` or `{ name, error: { issues, fix } }`) on `ok`, and map a failure whose codes all start with `preset_` to `preset-error` with the CLI's messages, fix, and the `presets:` key line. Mirror the types in `frontend/src/lib/types/api.ts`. Verify with normalizer tests using the JSON shapes recorded from the 2.4.0 CLI.

## 2. Client state

- [x] 2.1 Extend `getLifecycleSectionState` (project and preset hooks in `list`; `empty` only without any action; new `preset-error` kind) and add `getPresetProblems`. Verify with unit tests.
- [x] 2.2 Count preset actions in the Dashboard summary and add the `preset-problem` warning notice opening the Presets card. Add `presets` to the outline's item cards. Verify with `projectSetupSummaryCore` and outline tests.

## 3. Project Setup UI

- [x] 3.1 Add the Presets card before AI Context. It needs the header summary and badge, a docs line to the Presets guide and its combine section, the linked collections with the default marked, the combine and team lines, the not-set how-to, and the problems callout. Hide it for pointer projects. Verify with a source test.
- [x] 3.2 Render preset actions in Lifecycle Actions under each preset's name and count them in the badge. Show the `preset-error` callout with the "Unknown" badge. Verify with a source test.
- [x] 3.3 Add the Workflow Schema note naming the default preset when presets are linked. Verify with a source test.
- [x] 3.4 Add the messages in all seven locales, with no literal braces, and the two docs URLs. Verify with the locale and docs link tests.

## 4. Tool reference pin

- [x] 4.1 Re-pin the tool reference to OpenSpec v2.4.1 (the latest release) with `scripts/update-tool-reference.mjs`, after reviewing the dry-run diff. Update the tests that name the pin and README's "tested with" line. Verify that `npm test` passes and the diff shows no tool or scope change, or stop and report if it does.

## 5. Verification

- [x] 5.1 Run `npm test` and `npm run typecheck` (from the repo root) and `openspec validate --all --strict`; all pass.

## 6. What the default preset adds to the item cards

- [x] 6.1 Add `readPresetContext` (`openspec instructions create --json`: `{ preset, context }` or unavailable) and the `/api/preset-context` route, mirrored in the frontend types and API client. Verify with normalizer tests using the recorded 2.4.0 shapes, and an API client test.
- [x] 6.2 Add `splitPresetContext(merged, own)` and load the preset context in Project Setup only for a non-pointer config with presets, again on each refresh. Verify with unit and source tests.
- [x] 6.3 Show the preset's context in AI Context, and the "In preset" badge and note in Artifact Rules and Workflow Schema. Add the messages in all seven locales. Verify with source and locale tests.
- [x] 6.4 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; all pass.

## Workflow follow-up

- Ask the operator to check Project Setup in the browser with and without presets. A local preset collection in a scratch project works for this. vite --watch is running; do not run `npm run build`.
- Archive the change and commit it together after the operator approves.
