# project-selector-ui Specification

## Purpose
Project selection, addition, and switching UI components.

## Requirements

### Requirement: Add-project dialog
The web UI SHALL render a dedicated AddProjectDialog component when `layoutStore.overlay` is `'add-project'`. The dialog SHALL prioritize directory browsing, SHALL mark subdirectories that contain an `openspec/` folder, SHALL provide a manual path fallback, and SHALL show a concise initialization hint. Selecting the current directory or submitting a manual path SHALL add and activate that project, and the client SHALL complete a WebSocket `project:bind` flow before treating it as ready.

#### Scenario: Open add-project dialog from empty state
- **WHEN** the operator clicks the primary add-project action from the empty project state
- **THEN** the dedicated add-project dialog opens
- **AND** a directory browser is shown immediately
- **AND** the dialog shows a concise initialization hint with links to OpenSpec installation and `openspec init` setup documentation

#### Scenario: Directory browser marks OpenSpec folders
- **WHEN** the directory browser lists subdirectories
- **THEN** it shows which subdirectories contain an `openspec/` folder

#### Scenario: Browse and add current directory
- **WHEN** the operator navigates directories in the add-project dialog and chooses the currently displayed directory
- **THEN** a POST request is sent to `/api/projects`
- **AND** the client sends WebSocket `project:bind` for the returned project id
- **AND** the selected directory becomes the active project after the `project:bound` response has reinitialized project-scoped data, which follows the completed API add or reactivate step
- **AND** the add-project dialog closes

#### Scenario: Manual path fallback
- **WHEN** the operator expands the manual path section in the add-project dialog and submits a path
- **THEN** a POST request is sent to `/api/projects`
- **AND** the client accepts any non-empty string without absolute-path validation and leaves path validation to the server
- **AND** the client sends WebSocket `project:bind` for the returned project id
- **AND** the selected directory becomes the active project after the `project:bound` response has reinitialized project-scoped data
- **AND** the add-project dialog closes

#### Scenario: Explain missing initialization in AddProjectDialog
- **WHEN** the operator opens the add-project dialog for a directory that does not contain an `openspec/` folder
- **THEN** the dialog explains that the repository must be initialized with `openspec init`
- **AND** the dialog provides a link to the setup documentation

### Requirement: Empty state when no projects
The web UI SHALL display an empty state view in the Main Viewer when no projects are registered. The empty state SHALL explain that OpenSpec must be installed and the target repository must be initialized with `openspec init` before it can be added, SHALL include links to OpenSpec installation and setup documentation, and SHALL provide a button to open the add-project dialog. The empty state SHALL NOT show the Explorer Pane or Dashboard content.

#### Scenario: First startup with no projects
- **WHEN** the application loads and the project registry is empty
- **THEN** the Main Viewer shows an empty state with onboarding guidance, setup links, and an add-project button
- **AND** the Explorer Pane is hidden

#### Scenario: Open setup docs from empty state
- **WHEN** the operator clicks a setup documentation link in the empty state
- **THEN** the browser opens the OpenSpec setup documentation

#### Scenario: Reuse shared OpenSpec docs links in onboarding surfaces
- **WHEN** the empty state or add-project dialog renders OpenSpec documentation links
- **THEN** both surfaces reuse the same shared OpenSpec docs URL constants
- **AND** the install link points to the OpenSpec installation docs
- **AND** the setup link points to the OpenSpec CLI setup docs

#### Scenario: Remove last project
- **WHEN** the operator removes the only registered project
- **THEN** the Main Viewer transitions to the empty state
- **AND** the Explorer Pane is hidden

### Requirement: Project switch loading state
The web UI SHALL display a loading indicator during project switching. The loading indicator SHALL appear immediately when the operator selects a different project or adds/reactivates a project and SHALL disappear only after the new project's data has been fully loaded from the `project:bound`-triggered refresh.

#### Scenario: Loading during switch
- **WHEN** the operator switches to a different project
- **THEN** a loading indicator is shown
- **AND** the indicator disappears when the new project data is loaded

#### Scenario: Loading during initial add
- **WHEN** the operator adds a new project (which becomes active)
- **THEN** a loading indicator is shown during parsing and binding
- **AND** the indicator disappears when the project data is loaded

### Requirement: Project selector shows one unified navigable list
The project selector is the Projects panel in the Explorer Pane. It SHALL render one flat, unified, navigable list from the UNION of WebUI projects and CLI-registered Stores from `openspec store list --json`. A registered Store is an ordinary project root and SHALL appear by default even if not in the WebUI registry. The panel SHALL NOT render any Store-only section, list, sidebar, or `Open Store` action. Selecting a Store row SHALL behave like any project row.

#### Scenario: Store-only registration appears in the unified list
- **WHEN** the CLI reports a registered Store whose canonical normalized root path is not a WebUI project
- **THEN** the Store appears by default as an ordinary row in the Projects panel list
- **AND** no `Registered Stores` section, region, heading, second list, or `Open Store` action is rendered

#### Scenario: Store-only row is selectable like any project
- **WHEN** the operator selects a Store-only row in the unified list
- **THEN** the row activates and binds using the same normal selection/activation/binding flow as any project row
- **AND** the operator does not need a second manual add-project step

#### Scenario: Selector renders one flat list
- **WHEN** the operator opens the Projects panel with both WebUI projects and registered Stores
- **THEN** all rows render in one flat navigable list without a Store-only grouping or heading
- **AND** no `Registered Stores` section, region, heading, second list, Store-only sidebar, or separate `Open Store` row action is rendered

#### Scenario: No project selector dialog
- **WHEN** the operator looks for a way to switch projects
- **THEN** the switch happens in the Projects panel
- **AND** no modal project selector dialog exists

### Requirement: Merge sources by canonical normalized root path
The system SHALL merge WebUI projects and registered Stores by canonical normalized filesystem root path into exactly one row. When a WebUI project and a registered Store share a canonical root, the system SHALL render one row enriched with a `Store` badge and store id. Distinct roots SHALL render as distinct rows. Rows SHALL NOT be filtered out on the basis of Store registration state.

#### Scenario: Duplicate roots collapse to one Store-badged row
- **WHEN** a WebUI project and a registered Store share a canonical normalized root path
- **THEN** the selector renders exactly one row for that root
- **AND** the row shows a `Store` badge and store id

#### Scenario: Distinct roots render as distinct rows
- **WHEN** a WebUI project and a registered Store have different canonical normalized root paths
- **THEN** the selector renders a separate row for each root

#### Scenario: Path normalization matches equivalent roots
- **WHEN** a Store root and a WebUI project path refer to the same directory with different lexical forms (for example trailing separators, symlinks, or case differences)
- **THEN** the canonical normalized paths are equal
- **AND** the two sources merge into a single row

### Requirement: Selector rows express Store relationships without hierarchy
Project rows SHALL express relationships using only official Store concepts and SHALL NOT use master/slave, parent/child, owner, or any other terminology implying hierarchy or Store ownership. Rows SHALL show a `Store` badge for registered Store roots, a concise pointer/planning-destination badge for projects with a declared `store:` pointer, and a `References: N` badge for projects that declare `references:`.

#### Scenario: Store root row shows Store badge
- **WHEN** the selector renders a row whose canonical root path is a registered Store root
- **THEN** the row shows a `Store` badge
- **AND** no parent/child or ownership terminology is used

#### Scenario: Pointer project shows planning-destination badge
- **WHEN** the selector renders a project that declares a `store:` pointer whose resolved root source is `declared`
- **THEN** the row shows a concise pointer badge such as `Points to: <id>`
- **AND** the badge uses pointer terminology rather than hierarchy terminology

#### Scenario: References project shows count badge
- **WHEN** the selector renders a project that declares `references:`
- **THEN** the row shows a `References: N` badge where N is the number of read-only references
- **AND** the references are presented as read-only context

### Requirement: Add-project directory list stays responsive for large folders
The add-project dialog SHALL list subdirectories that contain an `openspec/` folder before the other subdirectories, keeping name order inside each group. It SHALL offer a filter input that narrows the listed subdirectories by a case-insensitive name match without requesting the directory again. It SHALL render at most 200 matching entries at first and SHALL offer a control that reveals the remaining matches. Navigating to another directory SHALL clear the filter and reset the rendered limit.

#### Scenario: OpenSpec folders are listed first
- **WHEN** the displayed directory contains `alpha/`, `beta/` with an `openspec/` folder, and `gamma/`
- **THEN** the list shows `beta` first, followed by `alpha` and `gamma`

#### Scenario: Filter narrows the list
- **WHEN** the operator types `SCRATCH` into the filter while the displayed directory contains `scratchpad/` and `other/`
- **THEN** only `scratchpad` is listed
- **AND** no additional browse request is sent

#### Scenario: Large folder renders a bounded first page
- **WHEN** the displayed directory contains 931 subdirectories
- **THEN** the list renders 200 entries and a control that reveals the remaining 731
- **AND** activating the control renders all 931 entries

#### Scenario: Navigation resets filter and limit
- **WHEN** the operator has typed a filter or revealed all entries and then opens a subdirectory or goes up
- **THEN** the filter is empty and the rendered limit is 200 again

### Requirement: Projects panel shows each project's progress
Each row of a registered project SHALL show the project's number of active changes and its done and total task counts with a progress bar, taken from the live project progress summaries, and SHALL update while the panel is open. Each row SHALL show the date of the project's last activity when there is one. A row whose project is unavailable SHALL say so. Rows of Stores that are not registered projects SHALL show no progress.

#### Scenario: Row shows active changes and task progress
- **GIVEN** a registered project with 2 active changes and 12 of 20 tasks done
- **WHEN** the operator opens the Projects panel
- **THEN** the project's row shows 2 active changes and `12/20` with a progress bar

#### Scenario: Progress moves while the panel is open
- **GIVEN** the Projects panel is open
- **WHEN** a task is checked in another registered project
- **THEN** that project's row shows the new task count without the operator reopening the panel

#### Scenario: Project without active changes
- **WHEN** a registered project has no active changes but has archived changes
- **THEN** its row shows the date of the last activity without a progress bar

#### Scenario: Project without any changes
- **WHEN** a registered project has neither active nor archived changes
- **THEN** its row says that there are no active changes

#### Scenario: Unavailable project
- **WHEN** a registered project's directory cannot be read
- **THEN** its row says that the project is unavailable

#### Scenario: Store-only row shows no progress
- **WHEN** a registered Store is not a WebUI project
- **THEN** its row shows no progress

### Requirement: Projects panel marks projects that need openspec update
Each registered project's row SHALL show an update mark when the per-project version status reports that `openspec update` would change the project's files, and SHALL show no mark when the status is up to date or unknown.

#### Scenario: Project needs update
- **WHEN** the version status reports `update-available` for a registered project
- **THEN** the project's row shows the update mark

#### Scenario: Project is up to date
- **WHEN** the version status reports `up-to-date` or `unknown` for a registered project
- **THEN** the project's row shows no update mark

### Requirement: Projects panel shows which skills each project uses
Each registered project's row SHALL say whether the project uses the shared OpenSpec skills of the machine or its own, and SHALL say nothing when neither was detected.

#### Scenario: Project with its own skills
- **WHEN** a registered project holds OpenSpec skills of its own
- **THEN** its row says that it uses its own skills

#### Scenario: Project using shared skills
- **WHEN** a registered project holds no OpenSpec skills and shared skills are installed on the machine
- **THEN** its row says that it uses shared skills

### Requirement: Projects panel switches projects in one step
Choosing a row other than the active project's SHALL make it the active project without a confirmation step, and choosing the active project's row SHALL do nothing. The active project's row SHALL be marked as current. In the wide layout the panel SHALL stay open after a switch so the operator can switch again with one more choice; in the narrow layout choosing a row SHALL close the Explorer drawer.

#### Scenario: Switch with one choice
- **GIVEN** two registered projects with the first active
- **WHEN** the operator chooses the second project's row
- **THEN** the second project becomes the active project without a confirmation step

#### Scenario: Active row is marked and inert
- **WHEN** the operator chooses the active project's row
- **THEN** the active project stays unchanged
- **AND** the row stays marked as current

#### Scenario: Panel stays open after switching
- **GIVEN** the wide layout with the Projects panel open
- **WHEN** the operator switches to another project
- **THEN** the Explorer Pane keeps showing the Projects panel

### Requirement: Projects panel sorts rows by name or date
The Projects panel header SHALL show the Projects title, the row count, and a `Name` / `Date` sort control defaulting to `Name`. `Name` SHALL order rows by label. `Date` SHALL order rows by their last activity (a change edited or archived), newest first, with rows without activity after them in name order. Switching projects SHALL NOT reorder the rows.

#### Scenario: Default order is by name
- **WHEN** the operator opens the Projects panel
- **THEN** the rows are ordered by label
- **AND** the sort control shows `Name`

#### Scenario: Date order follows activity
- **WHEN** the operator chooses `Date`
- **THEN** the project with the most recent activity comes first

#### Scenario: Switching keeps the order
- **WHEN** the operator switches to another project
- **THEN** the rows keep their positions

### Requirement: Projects panel adds and removes projects
The Projects panel header SHALL offer an add action that opens the Add Project dialog. Each registered project's row SHALL offer a remove action in its context menu that asks for confirmation before removing the project from the WebUI. Rows of Stores that are not registered projects SHALL NOT offer removal. Removing a project SHALL NOT delete any files.

#### Scenario: Add a project from the panel
- **WHEN** the operator activates the panel's add action
- **THEN** the Add Project dialog opens

#### Scenario: Remove a project after confirmation
- **WHEN** the operator chooses remove in a registered project's context menu and confirms
- **THEN** the project is removed from the WebUI list
- **AND** no files are deleted

#### Scenario: Cancel removal
- **WHEN** the operator chooses remove and then cancels the confirmation
- **THEN** the project stays in the list

#### Scenario: Store-only rows cannot be removed
- **WHEN** the operator opens the context menu of a Store row that is not a registered project
- **THEN** no remove action is offered

### Requirement: Projects panel shows official Store documentation links
Below its list, the Projects panel SHALL render a short explanation of what the list contains and visible links to the official current `main` Store guide and Store CLI reference pages, using centralized constants. The WebUI SHALL NOT reproduce or summarize Store concepts, setup, registration, removal, or lifecycle instructions. The links SHALL stay visible whatever the discovery outcome; when discovery is unavailable the panel SHALL also show a non-blocking notice.

#### Scenario: Links render below the list
- **WHEN** the operator opens the Projects panel
- **THEN** below the list the panel visibly renders a link to `https://github.com/Fission-AI/OpenSpec/blob/main/docs/stores-beta/user-guide.md`
- **AND** a link to `https://github.com/Fission-AI/OpenSpec/blob/main/docs/cli.md#stores-standalone-openspec-repos`
- **AND** both links use the shared centralized constants

#### Scenario: Links stay when discovery is empty
- **WHEN** Store discovery reports no Stores
- **THEN** the panel keeps both Store documentation links visible
- **AND** the unified list behavior is unchanged

#### Scenario: Discovery unavailable shows a notice
- **WHEN** Store discovery is unavailable because the CLI is missing or the store list failed
- **THEN** the panel shows a non-blocking notice and keeps both links visible
- **AND** the registered project rows are unaffected

#### Scenario: WebUI does not summarize Store lifecycle instructions
- **WHEN** the Projects panel renders its Store documentation links
- **THEN** the WebUI does not reproduce or summarize Store concepts, setup, registration, removal, or lifecycle instructions

### Requirement: Directory browser stays responsive with slow folders
The server SHALL list the subdirectories of a folder without blocking other requests. It SHALL wait at most one second for the checks that find `openspec/` folders, and SHALL list a subdirectory whose check has not finished by then without the OpenSpec mark.

#### Scenario: One subdirectory answers slowly
- **WHEN** the operator browses a folder in which one subdirectory, such as a network mount, does not answer within one second
- **THEN** all subdirectories are listed after about one second
- **AND** the slow subdirectory has no OpenSpec mark and can still be opened
- **AND** the other subdirectories that contain an `openspec/` folder are marked

#### Scenario: Other requests while a folder is slow
- **WHEN** a folder being listed or checked has not answered yet
- **THEN** the server keeps answering other requests

#### Scenario: Browsing again while a check is unfinished
- **WHEN** the operator browses the same folder again before the slow subdirectory has answered
- **THEN** the server does not start a second check for that subdirectory
