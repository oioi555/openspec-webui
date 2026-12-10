# Spec Delta

## MODIFIED Requirements

### Requirement: Expose per-project version status through the API
The system SHALL expose the version status of each registered project through the API. Each project entry SHALL include the path, generation version, current CLI version, and update status. The status SHALL be recomputed on server startup and on an explicit manual refresh request. A request made before the startup computation finishes SHALL wait for it. Any per-project detection failure SHALL NOT fail the API response as a whole and SHALL be represented as `unknown` for the affected project.

#### Scenario: Retrieve status for registered projects
- **WHEN** the client requests the per-project version status
- **THEN** the response includes each registered project
- **AND** each entry includes path, detected generation version, the current CLI version used as the comparison baseline, and update status (`up-to-date` / `update-available` / `unknown`)

#### Scenario: Manual refresh recomputes status
- **WHEN** the client requests a manual refresh of the per-project version status
- **THEN** the system re-runs detection for each project
- **AND** returns the recomputed status
- **AND** the recomputed status includes projects registered since the previous computation

#### Scenario: A partial detection failure does not break the response
- **WHEN** detection fails for some projects
- **THEN** the response still succeeds
- **AND** each failed project is represented with the `unknown` status

#### Scenario: No projects are registered
- **WHEN** the client requests the per-project version status
- **AND** no projects are registered
- **THEN** the response contains an empty project list and the current CLI version

#### Scenario: Request during startup waits for the first computation
- **WHEN** a client requests the per-project version status before the startup computation finished
- **THEN** the response arrives after the computation and includes each registered project's status

## ADDED Requirements

### Requirement: Report which skills each project uses
The system SHALL include in each project's version status whether the project uses its own OpenSpec skills (`project`) or the machine's shared ones (`shared`), based on the detected tool integrations, and SHALL omit it when neither is detected or the detection fails.

#### Scenario: Own skills take precedence
- **WHEN** a project holds its own OpenSpec skills and shared skills are also installed
- **THEN** its skills scope is `project`

#### Scenario: Shared skills only
- **WHEN** a project holds no OpenSpec skills and shared skills are installed
- **THEN** its skills scope is `shared`
