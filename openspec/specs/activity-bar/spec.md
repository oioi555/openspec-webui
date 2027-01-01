# activity-bar Specification

## Purpose
Persistent vertical control strip providing navigation and quick actions.

## Requirements

### Requirement: Activity Bar renders persistent vertical control strip
The system SHALL render a vertical Activity Bar as the leftmost pane of the application layout, fixed at 48px width and visible even when the Explorer Pane is collapsed. Its top control, at the tab bar's height, SHALL depend on whether an active project exists; below it the bar SHALL display navigation icon buttons from the `@lucide/svelte` library in a fixed order. The `decodeName` utility function used in the Activity Bar SHALL be imported from `$lib/utils` instead of being defined locally.

#### Scenario: Activity Bar renders on page load with explorer toggle
- **WHEN** the application loads with an active project
- **THEN** the Activity Bar is visible at 48px width on the left edge
- **AND** it contains icon buttons for Projects, Dashboard, Archive, Specs, Timeline, Search, Validate, Project Setup, and Settings
- **AND** each navigation icon renders at 20px size using `@lucide/svelte`
- **AND** the icon buttons appear in this order: Projects, a visual separator, Dashboard, Archive, Specs, Timeline, a visual separator, Search, and Validate, with Project Setup and then Settings at the bottom
- **AND** the Dashboard control keeps using the LayoutDashboard icon as the visual symbol for the primary landing surface
- **AND** the Project Setup control uses an icon that differs from the Settings gear
- **AND** the top control is an Explorer open/close control rather than a current-project avatar tile

#### Scenario: Activity Bar renders no-project app identity
- **WHEN** the application loads without an active project
- **THEN** the top control renders the shared `app-icon.svg` as a non-navigational app identity marker
- **AND** activating the control does not open project selection or toggle the Explorer Pane

#### Scenario: Activity Bar has fixed width
- **WHEN** the application layout renders
- **THEN** the Activity Bar is 48px wide
- **AND** it remains 48px regardless of Explorer Pane state

### Requirement: Activity Bar icons trigger explorer section or actions
The system SHALL respond to Activity Bar control clicks as each control's scenarios define. When the operator clicks the icon for the currently active explorer preset while its explorer surface is open, the Explorer Pane SHALL toggle between expanded and collapsed in wide layout, or between open and closed drawer states in narrow layout. The highlight SHALL follow the active explorer preset even when the Main Viewer tab does not change, unless Settings, Project Setup, or the Timeline takes it.

#### Scenario: Explorer toggle opens collapsed pane
- **WHEN** the operator activates the top Explorer control while the Explorer Pane is collapsed
- **THEN** the Explorer Pane opens without changing the active explorer preset
- **AND** this applies only when an active project exists

#### Scenario: Explorer toggle closes expanded pane
- **WHEN** the operator activates the top Explorer control while the Explorer Pane is open
- **THEN** the Explorer Pane closes

#### Scenario: Explorer toggle is inert without active project
- **WHEN** the operator activates the top Explorer control while no project is active
- **THEN** no explorer or navigation state changes

#### Scenario: Projects icon opens Projects panel
- **WHEN** the operator clicks the Projects icon
- **THEN** the Explorer Pane opens with the Projects panel shown
- **AND** no tab is opened or focused in the Main Viewer
- **AND** the Projects icon is highlighted

#### Scenario: Projects icon toggles explorer visibility
- **WHEN** the operator clicks the Projects icon while it is already active and the explorer surface is open
- **THEN** the explorer surface closes in the current responsive layout
- **AND** the Projects icon remains highlighted

#### Scenario: Dashboard icon focuses active changes
- **WHEN** the operator clicks the Dashboard icon
- **THEN** the Explorer Pane opens with the Dashboard tab focused in the Main Viewer
- **AND** the existing Dashboard tab is focused without opening a new tab
- **AND** the ACTIVE CHANGES section is expanded and focused
- **AND** the ARCHIVE section is expanded below it

#### Scenario: Dashboard icon toggles explorer visibility
- **WHEN** the operator clicks the Dashboard icon while it is already active and the explorer surface is open
- **THEN** the explorer surface closes in the current responsive layout
- **AND** the Dashboard icon remains highlighted
- **AND** the Dashboard tab remains focused

#### Scenario: Archive icon focuses archive section
- **WHEN** the operator clicks the Archive icon
- **THEN** the Explorer Pane opens with the Archive section focused and its header scrolled into view
- **AND** the ACTIVE CHANGES section stays expanded
- **AND** no tab is opened or focused in the Main Viewer
- **AND** the Archive icon is highlighted even though the current Main Viewer tab does not change

#### Scenario: Archive icon toggles explorer visibility
- **WHEN** the operator clicks the Archive icon while it is already active and the explorer surface is open
- **THEN** the explorer surface closes in the current responsive layout
- **AND** the Archive icon remains highlighted

#### Scenario: Specs icon focuses specs
- **WHEN** the operator clicks the Specs icon
- **THEN** the Explorer Pane opens with the Specs panel shown instead of the Active Changes and Archive sections
- **AND** no tab is opened or focused in the Main Viewer

#### Scenario: Specs icon toggles explorer visibility
- **WHEN** the operator clicks the Specs icon while it is already active and the explorer surface is open
- **THEN** the explorer surface closes in the current responsive layout
- **AND** the Specs icon remains highlighted

#### Scenario: Search icon opens Search panel
- **WHEN** the operator clicks the Search icon
- **THEN** the Explorer Pane opens with the Search panel active
- **AND** no tab is opened or focused in the Main Viewer

#### Scenario: Validate icon opens Validation panel
- **WHEN** the operator clicks the Validate icon
- **THEN** the Explorer Pane opens with the Validation panel active
- **AND** no tab is opened or focused in the Main Viewer

#### Scenario: No-project app identity stays inert
- **WHEN** the operator clicks the top control in the Activity Bar while no project is active
- **THEN** no project selection opens
- **AND** the current view is not navigated away from
- **AND** no Explorer Pane state changes

#### Scenario: Settings icon opens settings tab
- **WHEN** the operator clicks the Settings icon
- **THEN** the Settings tab opens or focuses in the Main Viewer
- **AND** the current Explorer Pane preset is not changed

### Requirement: Activity Bar tooltips
The system SHALL display a tooltip on hover for each Activity Bar icon and the top control, showing the control name (e.g., `Explorer`, `Projects`, `Dashboard`, `Specs`, `Archive`, `Search`, `Validate`, `Project Setup`, `Settings`, or the app name when no project is active). The control names SHALL be the same fixed labels in every locale, and a tooltip SHALL be as wide as its text so that a short label stays on one line.

#### Scenario: Show tooltip on explorer toggle hover
- **WHEN** the operator hovers over the top Explorer control with an active project
- **THEN** a tooltip appears showing whether the control will open or close the Explorer Pane
- **AND** the tooltip disappears when the cursor leaves the control

#### Scenario: Show tooltip on app identity hover
- **WHEN** the operator hovers over the top control with no active project
- **THEN** a tooltip appears showing the app name

#### Scenario: Show tooltip on validate hover
- **WHEN** the operator hovers over the Validate control
- **THEN** a tooltip appears showing `Validate`

#### Scenario: Tooltip stays on one line in Japanese
- **GIVEN** the interface language is Japanese
- **WHEN** the operator hovers over the Projects control or the top Explorer control
- **THEN** the Projects tooltip shows `Projects`
- **AND** each tooltip's text is on one line rather than broken after every character

#### Scenario: Show tooltip on Project Setup hover
- **GIVEN** the interface language is Japanese
- **WHEN** the operator hovers over the Project Setup control
- **THEN** a tooltip appears showing `Project Setup` on one line

### Requirement: Activity Bar follows Change archive transitions
The Activity Bar SHALL resolve the active section from refreshed Change archive state using the same original-name and date-prefixed archive-name correspondence as the Change tab indicator.

#### Scenario: Open Change moves to Archive section after archive
- **WHEN** the active tab shows a Change under its original name
- **AND** refreshed workspace data contains a date-prefixed archive entry corresponding to that original name
- **THEN** the Activity Bar highlights Archive without requiring the tab to be closed or reopened

### Requirement: Activity Bar highlight ignores spec tabs outside the Specs panel
The Activity Bar SHALL NOT move its highlight to Specs, and SHALL NOT switch the Explorer Pane to the Specs panel, when a spec tab becomes active. Only the Specs icon and the Dashboard Specs summary card SHALL show the Specs panel.

#### Scenario: Spec tab does not move the highlight
- **WHEN** the Dashboard preset is active and the operator opens a spec tab from the Dashboard or from a change
- **THEN** the Dashboard icon stays highlighted
- **AND** the Explorer Pane keeps showing the default section group

#### Scenario: Dashboard Specs summary card opens the Specs panel
- **WHEN** the operator clicks the Specs summary card on the Dashboard
- **THEN** the Explorer Pane shows the Specs panel
- **AND** the Specs icon is highlighted

### Requirement: Dashboard icon shows active change count
The Activity Bar Dashboard icon SHALL show the number of active changes as a small count badge, capped at 99, so that work in progress is visible even with the Explorer Pane closed, and SHALL show no badge when there are none.

#### Scenario: Active changes exist
- **WHEN** the project has 2 active changes
- **THEN** the Dashboard icon shows a badge with `2`

#### Scenario: No active changes
- **WHEN** the project has no active changes
- **THEN** the Dashboard icon shows no badge

### Requirement: Project Setup control opens the Project Setup tab
Clicking the Project Setup control SHALL open or focus the Project Setup tab in the Main Viewer without changing the Explorer Pane preset. The control SHALL be highlighted while the Project Setup tab is active, in the same way as the Settings control for the Settings tab.

#### Scenario: Open Project Setup
- **WHEN** the operator clicks the Project Setup control
- **THEN** the Project Setup tab opens or is focused in the Main Viewer
- **AND** the current Explorer Pane preset is not changed
- **AND** the Project Setup control is highlighted

#### Scenario: Leave Project Setup
- **GIVEN** the Project Setup tab is active
- **WHEN** the operator activates the Dashboard tab
- **THEN** the Project Setup control is no longer highlighted

### Requirement: Timeline control opens the Timeline and hides the Explorer
Clicking the Timeline control SHALL open or focus the Timeline tab. While the Timeline tab is active, the Explorer Pane SHALL be hidden, because the Timeline has no Explorer panel, until the operator opens it. Leaving the Timeline SHALL bring the Explorer Pane back as it was. Clicking the control on the Timeline SHALL open or close the Explorer Pane. In the narrow layout, opening the Timeline SHALL close the Explorer drawer.

#### Scenario: Open the Timeline
- **GIVEN** the Explorer Pane is open
- **WHEN** the operator clicks the Timeline control
- **THEN** the Timeline tab is shown and the Explorer Pane is hidden
- **AND** the Timeline control is highlighted

#### Scenario: Leave the Timeline
- **GIVEN** the Explorer Pane was open before the operator opened the Timeline
- **WHEN** the operator activates another tab
- **THEN** the Explorer Pane is open again at its previous width
- **AND** the Timeline control is no longer highlighted

#### Scenario: Explorer was already closed
- **GIVEN** the Explorer Pane was closed before the operator opened the Timeline
- **WHEN** the operator activates another tab
- **THEN** the Explorer Pane is still closed

#### Scenario: Open a panel beside the Timeline
- **GIVEN** the Timeline tab is active
- **WHEN** the operator clicks the Specs icon
- **THEN** the Explorer Pane opens with the Specs panel, the Timeline stays visible, and the Specs icon is highlighted
- **AND** clicking the Specs icon again closes the Explorer Pane and highlights the Timeline control instead of the Specs icon

### Requirement: Explorer icons toggle their panel under every tab
Clicking an Explorer icon whose panel is open SHALL close the Explorer Pane, also while the Settings, Project Setup, or Timeline tab is active. The Dashboard icon is the exception: while one of these tabs is active, it SHALL bring the Dashboard tab back instead.

#### Scenario: Toggle a panel under Settings
- **GIVEN** the Settings tab is active and the Explorer Pane shows the Specs panel
- **WHEN** the operator clicks the Specs icon twice
- **THEN** the first click closes the Explorer Pane and the second opens it with the Specs panel

#### Scenario: Dashboard icon under Project Setup
- **GIVEN** the Project Setup tab is active and the Explorer Pane shows Active Changes
- **WHEN** the operator clicks the Dashboard icon
- **THEN** the Dashboard tab is focused and the Explorer Pane stays open
