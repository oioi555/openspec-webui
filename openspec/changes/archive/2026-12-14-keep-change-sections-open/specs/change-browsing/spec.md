## MODIFIED Requirements

### Requirement: List active and archived changes
The system SHALL list active changes in the Explorer Pane's ACTIVE CHANGES section and archived changes in the ARCHIVE section, rendering ACTIVE CHANGES first and sorting both by last modification datetime descending by default (not by archive-date prefix). The operator SHALL be able to switch each section between `Date` and `Name` ordering from its header. Each entry SHALL display the change name and task progress. Only active change entries SHALL display a compact trailing validation icon.

#### Scenario: Show active change summaries in Explorer by default date order
- **WHEN** the workspace contains active changes
- **THEN** the Explorer Pane's ACTIVE CHANGES section lists them from newest to oldest by `lastModified`
- **AND** each entry shows the change name and task progress badge
- **AND** the ACTIVE CHANGES section is rendered before the ARCHIVE section
- **AND** the operator can switch the section between `Date` and `Name` ordering from the section header

#### Scenario: Show archived change summaries in Explorer by default date order
- **WHEN** the workspace contains archived changes
- **THEN** the Explorer Pane's ARCHIVE section lists them from newest to oldest by `lastModified` rather than by archive-date prefix
- **AND** each entry shows the change name

#### Scenario: Sort archived changes by visible name
- **WHEN** the operator selects `Name` ordering in the ARCHIVE section
- **THEN** archived changes are sorted alphabetically by their visible names without the `YYYY-MM-DD-` prefix
- **AND** the comparison key is the visible archived change name with the leading `YYYY-MM-DD-` prefix removed
- **AND** the displayed labels remain trimmed while the full archived change names remain intact for routing and lookup

#### Scenario: Home focuses active changes
- **WHEN** the operator opens Home from the Activity Bar
- **THEN** the Explorer Pane focuses the ACTIVE CHANGES section (`Home -> ACTIVE CHANGES`)
- **AND** the ARCHIVE section stays expanded below it

#### Scenario: Archive focuses archive
- **WHEN** the operator opens Archive from the Activity Bar
- **THEN** the Explorer Pane focuses the ARCHIVE section and scrolls its header into view (`Archive -> ARCHIVE`)
- **AND** the ACTIVE CHANGES section stays expanded

#### Scenario: Empty section in Explorer
- **WHEN** the workspace contains no active or archived changes
- **THEN** the corresponding Explorer section shows a placeholder message

#### Scenario: Show active change validation pass state
- **WHEN** the Explorer Pane renders an active change whose latest validation target status is `passed`
- **THEN** the row shows the shared pass icon as a compact trailing status indicator on the first line
- **AND** the rest of the row layout and metadata remain unchanged

#### Scenario: Show active change validation attention state
- **WHEN** the Explorer Pane renders an active change whose latest validation target status is `failed`, `warning`, or `info`
- **THEN** the row shows the corresponding shared validation icon as a compact trailing status indicator on the first line

#### Scenario: Active change validation icon requires available state
- **WHEN** the Explorer Pane renders an active change whose latest validation state is not available
- **THEN** the row does not display a trailing validation icon

#### Scenario: Archived changes never show validation icons
- **WHEN** the Explorer Pane renders an archived change row
- **THEN** the row does not display a trailing validation icon even if a validation result exists for similarly named active items
