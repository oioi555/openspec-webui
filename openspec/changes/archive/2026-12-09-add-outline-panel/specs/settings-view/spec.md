# Spec Delta

## ADDED Requirements

### Requirement: Settings section navigation is provided by the Outline Panel
The Settings section navigation SHALL be the Outline Panel's outline for the Settings tab, listing every Settings section, such as General, Language, Tools, Commands, Validation, and Versions, in display order. The Settings view SHALL NOT render a section navigation of its own beside or above its content at any viewport width. Opening Settings at a section SHALL scroll to it and mark it current in the outline.

#### Scenario: No in-view navigation
- **WHEN** the operator opens the Settings tab at any viewport width
- **THEN** the Settings content starts without a section navigation of its own
- **AND** the Outline Panel lists the Settings sections

#### Scenario: Navigate from the Outline Panel
- **WHEN** the operator chooses Tools in the Outline Panel while Settings is active
- **THEN** the Settings content scrolls to the Tools section
- **AND** the Settings tab is not closed or replaced

#### Scenario: Open Settings at a section marks it current
- **WHEN** another UI surface requests Settings with the Validation section selected
- **THEN** the Settings content scrolls to the Validation section
- **AND** the Outline Panel marks Validation as the current entry
