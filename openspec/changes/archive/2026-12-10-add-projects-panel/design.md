# Design

## Context

See proposal.md for motivation. Facts that shape the approach:

- The server parses only projects that have a session. A project-scoped request with `X-Project-Id` creates a session for that project: a full parse plus a file watcher, kept even at `refCount = 0` (`multi-project-sessions`). Reading every project's progress through the existing API would open and keep a full session per project.
- `/api/project-version-status` already serves a registry-wide, per-project result without sessions, and the per-project update status the Projects rows need comes from it.
- `WebSocketManager.broadcast` already sends a message to every client, whatever project the client is bound to.
- The Activity Bar is a full-height 48px column with its Explorer toggle at the bottom. The tab bar and the Outline Panel header are both 48px (`h-12`). The Explorer Pane has no 48px header, and its footer holds the current-project card that opens the Project Selector dialog.
- `layoutStore.syncActivityPreset` moves the Explorer back to Home or Archive whenever the active tab changes, except for the Specs, Search, and Validate presets. Switching projects resets the tabs to the Dashboard.
- The Outline Panel's related section is one slot per tab, published by the view as `{ entries, related }`.

## Goals / Non-Goals

**Goals:**
- Progress for every registered project stays live without opening project sessions.
- The Projects panel takes over every Project Selector feature, so the dialog can be deleted outright.
- The top band is built from the existing columns, so the Explorer's resizing and collapsing keep working unchanged.

**Non-Goals:**
- Running validation for projects other than the active one.
- Progress for Stores that are not registered WebUI projects.
- Changing the project registry file, session lifecycle, or Store discovery commands.
- A keyboard project switcher.

## Decisions

### Summaries come from a session-free service with per-project watchers

A new `src/server/project-summaries.ts` service keeps a summary per registered project. For each project it runs one chokidar watcher on `<root>/openspec` whose `ignored` function drops everything outside `changes/` and everything under `changes/archive/`, so archived changes and main specs never trigger work. Events for a project start a short settle timer (about 300 ms); when it fires, the service recomputes that project's summary and broadcasts only if the summary changed.

The service takes its dependencies (`listProjects`, `summarize`, `createWatcher`, `onUpdate`, timers) as parameters so tests can drive it without the filesystem.

Alternatives:
- Request each project with `X-Project-Id`. Rejected: it creates and retains a full session and watcher for every project.
- Poll every few seconds. Rejected: progress lags, and every project is re-read for nothing.
- Reuse the session watchers. Rejected: projects that no client is bound to have no session.

### Summaries reuse the change parser

`parseChanges` gains an `includeArchived` option (default `true`). The summary is built from `parseChanges(openspecPath, { includeArchived: false })`:
- active change count
- summed `taskProgress`
- newest `lastModified`
- `available: false` when the directory cannot be read

This keeps "tasks done" and "latest activity" identical to what the Dashboard and Explorer already show. A leaner tasks-only reader was rejected because progress would then have two definitions.

### Full summary list over WebSocket, the API for the first load

The service broadcasts `{ type: 'projects:summaries', summaries }` with the full list, through `wsManager.broadcast`. The list is a few numbers per project, so a full replacement keeps the client trivially consistent with no merge logic.

`GET /api/project-summaries` waits for the first computation and returns the same list. The client fetches it:
- at start-up
- on every `connection:init`, which covers updates missed while disconnected
- when the Projects panel mounts

### Registry changes reconcile through a hook

`registerApiRoutes` gets an `onProjectsChanged` callback that the add and remove routes call after the registry is updated. `index.ts` wires it to `summaryService.syncProjects()`, which:
- starts watchers and computes summaries for new projects
- closes watchers and drops summaries for removed projects
- broadcasts the result

The server's `close()` closes every summary watcher. Re-activating an existing project does not change the set, so it needs no hook.

### The Projects panel is an Explorer preset like Specs, Search, and Validate

`ActivityPreset` and `ExplorerSection` gain `projects`, and `syncActivityPreset` treats it as sticky like `specs`, `search`, and `validate`. When the Main Viewer returns to the Dashboard after a switch, the panel stays open. The persisted section state gains a `projects` key, and older stored layouts fall back to its default.

The panel lives in `explorer-section/projects-explorer-section.svelte`:
- Header: title, count, `ExplorerSortControl`, and an add button.
- List: inside a `ScrollArea`, followed by the guidance block, which holds an explanation, the two Store links, and the discovery-unavailable notice.
- Store discovery is refreshed when the panel mounts, as the dialog did when it opened.

Rows come from a pure `projectsPanelCore.ts`, so the logic is unit-testable:
- `mergeUnifiedProjectList` output
- summaries keyed by project id
- the project version status keyed by path
- the sort mode

Sorting by name uses the row label. Sorting by date uses the summary's `lastActivity`, the newest of the active changes' modification times and the archive dates in archive directory names (their mtimes are reset by a clone); each row shows it. Rows without activity follow in name order. The order never depends on `lastOpenedAt`, so switching does not reorder rows.

Removal is a context-menu item. It turns the row into an inline confirm strip with Remove and Cancel, which fits a narrow panel where a dialog row's side-by-side buttons do not.

### The top band is two adjacent 48px cells

The layout is not restructured:
- The Activity Bar gets a 48px top cell holding the Explorer toggle, or the app icon when no project is active, with the tab bar's background and bottom border.
- The Explorer Pane gets a 48px header with the same styling.
- The Activity Bar's right border starts below the cell, so the cell and the header read as one band.

When the Explorer collapses, only the cell remains and it meets the tab bar. The narrow drawer renders the same Explorer Pane, so its header sits at the drawer's top beside the cell.

The header's progress uses the active project's `stats` and `activeChanges`, which the bound session already keeps live. Choosing the header calls `setActivityPreset('projects')`.

### Project Setup is a related kind rendered from the stores

The Dashboard publishes `related: { kind: 'project-status' }`, with no payload. The Outline Panel renders a `ProjectStatusSection` that reads the existing stores directly:
- `projectVersionStatusStore`, matched by the active project's path; its `skillsScope` tells shared skills from the project's own
- `commandPreferencesStore.availability.integrations`
- the Store relationship from `storeHelpers`

Row actions reuse the existing navigation: `tabStore.openSettings` with the `versions` or `tools` section. The `projects` related kind, `ProjectListEntry`, and `projectListEntries` are removed.

### The dialog and its overlay state are deleted

The following are removed:
- `ProjectSelector.svelte` and its test
- the `'project-selector'` overlay value
- the overlay-closing branch in `projectSync`

The Dashboard header button and the current-project header open the Projects preset instead. The Dashboard's Store routing already binds or adds projects directly, so it does not change.

## Risks / Trade-offs

- [Many registered projects mean many watchers] → Each watcher covers only `openspec/changes` without the archive, which is a handful of directories, and is closed when its project is removed.
- [The bound project is watched twice, by its session and by the summary watcher] → Both watchers are small; sharing them would couple the summary service to the session lifecycle.
- [Bursts of events during `openspec archive`] → The per-project settle timer coalesces them, and unchanged summaries are not broadcast.
- [A missed watcher event leaves a stale row, for example on network filesystems] → Clients refetch on reconnect and whenever the Projects panel mounts.
- [Operators used to the dialog look for it] → Both former entry points, the Dashboard header button and the current-project header, now open the Projects panel.
- [A project directory deleted while registered] → Its summary turns unavailable and the watcher error is logged without crashing the server.

## Migration Plan

There is no data migration. Persisted layouts without a `projects` section key fall back to the default. Rollback means reverting the commit, because the registry and API contracts the rest of the UI uses are unchanged.
