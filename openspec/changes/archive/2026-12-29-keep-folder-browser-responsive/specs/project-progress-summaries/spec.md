# Spec Delta

## ADDED Requirements

### Requirement: Slow project folders do not hold up other requests
The system SHALL check, summarize, and start watching a registered project's `openspec/` folder without blocking other requests on file access.

#### Scenario: Registered project on a slow drive
- **GIVEN** a registered project on a network drive that takes several seconds to answer
- **WHEN** the system summarizes the project and checks whether its `openspec/` folder can be watched
- **THEN** other requests are answered meanwhile
- **AND** the project's summary is reported once the drive has answered
