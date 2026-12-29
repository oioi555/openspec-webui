# project-progress-summaries Specification

## Purpose

Keeps a live progress summary for every registered project, so the web UI can show how far each project has progressed without opening the project.

## Requirements

### Requirement: Server summarizes every registered project's progress
The system SHALL keep a progress summary for every registered project: its number of active changes, their done and total task counts, and the last activity (the newest active-change modification time or archive date in a change name). It SHALL compute summaries without creating a project session and without parsing the contents of archived changes or main specs. An unreadable project SHALL be reported as unavailable with zero counts.

#### Scenario: Summary totals the active changes
- **GIVEN** a registered project with two active changes whose tasks are 3 of 5 and 1 of 4 done
- **WHEN** the system summarizes the project
- **THEN** the summary reports 2 active changes and 4 of 9 tasks done

#### Scenario: Archived changes do not count
- **GIVEN** a registered project with one active change and ten archived changes
- **WHEN** the system summarizes the project
- **THEN** the summary reports 1 active change
- **AND** the archived changes' tasks are not included

#### Scenario: Last activity falls back to the archive
- **GIVEN** a registered project without active changes whose newest archived change is named `2026-03-05-example`
- **WHEN** the system summarizes the project
- **THEN** the last activity is `2026-03-05`

#### Scenario: Summarizing does not open a session
- **WHEN** the system summarizes a registered project that no client is bound to
- **THEN** no project session is created for that project

#### Scenario: Unreadable project is unavailable
- **GIVEN** a registered project whose directory was deleted
- **WHEN** the system summarizes the project
- **THEN** the summary marks the project as unavailable with zero counts

### Requirement: Summaries update live for every client
The system SHALL watch the active changes of every registered project. When files of an active change are added, changed, or removed, or a change is created, archived, or deleted, the system SHALL recompute that project's summary after a short settle delay and push the updated summaries to every connected client, whatever project the client is bound to. Changes inside archived changes or main specs alone SHALL NOT trigger an update.

#### Scenario: A checked task reaches clients of other projects
- **GIVEN** a client bound to project A
- **WHEN** a task is checked in an active change of project B
- **THEN** the client receives updated summaries showing project B's new task progress

#### Scenario: Archiving a change lowers the active count
- **WHEN** an active change of a registered project is moved into the archive
- **THEN** connected clients receive a summary for that project with one fewer active change

#### Scenario: Main spec edits do not push updates
- **WHEN** only a main spec file of a registered project changes
- **THEN** no summary update is pushed for that change

### Requirement: Summaries follow the project registry
The system SHALL start summarizing and watching a project when it is registered and SHALL stop watching it and drop its summary when it is removed. Closing the server SHALL stop every summary watcher.

#### Scenario: Added project gains a summary
- **WHEN** the operator registers a new project
- **THEN** the summaries include the new project
- **AND** later changes to its active changes are pushed to clients

#### Scenario: Removed project loses its summary
- **WHEN** the operator removes a registered project
- **THEN** the summaries no longer include it
- **AND** its files are no longer watched for summaries

### Requirement: Summaries are available through the API
The system SHALL expose the summary of every registered project through `GET /api/project-summaries`. The endpoint SHALL NOT require a project header, and a request made before the first summaries are computed SHALL wait for them instead of returning an empty list.

#### Scenario: Read all summaries
- **GIVEN** two registered projects
- **WHEN** a client requests `GET /api/project-summaries` without a project header
- **THEN** the response contains one summary for each registered project

#### Scenario: Early request waits for the first computation
- **WHEN** a client requests the summaries while the server is still computing them after start
- **THEN** the response arrives after the computation and contains every registered project

### Requirement: Slow project folders do not hold up other requests
The system SHALL check, summarize, and start watching a registered project's `openspec/` folder without blocking other requests on file access.

#### Scenario: Registered project on a slow drive
- **GIVEN** a registered project on a network drive that takes several seconds to answer
- **WHEN** the system summarizes the project and checks whether its `openspec/` folder can be watched
- **THEN** other requests are answered meanwhile
- **AND** the project's summary is reported once the drive has answered
