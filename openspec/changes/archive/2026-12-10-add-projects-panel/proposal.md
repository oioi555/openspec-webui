# Proposal

## Why

Operators who run several OpenSpec projects in parallel must open a modal Project Selector to switch, and they cannot see how far the other projects have progressed. The Dashboard's right-side Projects list made switching faster, but a project list on the right reads as "about this document" rather than "where to go", and the current project's name sits at the bottom of the Explorer while the right panel's toggle sits at the top.

## What Changes

- Add a **Projects panel** to the Explorer Pane, opened from a new Projects icon at the top of the Activity Bar. It lists registered projects and registered Stores in the existing unified list, shows each registered project's live progress (active change count and task progress) and whether `openspec update` would change its files, switches projects in one step, and stays open while the operator switches. Rows sort by name by default, with a `Name` / `Date` sort control.
- The Projects panel takes over everything the Project Selector dialog does: Store badges, adding a Store-only row on selection, the add-project button, removing a project (now from the row's context menu, with confirmation), the discovery-unavailable notice, and the Store documentation links, which move below the list together with a short explanation. **BREAKING** (UI): the Project Selector dialog is removed; the Add Project dialog stays.
- The server keeps a **progress summary for every registered project** without opening a project session, watches each project's active changes, and pushes updates to all connected clients so the Projects panel moves in real time.
- Move the current project out of the Explorer footer into a **top band** that spans the Activity Bar and the Explorer Pane at the tab bar's height: the Explorer toggle on the left, then the current project's name and task progress. Choosing the name opens the Projects panel. With the Explorer collapsed only the toggle remains; with no project the band shows the app icon.
- Replace the Dashboard's right-side Projects list with **Project Setup** for the active project: whether its OpenSpec skills are shared or its own and match the CLI, detected tools, and the Store relationship. Each row opens the place where the operator can act on it.
- The Dashboard header's project button opens the Projects panel instead of the dialog.

## Capabilities

### New Capabilities
- `project-progress-summaries`: Per-project progress summaries for every registered project, computed without project sessions, kept live by watching each project's active changes, and pushed to all connected clients.

### Modified Capabilities
- `project-selector-ui`: The Projects panel replaces the Project Selector dialog; rows add live progress and update status; switching keeps the panel open; adding, removing, sorting, and the Store documentation links move into the panel.
- `explorer-pane`: Adds the Projects preset, replaces the current-project footer with a current-project header in the top band, and updates the panel layout wording that referred to the footer.
- `specs-panel`: The Specs panel sits below the current-project header instead of above the footer.
- `activity-bar`: Adds the Projects icon at the top; the Explorer toggle and the no-project app identity move from the bottom of the bar to the top band.
- `outline-panel`: The Dashboard's related section becomes Project Setup; the Dashboard Projects list is removed.
- `store-discovery`: Discovery feeds the Projects panel, and the Store documentation links render in the panel.
- `store-relationships`: Dashboard Store navigation activates rows in the Projects panel list.
- `project-context`: The layout's top-left area holds the Explorer toggle and the current project instead of the bottom control.
- `project-version-status`: A status request during startup waits for the first check, so the panel's update marks are not lost when the page loads right after a restart; each entry also says whether the project uses shared or its own skills.
- `validation-dashboard-summary`: A run that passed with warnings shows a warning status instead of an all-clear pass.
- `dashboard-version-badge`: The badge sits to the right of the Dashboard header's Projects button.

## Impact

- Server: new progress summary service with per-project watchers, `GET /api/project-summaries`, a new WebSocket message broadcast to every client, and wiring into project add/remove; the change parser gains an option to skip archived changes.
- Frontend: Activity Bar, Explorer Pane, AppLayout, Dashboard, and Outline Panel; new Projects panel component, project summary store, and layout preset; the Project Selector dialog, its overlay state, and its tests are removed.
- Localized UI strings for all supported locales; README feature list.
- No change to project sessions, the project registry format, or Store discovery commands.
