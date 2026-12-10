# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Selector header shows official Store documentation links
**Reason**: The modal Project Selector is replaced by the Projects panel, whose compact header has no room for links; the links move below the list.
**Migration**: See "Projects panel shows official Store documentation links".
