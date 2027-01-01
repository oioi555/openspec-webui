# Spec Delta

## MODIFIED Requirements

### Requirement: Archive change display uses compact format
The system SHALL display archived changes with the date prefix (YYYY-MM-DD-) stripped from the name. The second line SHALL show the archive date with Calendar icon, spec delta count with FileText icon, and task progress (done/total) with CircleCheckBig icon. No progress bar SHALL be shown for archived changes.

#### Scenario: Archived change shows name without date prefix
- **WHEN** the Explorer Pane renders an archived change named "2026-04-06-migrate-svelte5-runes"
- **THEN** the first line shows "migrate-svelte5-runes"
- **AND** the tooltip on hover shows the full name including date prefix

#### Scenario: Archived change shows compact second line with datetime icon
- **WHEN** the Explorer Pane renders an archived change named "2026-04-06-migrate-svelte5-runes" with 3 spec deltas and 5/10 tasks
- **THEN** the second line shows a Calendar icon with "2026-04-06", a FileText icon with "3", and a CircleCheckBig icon with "5/10"
- **AND** no progress bar is displayed
