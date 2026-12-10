# Spec Delta

## MODIFIED Requirements

### Requirement: Specs panel is a dedicated Explorer Pane panel
The system SHALL render Specs as a dedicated Explorer Pane panel, shown alone below the current-project header when the Specs preset is active, in the same way as the Search and Validation panels. The panel SHALL have a fixed header with the Specs title, the spec count, and a `Name` / `Date` sort control, and its tree SHALL use the full remaining panel height.

#### Scenario: Specs preset shows the Specs panel alone
- **WHEN** the Specs preset becomes active
- **THEN** the Explorer Pane shows the Specs panel instead of the Active Changes and Archive section group
- **AND** the current-project header stays visible above the panel

#### Scenario: Specs panel header shows count and sort control
- **WHEN** the Specs panel renders for a project with 42 capability specs
- **THEN** the header shows the Specs title and the count `42`
- **AND** the header includes a sort control with `Name` and `Date` options, defaulting to `Name`

#### Scenario: Specs panel shows an empty state
- **WHEN** the Specs panel renders for a project with no capability specs
- **THEN** the panel shows `No specs found` in its list area
