# Spec Delta

## ADDED Requirements

### Requirement: Starting the CLI in a slow folder does not hold up other requests
Before the system starts the OpenSpec CLI in a folder, it SHALL wait for that folder to answer without blocking other requests. A folder that does not exist SHALL still be reported as an ordinary command error.

#### Scenario: Project on a slow drive
- **GIVEN** a project on a network drive that takes several seconds to answer
- **WHEN** the WebUI runs the OpenSpec CLI in the project folder
- **THEN** other requests are answered meanwhile
- **AND** the CLI starts once the folder has answered

#### Scenario: Missing folder
- **WHEN** the WebUI runs the OpenSpec CLI in a folder that no longer exists
- **THEN** the command fails with an ordinary command error
