# timeline-view Specification

## Purpose

Shows the history of a project on a time axis, so operators can see when specs first appeared and changed, and in which order changes were started and finished.

## Requirements

### Requirement: Timeline is a main tab for the active project
The system SHALL offer a Timeline main tab, titled with the fixed label `Timeline` in every locale, that shows the active project. When the active project changes, a Timeline tab that stays open SHALL show the new project. With no active project, or when the project has no changes, the tab SHALL show an empty state instead of an axis.

#### Scenario: Open the Timeline
- **GIVEN** the active project has archived changes
- **WHEN** the operator opens the Timeline
- **THEN** a tab titled `Timeline` shows the project's history on a time axis

#### Scenario: Project switch
- **GIVEN** the Timeline tab stays open while the operator activates another project
- **THEN** the Timeline shows only specs and changes of the newly active project

#### Scenario: Nothing to show
- **WHEN** the operator opens the Timeline of a project that has no active and no archived changes
- **THEN** the tab shows an empty state line and no axis

### Requirement: Timeline has a Specs mode and a Changes mode
The Timeline SHALL offer two modes, `Specs` and `Changes`, and SHALL start in `Specs`. The chosen mode SHALL be kept while the tab stays open, including when the operator visits another tab and returns.

#### Scenario: First view
- **WHEN** the operator opens the Timeline
- **THEN** the `Specs` mode is shown

#### Scenario: Close and open again
- **GIVEN** the operator switched the Timeline to `Changes` and went to another tab
- **WHEN** the Timeline tab is closed in any way, also by closing the other or all tabs, and opened again
- **THEN** it starts in `Specs`

#### Scenario: Return to the tab
- **GIVEN** the operator switched the Timeline to `Changes`
- **WHEN** the operator opens a change from it and then returns to the Timeline tab
- **THEN** the `Changes` mode is still shown

### Requirement: Time runs from left to right up to today
The Timeline SHALL draw a horizontal time axis from the earliest date in the current mode to today, label it with months and years, and mark today. A date later than today SHALL extend the axis. When a mode is first shown, today SHALL be in view. The axis labels SHALL stay visible while the operator scrolls down.

#### Scenario: Axis range
- **GIVEN** the earliest date in the current mode is 2026-04-01 and today is 2027-01-01
- **WHEN** the axis is drawn
- **THEN** it starts in April 2026 and ends at January 2027
- **AND** today is marked

#### Scenario: Long history
- **GIVEN** the axis is wider than the tab
- **WHEN** the operator opens the Timeline
- **THEN** the part that contains today is in view
- **AND** scrolling left shows earlier dates

### Requirement: The axis scale can be months or days
The Timeline SHALL let the operator switch the axis between a `Month` and a `Day` scale. `Specs` SHALL start with `Month` and `Changes` with `Day`. The `Month` scale SHALL fit the whole history into the view as long as its months stay readable. Each mode SHALL keep its own scale while the tab stays open. Switching the scale SHALL keep today in view when it was in view, and otherwise the dates at the centre of the view.

#### Scenario: Whole history at a glance
- **GIVEN** the project has ten months of history and the view has room for ten readable months
- **WHEN** the operator opens the Timeline
- **THEN** all ten months are visible without scrolling sideways

#### Scenario: Scales per mode
- **GIVEN** the operator set `Specs` to `Day`
- **WHEN** the operator switches to `Changes`, sets it to `Month`, and returns to `Specs`
- **THEN** `Specs` still uses `Day`

#### Scenario: Zoom keeps the place
- **GIVEN** the `Day` scale shows August 2026 and today is out of view
- **WHEN** the operator switches to `Month`
- **THEN** August 2026 is in view

#### Scenario: Zoom keeps today
- **GIVEN** the `Month` scale shows the whole history including today
- **WHEN** the operator switches to `Day`
- **THEN** today is still in view

### Requirement: Row names stay visible
Each row SHALL start with its name, and the names SHALL stay visible while the operator scrolls the axis sideways. A name that does not fit SHALL be shortened and available in full on hover. Archived change names SHALL be shown without their date prefix.

#### Scenario: Scroll sideways
- **WHEN** the operator scrolls the axis to earlier dates
- **THEN** every visible row still shows its name

### Requirement: Specs mode shows when each spec appeared and changed
In `Specs` mode, the Timeline SHALL show one row for each main spec that an archived change has a delta for, by exact capability path. Each row SHALL have a line from its first archive date to today, a distinct marker where the spec first appeared, and a marker in each later month or day, depending on the scale, in which changes were archived.

#### Scenario: Spec history on the axis
- **GIVEN** archived changes touched `git-status` on 2026-12-10, 2026-12-14, and 2026-12-29
- **WHEN** `Specs` uses the `Day` scale
- **THEN** the `git-status` row has the first-appearance marker on 2026-12-10 and markers on 2026-12-14 and 2026-12-29
- **AND** its line runs from 2026-12-10 to today

#### Scenario: Several changes in one step
- **GIVEN** three archived changes touched a spec in the same month
- **WHEN** `Specs` uses the `Month` scale
- **THEN** that month has one marker that shows the number 3

#### Scenario: Nested capability paths
- **GIVEN** an archived change has a delta only for `identity/user-auth`
- **WHEN** the operator views `Specs`
- **THEN** the change is marked on the `identity/user-auth` row and not on a `user-auth` row

### Requirement: Changes mode shows when each change started and finished
In `Changes` mode, the Timeline SHALL show one row per change with a bar from its created date through its archive date, both days included. The bar of an active change SHALL run to today and look different from archived ones. Each row SHALL also state its dates as text.

#### Scenario: Change that took two days
- **GIVEN** `2026-12-10-add-projects-panel` was created on 2026-12-09
- **WHEN** `Changes` uses the `Day` scale
- **THEN** its bar covers 2026-12-09 and 2026-12-10

#### Scenario: Started and finished on one day
- **GIVEN** a change was created and archived on 2026-12-14
- **WHEN** `Changes` uses the `Month` scale
- **THEN** its bar is still wide enough to see and choose

#### Scenario: Active change
- **GIVEN** an active change was created on 2026-12-30 and today is 2027-01-01
- **WHEN** the operator views `Changes`
- **THEN** its bar runs from 2026-12-30 to today and can be told from an archived bar without relying on colour alone

### Requirement: Rows can be sorted by date or name
Each mode SHALL have the same `Date` / `Name` sort control as the Explorer sections, above the names. `Date` SHALL be the default: specs in the order they first appeared, oldest first, and changes newest first, with active changes before the archived ones in the `Date` order of the ARCHIVE section. `Name` SHALL sort specs by path and changes by name without the date prefix. Choosing an order SHALL show the first row, and its bar in `Changes`.

#### Scenario: Specs by date
- **GIVEN** `search` first appeared on 2026-04-01 and `git-status` on 2026-12-10
- **WHEN** `Specs` is sorted by `Date`
- **THEN** `search` is listed above `git-status`

#### Scenario: Changes by date
- **WHEN** `Changes` is sorted by `Date`
- **THEN** active changes are on top, followed by the archived changes, newest archive date first

#### Scenario: Changes by name
- **WHEN** the operator switches `Changes` to `Name`
- **THEN** the changes are listed alphabetically by their names without the date prefix
- **AND** the first row is on top with its bar in view

### Requirement: The Timeline remembers its sorting
The browser SHALL remember the sort choice of each Timeline mode separately, as it does for the other sort controls, and SHALL restore it after a reload and after switching projects.

#### Scenario: Reload
- **GIVEN** the operator sorted `Changes` by `Name`
- **WHEN** the operator reloads the page and opens the Timeline
- **THEN** `Changes` is still sorted by `Name`
- **AND** `Specs` still uses its own choice

### Requirement: The axis can be dragged sideways
Pressing the primary mouse button on the axis or the rows beside the names and moving SHALL scroll the dates along with the pointer, also when the press starts on a marker or a bar. Ending such a drag SHALL NOT open anything. A press without noticeable movement SHALL still count as a click. The rows SHALL NOT scroll up or down while dragging.

#### Scenario: Drag to earlier dates
- **GIVEN** the axis is wider than the view
- **WHEN** the operator presses on an empty part of a row and moves the mouse 200 pixels to the right
- **THEN** the view has moved 200 pixels towards earlier dates

#### Scenario: Drag that starts on a bar
- **WHEN** the operator presses on a bar, moves the mouse, and releases it
- **THEN** the dates have moved
- **AND** the change is not opened

#### Scenario: Click on a bar
- **WHEN** the operator presses and releases the mouse on a bar without moving it
- **THEN** the change opens

### Requirement: The outline lists the months of the Timeline
The Timeline SHALL supply outline entries for the groups of its rows, each with the number of rows. Sorted by `Date`, a group SHALL be the month in which specs first appeared or changes were archived, and active changes SHALL be a group of their own. Sorted by `Name`, a group SHALL be a first letter. Choosing an entry SHALL scroll to its first row, below the axis labels, and in `Changes` SHALL bring that row's bar into view. The current entry SHALL follow the scrolling.

#### Scenario: Months of the specs
- **GIVEN** 30 specs first appeared in April 2026
- **WHEN** the operator views `Specs` sorted by `Date`
- **THEN** the outline starts with April 2026 and the number 30

#### Scenario: Jump to a month
- **WHEN** the operator chooses August 2026 in the outline of `Changes` on the `Day` scale
- **THEN** the first change archived in August 2026 is the top row
- **AND** its bar is in view and the entry is marked as current

### Requirement: A change without a usable created date is drawn on its archive date
An archived change without a created date, or with one later than its archive date, SHALL be drawn on its archive date only.

#### Scenario: No created date
- **GIVEN** `2026-04-05-add-a` records no created date
- **WHEN** the operator views `Changes`
- **THEN** its bar covers 2026-04-05 only
- **AND** the row's text shows only the archive date

### Requirement: Timeline entries open their spec or change
Choosing a spec's name SHALL open or focus its Spec tab, and choosing a change's name or bar SHALL open or focus that change. Choosing a spec's marker SHALL open the change with that spec's delta in view. When a marker stands for several changes, it SHALL first list them, in the `Date` order of the ARCHIVE section, so the operator can pick one.

#### Scenario: Marker for one change
- **WHEN** the operator chooses the 2026-12-14 marker of `git-status`, which stands for one change
- **THEN** that change opens with its `git-status` delta in view

#### Scenario: Marker for several changes
- **WHEN** the operator chooses a marker that stands for three changes
- **THEN** the three changes are listed by name and date
- **AND** choosing one opens it with the spec's delta in view

### Requirement: A bar outside the view can be reached from its row
In `Changes` mode, when a visible row's bar lies completely outside the visible dates, the row SHALL show a control at the edge on the bar's side. Choosing it SHALL scroll the bar into view.

#### Scenario: Older change on the day scale
- **GIVEN** the view shows December 2026 and the operator scrolls down to a change archived in April 2026
- **WHEN** the row is shown
- **THEN** it has a control at the left edge
- **AND** choosing it brings the change's bar into view

### Requirement: Timeline follows project changes
The Timeline SHALL reflect the current files after a live refresh without being reopened, and SHALL keep the mode, the scales, the sorting, and the scroll position.

#### Scenario: A change is archived
- **GIVEN** the Timeline shows an active change in `Changes`
- **WHEN** that change is archived
- **THEN** its row moves to the archived changes and its bar ends on the archive date
- **AND** the scroll position is kept

### Requirement: Timeline works by keyboard and screen reader
Every name, marker, bar, and edge control SHALL be reachable and usable by keyboard. Each marker and bar SHALL have a text alternative that names the spec or change and its dates. Lines, markers, and bars SHALL have a contrast of at least 3:1 against the background in the light and the dark theme.

#### Scenario: Keyboard only
- **WHEN** the operator moves through a `Specs` row with the keyboard and presses Enter on a marker
- **THEN** the marker behaves as if it was clicked

#### Scenario: Text alternative
- **WHEN** a screen reader reaches the bar of a change created on 2026-12-09 and archived on 2026-12-10
- **THEN** it announces the change name and both dates
