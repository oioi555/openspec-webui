# Tasks

## 1. Shared pieces

- [x] 1.1 Move the `integrationRows` snippet into `components/project-setup/IntegrationRows.svelte` and the `commandBlock` snippet into `components/shared/CopyCommandBlock.svelte`, and render both from `SettingsView.svelte` with no visible change. Verify with `npm run typecheck` and the existing Settings tests, moving their row and command-block assertions to the new components.

## 2. Skills & Tools in Project Setup

- [x] 2.1 Add `components/project-setup/SkillsAndTools.svelte` with the moved Tools state, in this order:
  - the skill status line from `deriveSkillsStatus`, with `openspec update` for outdated shared skills and `openspec update <path>` for outdated own skills;
  - the zero-detection warning;
  - the This machine and This repository groups with the `skillsScope` line;
  - the change-the-setup commands and a refresh control.

  Add `FIXED_LABELS.common.skillsAndTools` and the status messages in all seven locales. Verify with source tests for each skill status case, the groups, and the commands.
- [x] 2.2 Render Skills & Tools first in `ProjectSetup.svelte`, then Store, then the planning context. Add `PROJECT_SETUP_OUTLINE_IDS.skillsAndTools` and list it first in `projectSetupOutlineEntries`. Verify with outline unit tests and a view source test for the order.

## 3. Settings trimmed to this machine

- [x] 3.1 Reduce the Settings Tools section:
  - keep the header, the This machine group, and the empty state;
  - replace the repository group and the commands with a button that opens Project Setup at Skills & Tools;
  - reword `settings_tools_description` for machine-wide skills in all seven locales.

  Verify with Settings source tests that the section has no repository group, no `skillsScope` line, and no init command, and that it has the Project Setup button.
- [x] 3.2 Move the artifact-language guidance to the non-pointer AI Context section in `PlanningContextSections.svelte`. Drop the help tooltip from the Settings artifact-language block and reword its description to point to Project Setup, keeping the new-project `openspec init --language` example. Verify with source tests on both files and the locale render test in `settingsTab.test.ts`.

## 4. Outline Panel rows

- [x] 4.1 Point the skills and tools rows of `ProjectStatusSection.svelte` at Project Setup's Skills & Tools section, closing the narrow overlay as before. Verify with the Outline Panel test.

## 5. Integration

- [x] 5.1 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass.

## 6. Machine-shared versus project-specific

- [x] 6.1 Add `projectSkillsMode` to `toolsGuidance.ts` and render Skills & Tools by mode: machine-shared shows a badge, the version, and a link to Settings Tools or Versions without listing rows; project-specific shows the repository rows, its own update, and its commands; nothing detected shows the warning and `openspec init`. Move the add-tool picker into `AddToolCommand.svelte`. Verify with unit tests for the mode and source tests for each branch.
- [x] 6.2 Offer adding a tool to the machine-shared skills in Settings Tools when the active project uses them. Verify with a Settings source test.
- [x] 6.3 Reword the skills messages in all seven locales to "machine-shared" and "project-specific", name `.agents` rows after the folder, and drop `project_setup_skills_update_shared` and the unused repository-group keys. Verify with the locale tests and `npm test`, `npm run typecheck`, and `openspec validate --all --strict`.
- [x] 6.4 Add a collapsed comparison of the two kinds and the steps under each switch command, in all seven locales. Verify with a source test and the locale test.
- [x] 6.5 Split AI Context, Artifact Rules, Workflow Schema, and Lifecycle Actions into cards of their own, each with a status badge, its official docs link (`openspecDocs.ts`), and a how-to line when not set; list them at outline level 1. Verify with source tests, the outline test, and the docs link test.

## Workflow follow-up

- Ask the operator to check Project Setup's Skills & Tools and the trimmed Settings Tools section in the browser (vite --watch is running; do not run `npm run build`).
- Archive the change and commit it together after the operator approves.
