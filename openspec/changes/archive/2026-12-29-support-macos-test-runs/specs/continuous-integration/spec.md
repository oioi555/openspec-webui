# Spec Delta

## ADDED Requirements

### Requirement: Check macOS after the other checks pass
For every push to `main` and every pull request, CI SHALL run the unit tests, type checks, and production build on macOS after all Linux and Windows jobs have passed. It SHALL then install the packed tarball globally together with OpenSpec from npm, and verify that `openspec-webui` starts and reports the OpenSpec version with `installManager` equal to `npm`. When a Linux or Windows job fails, the macOS check SHALL NOT start.

#### Scenario: Linux and Windows pass
- **WHEN** all Linux and Windows jobs of a run have passed
- **THEN** tests, type checks, the build, and the start of the packaged CLI run on macOS
- **AND** a failing step marks the run as failed

#### Scenario: Linux or Windows fails
- **WHEN** any Linux or Windows job of a run fails
- **THEN** the macOS check is skipped
- **AND** the run is marked as failed

### Requirement: Tests do not depend on the temp directory being a real path
The unit tests SHALL pass when the system temp directory is reached through a symlink.

#### Scenario: Symlinked temp directory
- **WHEN** the tests run with a temp directory that is a symlink, as on macOS
- **THEN** all tests pass
