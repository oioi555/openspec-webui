## RENAMED Requirements

- FROM: `### Requirement: Explorer Pane renders collapsible sections`
- TO: `### Requirement: Explorer Pane renders its change sections`

## MODIFIED Requirements

### Requirement: Explorer Pane renders its change sections
The system SHALL render an Explorer Pane between the Activity Bar and the Main Viewer, using the `ExplorerSection` component for each of its two default sections (ACTIVE CHANGES, ARCHIVE), passing its props (including `emptyMessage`) and rendering section content via slots. Each section header SHALL render a `Date` / `Name` sort control. Each list item SHALL use `ExplorerSectionItem`, and `ExplorerPane.svelte` SHALL keep no inline section header markup.

#### Scenario: Explorer Pane uses ExplorerSection for ACTIVE CHANGES
- **WHEN** the Explorer Pane renders the ACTIVE CHANGES section
- **THEN** it renders an always-open ExplorerSection with `title="Active Changes"` and `count` from the active changes store
- **AND** the section header icon is shown by the ExplorerSection component
- **AND** the `headerExtra` slot includes the CommandShortcutBar when workspace commands exist
- **AND** the section header includes a sort control with `Date` and `Name` options
- **AND** the section passes `emptyMessage="No active changes"` to ExplorerSection
- **AND** the ExplorerSection internally reuses its section header icon as the empty icon
- **AND** the default slot renders `ExplorerSectionItem` components for each active change
- **AND** each `ExplorerSectionItem` shows a compact second line with Calendar+date, FileText+delta count, CircleCheckBig+task progress, and a narrow progress bar

#### Scenario: Explorer list items have no leading icons
- **WHEN** any Explorer section renders its list items
- **THEN** no leading per-item icon is rendered on the first line
- **AND** each `ExplorerSectionItem` internally uses `ItemContextMenu` for context menu actions and handles click interactions
- **AND** `ExplorerPane.svelte` has no inline section header markup outside of `ExplorerSection` usage
- **AND** each section passes its title, item count, focused state, and header icon as props

#### Scenario: Explorer Pane uses ExplorerSection for ARCHIVE
- **WHEN** the Explorer Pane renders the ARCHIVE section
- **THEN** it renders an always-open ExplorerSection with `title="Archive"` and `count` from the archived changes store
- **AND** the section header icon is shown by the ExplorerSection component
- **AND** the section header includes a sort control with `Date` and `Name` options
- **AND** the section passes `emptyMessage="No archived changes"` to ExplorerSection
- **AND** the ExplorerSection internally reuses its section header icon as the empty icon
- **AND** the default slot renders `ExplorerSectionItem` components for each archived change
- **AND** each archived change name has the date prefix stripped in the visible label while preserving the full name in the tooltip
- **AND** each `ExplorerSectionItem` shows a compact second line with Calendar+date, FileText+delta count, CircleCheckBig+task progress, with no progress bar

#### Scenario: Explorer Pane uses ExplorerSection for SPECS
- **WHEN** the Explorer Pane renders its default section group
- **THEN** it renders only the ACTIVE CHANGES and ARCHIVE sections, with no SPECS ExplorerSection
- **AND** specs are browsed in the dedicated Specs panel instead

#### Scenario: Explorer sorting uses shared sorting base
- **WHEN** an explorer section sorts items by Date or Name
- **THEN** the ordering behavior is provided by the shared sorting base used by dashboard sorting
- **AND** the ACTIVE CHANGES and ARCHIVE sections still default to Date sorting

### Requirement: Default Explorer sections use flush list layout
The Explorer Pane default section group SHALL render Active Changes and Archive as adjacent flush full-width list sections instead of separated rounded card containers, without large outer padding or large inter-section gaps, so list items gain horizontal space like Search and Validation rows. Each section SHALL keep its existing header controls and item behavior. Section boundaries and programmatic section focus SHALL stay visually clear without a card-wide rounded focus ring.

#### Scenario: Default Explorer uses adjacent full-width sections
- **WHEN** the Explorer Pane displays the default Active Changes and Archive group
- **THEN** the sections render as a contiguous flush list surface rather than as separated rounded cards
- **AND** there is no large vertical gap between adjacent section containers
- **AND** list rows can use the available Explorer Pane width without extra card-stack inset padding
- **AND** Explorer list items gain horizontal space comparable to Search and Validation panel rows

#### Scenario: Section controls remain available in flush layout
- **WHEN** the default Explorer section group is rendered in the flush layout
- **THEN** each section header still displays its title, icon, and count, with no chevron or collapse control
- **AND** each section keeps its existing empty-state behavior
- **AND** Active Changes and Archive still display their sort controls where currently supported
- **AND** Active Changes still displays workspace command shortcuts when available

#### Scenario: Flush layout preserves section wayfinding
- **WHEN** both default Explorer sections are shown next to each other
- **THEN** section headers and separators make the boundary between Active Changes and Archive visually clear
- **AND** the boundary may use full-width header styling, separators, or an equivalent flush-list-friendly treatment
- **AND** a programmatically focused section has a visible focused state suitable for a flush list layout
- **AND** that focused state does not require a card-wide rounded focus ring

#### Scenario: Existing item behavior is unchanged
- **WHEN** the operator selects, previews, confirms, or opens the context menu for an Active Changes or Archive row
- **THEN** the row behavior matches the existing Explorer item behavior
- **AND** inline validation icons, date/spec/task metadata, progress display, and archived-change display names remain unchanged

#### Scenario: Search and Validation panels are not redesigned
- **WHEN** the Explorer Pane switches to Search, Validation, or Specs mode
- **THEN** those dedicated panels retain their existing header and list structure
- **AND** the default-section flush layout changes do not introduce additional card wrappers or spacing into those panels

## ADDED Requirements

### Requirement: Active Changes and Archive stay expanded
The ACTIVE CHANGES and ARCHIVE sections SHALL always be expanded. Their headers SHALL offer no control that collapses them, and clicking a header SHALL NOT hide its items. The browser SHALL NOT save a collapsed state for these sections, and a collapsed state saved by an earlier version SHALL be ignored.

#### Scenario: Header has no collapse control
- **WHEN** the Explorer Pane renders the default section group
- **THEN** neither section header shows a chevron or a collapse button
- **AND** clicking either section header leaves its items visible

#### Scenario: Both default sections start expanded
- **WHEN** the Explorer Pane renders the default section group
- **THEN** the ACTIVE CHANGES and ARCHIVE sections are both expanded

#### Scenario: Other panels do not affect the sections
- **WHEN** the operator switches to the Projects, Specs, Search, or Validation panel, reloads the page, and the Explorer Pane shows the default section group again
- **THEN** the ACTIVE CHANGES and ARCHIVE sections are both expanded

#### Scenario: Old saved state is ignored
- **WHEN** the browser holds a layout saved by an earlier version that marks ACTIVE CHANGES or ARCHIVE as collapsed
- **THEN** both sections still render expanded
- **AND** the other saved layout values, such as the Explorer width, still apply

### Requirement: Activity Bar selection focuses an Explorer panel or section
The system SHALL synchronize Activity Bar selection with the Explorer Pane: Home SHALL show the default section group and focus ACTIVE CHANGES, Archive SHALL show the default section group and focus ARCHIVE, and Projects, Specs, Search, and Validate SHALL show the Projects, Specs, Search, and Validation panels. No preset SHALL collapse ACTIVE CHANGES or ARCHIVE.

#### Scenario: Home preset expands active changes browsing
- **WHEN** the operator clicks the Home icon in the Activity Bar
- **THEN** the ACTIVE CHANGES section is expanded and focused
- **AND** the ARCHIVE section is expanded below it

#### Scenario: Archive preset expands archive browsing
- **WHEN** the operator clicks the Archive icon in the Activity Bar
- **THEN** the ARCHIVE section is focused and its header scrolls to the top of the Explorer Pane
- **AND** the ACTIVE CHANGES section stays expanded above it

#### Scenario: Projects preset shows Projects panel
- **WHEN** the operator clicks the Projects icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Projects panel

#### Scenario: Specs preset expands only spec browsing
- **WHEN** the operator clicks the Specs icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Specs panel

#### Scenario: Search preset shows Search panel
- **WHEN** the operator clicks the Search icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Search panel

#### Scenario: Validate preset shows Validation panel
- **WHEN** the operator clicks the Validate icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Validation panel

#### Scenario: Opening a tab does not switch panels
- **WHEN** a spec tab or a change tab becomes active while the Projects, Specs, Search, or Validation panel is shown
- **THEN** the Explorer Pane keeps showing that panel
- **AND** a spec tab becoming active while the default section group is shown does not switch to the Specs panel

#### Scenario: Switching projects keeps the Projects panel
- **WHEN** the operator switches projects from the Projects panel and the Main Viewer returns to the Dashboard
- **THEN** the Explorer Pane keeps showing the Projects panel

#### Scenario: Activity Bar can restore a collapsed pane
- **WHEN** the Explorer Pane is collapsed and the operator clicks the Home icon in the Activity Bar
- **THEN** the Explorer Pane expands back to its previous width
- **AND** the ACTIVE CHANGES section is expanded

### Requirement: Focused section headers scroll into view
The system SHALL scroll the focused explorer section header to the top of the explorer pane when the `focusedSection` state changes programmatically. This SHALL apply when focus is triggered by dashboard card clicks, dashboard summary card clicks, and activity bar preset selection. The scroll SHALL use smooth behavior and align the header to the top of the scroll area (`block: 'start'`). The scroll SHALL be deferred until after the panel's DOM update completes.

#### Scenario: Dashboard card click scrolls section header into view
- **WHEN** the operator clicks a dashboard card that calls `focusSection()` for a specific section
- **THEN** the section header scrolls smoothly to the top of the explorer pane

#### Scenario: Activity bar preset click scrolls section header into view
- **WHEN** the operator clicks an activity bar button that calls `setActivityPreset()`
- **THEN** the target section header scrolls smoothly to the top of the explorer pane

#### Scenario: Dashboard summary card scrolls section header into view
- **WHEN** the operator clicks a dashboard summary card that calls `setActivityPreset()`
- **THEN** the target section header scrolls smoothly to the top of the explorer pane

#### Scenario: Section already visible does not disrupt
- **WHEN** the focused section header is already at or near the top of the explorer pane
- **THEN** the scroll call is a no-op or produces minimal visual movement
- **AND** no layout shift or flicker occurs

## REMOVED Requirements

### Requirement: Explorer sections are collapsible
**Reason**: ACTIVE CHANGES and ARCHIVE are always expanded; the default group no longer has sections to collapse.
**Migration**: Replaced by "Active Changes and Archive stay expanded".

### Requirement: Activity Bar selection applies explorer focus presets
**Reason**: Presets no longer collapse sections, and manual section toggles no longer exist.
**Migration**: Replaced by "Activity Bar selection focuses an Explorer panel or section".

### Requirement: Explorer section headers scroll into view on programmatic focus
**Reason**: Sections no longer expand on focus, and headers have no toggle to scroll from.
**Migration**: Replaced by "Focused section headers scroll into view".
