# Spec Delta

## MODIFIED Requirements

### Requirement: Dashboard displays validation summary card
The system SHALL display a Validation summary card in the Dashboard's top summary card area. The card SHALL show the latest validation health for the active project using the validation state introduced by the Validation panel capability. It SHALL support at least not-run/unknown, running, passed, warning, and failed states without implying that a project has passed validation before a validation result exists.

#### Scenario: Validation has not run
- **WHEN** the Dashboard renders before validation has been run for the active project
- **THEN** the Validation card shows a not-run or unknown validation state
- **AND** it does not display the project as passing validation

#### Scenario: Validation is running
- **WHEN** validation is currently running
- **THEN** the Validation card indicates that validation is in progress
- **AND** it does not show stale failures as if they were the final result of the current run

#### Scenario: Validation passed
- **WHEN** the latest validation result for the active project passed
- **AND** it contains no warning items
- **THEN** the Validation card shows a passing status
- **AND** it shows zero failed items or an equivalent pass indicator

#### Scenario: Validation failed
- **WHEN** the latest validation result for the active project contains failed items
- **THEN** the Validation card shows a failed status
- **AND** it displays the failed item count

#### Scenario: Validation passed with warnings
- **WHEN** the latest validation result has no failed items and has one or more warning items
- **THEN** the Validation card shows a warning status with the warning item count
