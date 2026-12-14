# Tasks

## 1. Switch steps

- [x] 1.1 In all 7 locales, update `project_setup_skills_to_project_step_2` and `project_setup_skills_to_shared_step_2` to name `openspec/config.yaml` and `skillsScope: project`, and update the source tests that read them.

## 2. Edited machine skills

- [x] 2.1 In `src/server/project-version-status.ts`, parse `globalSkills.changes` into `editedSkillFiles` and `unverifiedSkillFiles` when the notes include `global-skills`. Merge them into `machineSkills.editedFiles` and `machineSkills.unverifiedFiles`, as deduplicated, sorted unions over the successful runs. Add tests for an edited file, an unknown file, a switching preview without the note, and merging across runs.
- [x] 2.2 Mirror the lists in `frontend/src/lib/types/api.ts`, and normalize them in `state/projectVersionStatusCore.ts`, where missing or invalid lists become empty. Add a test.
- [x] 2.3 In `SettingsView.svelte`, show the warning under the machine row: edited paths, then unverified paths, at most 5 each, then "and N more". Add messages in 7 locales and source tests.

## 3. Operation Guidance

- [x] 3.1 Add `operations` to `PLANNING_CONFIG_KEYS` and `keyLines`. Normalize `operations` in `src/parser/project.ts` into `operationGuidance`, keeping `apply` then `archive` with non-empty string lines. Mirror the type on the client. Add parser tests, including dropping an unknown operation.
- [x] 3.2 Add `operationGuidance` after `artifactRules` in `PLANNING_SUBSECTIONS`, `PLANNING_ITEM_CARDS` and `getShownPlanningSubsections` (not for pointer projects), plus `PlanningConfigKey`. Update the outline and planning context tests.
- [x] 3.3 Add the Operation Guidance card to `PlanningContextSections.svelte`. It needs the Signpost icon, status, guidance lists, preset notes, a not-set panel, an editor target and a docs link. Add `OPENSPEC_CONFIG_OPERATIONS_DOCS_URL`, the fixed label, and messages in 7 locales, plus source tests.

## 4. Verify

- [x] 4.1 Run `npm test`, `npm run typecheck` and `openspec validate --all --strict`, and confirm that the vite watch bundle contains the change. Probe the parser against a real 2.4.1 dry run, and against a config with `operations`.
