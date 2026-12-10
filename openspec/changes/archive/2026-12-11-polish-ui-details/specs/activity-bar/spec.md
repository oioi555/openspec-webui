## MODIFIED Requirements

### Requirement: Activity Bar tooltips
The system SHALL display a tooltip on hover for each Activity Bar icon and the top control, showing the control name (e.g., `Explorer`, `Projects`, `Dashboard`, `Specs`, `Archive`, `Search`, `Validate`, `Settings`, or the app name when no project is active). The control names SHALL be the same fixed labels in every locale, and a tooltip SHALL be as wide as its text so that a short label stays on one line.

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

## ADDED Requirements

### Requirement: Dashboard icon shows active change count
The Activity Bar Dashboard icon SHALL show the number of active changes as a small count badge, capped at 99, so that work in progress is visible even with the Explorer Pane closed, and SHALL show no badge when there are none.

#### Scenario: Active changes exist
- **WHEN** the project has 2 active changes
- **THEN** the Dashboard icon shows a badge with `2`

#### Scenario: No active changes
- **WHEN** the project has no active changes
- **THEN** the Dashboard icon shows no badge
