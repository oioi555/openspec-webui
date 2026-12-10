# Tasks

## 1. Server progress summaries

- [x] 1.1 Add an `includeArchived` option to `parseChanges`, a `summarizeProjectProgress` helper, and the shared `ProjectProgressSummary` types; verify parser tests cover active-only totals, the newest activity time, and an unreadable directory reported as unavailable
- [x] 1.2 Implement the session-free summary service in `src/server/project-summaries.ts` with a per-project watcher that ignores everything outside `changes/` and under `changes/archive/`, a settle timer, broadcast only on change, `syncProjects`, `ready`, and `close`; verify `project-summaries.test.ts` drives it with a fake watcher and timers through start-up, a debounced update, an unchanged summary, ignored paths, add/remove reconciliation, and close
- [x] 1.3 Wire the service into the server: `GET /api/project-summaries`, an `onProjectsChanged` hook called by the add and remove routes, the `projects:summaries` WebSocket message broadcast to every client, and watcher shutdown on close; verify integration tests read summaries without a project header and see an added project's summary

## 2. Frontend summary store and layout state

- [x] 2.1 Add the summaries API call, type re-exports, and a project summaries store with a pure core that loads at start-up, refetches on `connection:init`, and applies `projects:summaries` messages; verify `projectSummariesCore.test.ts` covers normalization and message handling
- [x] 2.2 Add the `projects` Activity preset and Explorer section, keep the preset open across tab changes through a tested sticky-preset helper in `layoutCore`, and give the persisted section state a `projects` default; verify `layoutCore.test.ts` covers the sticky presets and stored layouts without the new key
- [x] 2.3 Remove the `'project-selector'` overlay value and the overlay-closing branch in `projectSync`; verify `projectSync.test.ts` passes without them

## 3. Projects panel

- [x] 3.1 Build the Projects row model in `projectsPanelCore.ts` from the unified project list, the summaries, and the per-project version status, with `Name` and `Date` sorting that ignores `lastOpenedAt`; verify unit tests cover both sort modes, Store-only rows, unavailable projects, the update mark, and an unchanged order after switching
- [x] 3.2 Implement the Projects panel component with its header (title, count, sort control, add button), rows (progress, Store badges, active mark, update mark, switching state), context-menu removal with an inline confirmation, the guidance block (explanation, Store links, discovery-unavailable notice), and a discovery refresh plus summary refetch on mount; render it for the `projects` preset; add its strings to all seven locales; verify `projectsPanel.test.ts` source assertions
- [x] 3.3 Delete the Project Selector dialog and its test and drop it from `AppLayout`; verify no code or test references the dialog or the removed overlay, and the test list in `scripts/test.mjs` is updated

## 4. Top band and Activity Bar

- [x] 4.1 Rework the Activity Bar: the Projects icon first with a separator, the Explorer toggle or the no-project app icon in a 48px top cell styled like the tab bar, Settings left at the bottom, and tooltips for the new controls with strings in all seven locales; verify Activity Bar source-assertion tests and `activityBarController.test.ts`
- [x] 4.2 Replace the Explorer footer with a 48px current-project header that shows the project name and live task progress, joins the Activity Bar cell as one band, opens the Projects panel when chosen, and sits at the top of the narrow drawer; verify source-assertion tests for the header, and update the panel tests that asserted the footer

## 5. Dashboard and Project Setup

- [x] 5.1 Point the Dashboard header button at the Projects panel with the Projects icon and publish the `project-status` related kind; verify `dashboard.test.ts`
- [x] 5.2 Implement Project Setup rows (OpenSpec skills, tools, Store relationship, not-known states) with their actions in a pure `projectStatusCore.ts` and a section component rendered by the Outline Panel, add its strings to all seven locales, and remove the `projects` related kind and its helpers; verify `projectStatusCore.test.ts`, `outlinePanel.test.ts`, and `outlineCore.test.ts`
- [x] 5.3 Update the README feature list for the Projects panel, the top band, and Project Setup; verify it no longer mentions the Project Selector dialog

## 6. Integration checks

- [x] 6.1 Run `npm test` and `npm run typecheck`; verify both pass
- [x] 6.2 Run a temporary server on a spare port against a temporary registry and check `GET /api/project-summaries` and a `projects:summaries` push after checking a task in a fixture project; verify the summary changes without a restart

## Workflow follow-up

- Ask the operator to restart the dev server and check the Projects panel, the top band, and Project Setup in the browser.
- Archive the change and commit it together after the operator approves.
