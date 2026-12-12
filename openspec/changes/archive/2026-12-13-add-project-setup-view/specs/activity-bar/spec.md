## MODIFIED Requirements

### Requirement: Activity Bar renders persistent vertical control strip
The system SHALL render a vertical Activity Bar as the leftmost pane of the application layout, fixed at 48px width and visible even when the Explorer Pane is collapsed. Its top control, at the tab bar's height, SHALL depend on whether an active project exists; below it the bar SHALL display navigation icon buttons from the `@lucide/svelte` library in a fixed order. The `decodeName` utility function used in the Activity Bar SHALL be imported from `$lib/utils` instead of being defined locally.

#### Scenario: Activity Bar renders on page load with explorer toggle
- **WHEN** the application loads with an active project
- **THEN** the Activity Bar is visible at 48px width on the left edge
- **AND** it contains icon buttons for Projects, Dashboard, Archive, Specs, Search, Validate, Project Setup, and Settings
- **AND** each navigation icon renders at 20px size using `@lucide/svelte`
- **AND** the icon buttons appear in this order: Projects, a visual separator, Dashboard, Archive, Specs, a visual separator, Search, and Validate, with Project Setup and then Settings at the bottom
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

## ADDED Requirements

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
