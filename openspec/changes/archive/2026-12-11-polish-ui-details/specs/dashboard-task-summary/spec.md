## MODIFIED Requirements

### Requirement: Dashboard displays a task summary card
The system SHALL display a Tasks summary card in the Dashboard's top summary card area when the Dashboard is wide enough for all five summary cards in one row, and SHALL leave it out otherwise, because the Active Changes list below shows each change's tasks. The card SHALL show the overall task completion percentage and the corresponding `done/total` aggregate counts derived from the dashboard task progress summary.

#### Scenario: Dashboard shows zero-task summary
- **WHEN** the Dashboard renders and the overall task progress has `0` completed tasks and `0` total tasks
- **THEN** the Tasks card shows `0%`
- **AND** it shows `0/0` task counts

#### Scenario: Dashboard shows complete task summary
- **WHEN** the Dashboard renders and the overall task progress has `done = total` with `total > 0`
- **THEN** the Tasks card shows the computed completion percentage and aggregate counts for the complete state

#### Scenario: Narrow Dashboard leaves out the Tasks card
- **WHEN** side panels narrow the Dashboard below the width of five summary cards
- **THEN** the Tasks card is not shown and the other four cards share the row
