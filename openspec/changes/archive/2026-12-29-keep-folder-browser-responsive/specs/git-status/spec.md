# Spec Delta

## ADDED Requirements

### Requirement: Slow repositories do not hold up other requests
The system SHALL wait for a project's folder without blocking other requests before it starts Git there, and SHALL check in the same way whether a worktree's bound Store checkout exists.

#### Scenario: Repository on a slow drive
- **GIVEN** a project on a network drive that takes several seconds to answer
- **WHEN** a client requests the Git status of the project
- **THEN** other requests are answered meanwhile
- **AND** the Git status is reported once the drive has answered

#### Scenario: Bound checkout on a slow drive
- **GIVEN** a worktree is bound to a Store checkout on a network drive that takes several seconds to answer
- **WHEN** a client requests the Git status of the project
- **THEN** other requests are answered meanwhile
- **AND** the worktree reports its binding once the drive has answered
