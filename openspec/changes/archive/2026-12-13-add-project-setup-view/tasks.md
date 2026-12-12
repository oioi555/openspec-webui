# Tasks

## 1. Tab, labels, and Activity Bar

- [x] 1.1 Add the `project-setup` tab type, `FIXED_LABELS.common.projectSetup`, and `tabStore.openProjectSetup({ initialSection })` with its viewer state, mirroring `openSettings`; a direct load of `/project-setup` falls back to the Dashboard. Verify with tab store tests for opening, focusing an existing tab, the section request key, and the fallback.
- [x] 1.2 Add the `FolderCog` Project Setup control above Settings in the Activity Bar, with the `Project Setup` tooltip and a highlight while the tab is active (`ActivityBarActiveSection` gains `'project-setup'`). Verify with Activity Bar tests for order, tooltip, opening without a preset change, and highlight.
- [x] 1.3 Route the new tab type in `MainViewer.svelte` to a placeholder `views/ProjectSetup.svelte` that shows its header (project name, scope note) and the no-project empty state, and add the messages in all seven locales. Verify with a view source test and `npm run typecheck`.

## 2. Shared pieces moved out of the Dashboard

- [x] 2.1 Add `lifecycleActionsCore.ts` with `createLifecycleActionsLoader(fetch, apply)` (stale answers dropped, a failed request mapped to unavailable), and switch the Dashboard's lifecycle fetch to it. Verify with unit tests registered in `scripts/test.mjs`.
- [x] 2.2 Move the Store relationship bar, with its relationship state, dedicated checkout loader, visibility refresh, and open-Store actions, into `components/project-setup/StoreRelationshipLine.svelte` with a `references` mode (`collapsed` or `expanded`). The Dashboard renders it unchanged in place. Verify by moving the existing Store template assertions to the component and keeping `npm test` green.
- [x] 2.3 Move the planning context card body into `components/project-setup/PlanningContextSections.svelte`, keeping the subsection ids, open-in-editor actions, notices, and lifecycle section states. Verify by moving the existing planning context template assertions to the component.

## 3. Project Setup view

- [x] 3.1 Compose `ProjectSetup.svelte`:
  - the header;
  - a Store section (a sentence for a Store root, the shared line with expanded references for a pointer or references, nothing otherwise);
  - the planning context sections;
  - the no-config empty state linking the setup guide.

  Verify with view source tests for each Store case and the empty states.
- [x] 3.2 Add `projectSetupOutlineEntries(...)` (a Store entry first when shown, then the planning context with its shown subsections), register it from the view, scroll to `initialSection` once per request key, and give the tab no related section and the `FolderCog` header icon in `OutlinePanel.svelte`. Verify with outline entry unit tests and an Outline Panel test.

## 4. Dashboard summary

- [x] 4.1 Remove the planning context card, `openDocumentation`, and the Focus section button from the Dashboard, and drop the planning context entries from `dashboardOutlineEntries`. Verify with tests that the Dashboard source no longer renders the card and that the Dashboard outline has no planning context entries.
- [x] 4.2 Add the Project Setup summary line below the Store line: schema, lifecycle action count when known, and a button that opens Project Setup. Add the messages in all seven locales. Verify with Dashboard tests for a parsed config, an unavailable lifecycle lookup, and an invalid config.
- [x] 4.3 Add the problem notices (invalid config, migration needed, legacy `project.md`, invalid lifecycle config), each opening Project Setup at its section, and none for a clean project. Verify with Dashboard tests for each notice's target section and for the clean case.
- [x] 4.4 Retitle `project_status_title` in `ja` (`プロジェクト構成`) and `zh-CN` (`项目配置`). Verify the messages compile in `npm run typecheck`.

## 5. Integration

- [x] 5.1 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass.

## 6. Review follow-up

- [x] 6.1 Give `StoreRelationshipLine` an optional `lead` snippet, rendered first in its row and shown even without a Store relationship, and render the Dashboard's Project Setup summary as that lead, without the chevron, in place of the separate summary card. Verify with Dashboard and component source tests for the single card, the lead button, and no chevron.
- [x] 6.2 For a pointer project, leave the schema out of the summary, and in Project Setup replace AI Context, Artifact Rules, and Workflow Schema with a note naming the Store, keeping Lifecycle Actions, parse errors, and the legacy `project.md`. Update `getShownPlanningSubsections` and `getProjectSetupSummary`, and add the note's messages in all seven locales. Verify with unit tests for both helpers and a component source test.
- [x] 6.3 Make the Store row of the Outline Panel's Project Setup section a button that opens Project Setup at its Store section. Verify with an Outline Panel test.
- [x] 6.4 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass.

## Workflow follow-up

- Ask the operator to check Project Setup and the Dashboard summary in the browser (vite --watch is running; do not run `npm run build`), including a Store pointer project and a project with an invalid config.
- Archive the change and commit it together after the operator approves.
