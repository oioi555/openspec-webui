# Spec Delta

## ADDED Requirements

### Requirement: Directory browser stays responsive with slow folders
The server SHALL list the subdirectories of a folder without blocking other requests. It SHALL wait at most one second for the checks that find `openspec/` folders, and SHALL list a subdirectory whose check has not finished by then without the OpenSpec mark.

#### Scenario: One subdirectory answers slowly
- **WHEN** the operator browses a folder in which one subdirectory, such as a network mount, does not answer within one second
- **THEN** all subdirectories are listed after about one second
- **AND** the slow subdirectory has no OpenSpec mark and can still be opened
- **AND** the other subdirectories that contain an `openspec/` folder are marked

#### Scenario: Other requests while a folder is slow
- **WHEN** a folder being listed or checked has not answered yet
- **THEN** the server keeps answering other requests

#### Scenario: Browsing again while a check is unfinished
- **WHEN** the operator browses the same folder again before the slow subdirectory has answered
- **THEN** the server does not start a second check for that subdirectory
